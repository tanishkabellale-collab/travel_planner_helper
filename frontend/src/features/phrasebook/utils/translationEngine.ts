/**
 * Feature #9 — Provider-Independent Translation Architecture (Bhashini-ready).
 *
 * Security & honesty rules:
 *   - Never embed API keys in frontend code.
 *   - Never fabricate translations when a live translation provider is unavailable.
 *   - Clearly distinguish curated offline phrases from live machine translations.
 */

import { isSupportedLanguageCode } from './languageConfig';

export type TranslationProviderStatus =
  | 'ok'
  | 'unconfigured'
  | 'timeout'
  | 'rate_limited'
  | 'error';

export interface TranslationRequest {
  text: string;
  sourceLang: string; // 'auto' or supported code
  targetLang: string;
  context?: string;
}

export interface TranslationResponse {
  ok: boolean;
  status: TranslationProviderStatus;
  source: 'curated_offline' | 'live_bhashini' | 'none';
  translatedText: string | null;
  transliteration: string | null;
  detectedSourceLang: string | null;
  providerName: string;
  errorMessage: string | null;
}

export interface TranslationProvider {
  readonly name: string;
  readonly isConfigured: boolean;
  translate: (req: TranslationRequest) => Promise<TranslationResponse>;
}

export function validateTranslationRequest(req: TranslationRequest): string | null {
  const text = String(req.text || '').trim();
  if (!text) return 'Enter text to translate.';
  if (text.length > 1000) return 'Text must be 1,000 characters or fewer.';
  if (req.sourceLang !== 'auto' && !isSupportedLanguageCode(req.sourceLang)) {
    return `Unsupported source language: ${req.sourceLang}.`;
  }
  if (!isSupportedLanguageCode(req.targetLang)) {
    return `Unsupported target language: ${req.targetLang}.`;
  }
  if (req.sourceLang === req.targetLang) {
    return 'Source and target languages must be different.';
  }
  return null;
}

export const unconfiguredTranslationProvider: TranslationProvider = {
  name: 'Bhashini (Unconfigured)',
  isConfigured: false,
  async translate(req: TranslationRequest): Promise<TranslationResponse> {
    const err = validateTranslationRequest(req);
    if (err) {
      return {
        ok: false,
        status: 'error',
        source: 'none',
        translatedText: null,
        transliteration: null,
        detectedSourceLang: null,
        providerName: 'Bhashini (Unconfigured)',
        errorMessage: err,
      };
    }
    return {
      ok: false,
      status: 'unconfigured',
      source: 'none',
      translatedText: null,
      transliteration: null,
      detectedSourceLang: null,
      providerName: 'Bhashini (Unconfigured)',
      errorMessage:
        'Live machine translation requires configuring the Bhashini server-side Edge Function (BHASHINI_API_URL / BHASHINI_API_KEY). Curated offline phrasebooks remain available.',
    };
  },
};

export function createBhashiniProxyProvider({
  endpointUrl,
  timeoutMs = 8000,
  retries = 1,
}: {
  endpointUrl: string;
  timeoutMs?: number;
  retries?: number;
}): TranslationProvider {
  const cleanUrl = String(endpointUrl || '').trim();
  if (!cleanUrl) return unconfiguredTranslationProvider;

  return {
    name: 'Bhashini Proxy',
    isConfigured: true,
    async translate(req: TranslationRequest): Promise<TranslationResponse> {
      const validationError = validateTranslationRequest(req);
      if (validationError) {
        return {
          ok: false,
          status: 'error',
          source: 'none',
          translatedText: null,
          transliteration: null,
          detectedSourceLang: null,
          providerName: 'Bhashini Proxy',
          errorMessage: validationError,
        };
      }

      let lastErr: TranslationResponse | null = null;
      const maxAttempts = Math.max(1, Math.min(3, retries + 1));

      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        try {
          const res = await fetch(cleanUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              text: req.text.trim(),
              source_lang: req.sourceLang,
              target_lang: req.targetLang,
              context: req.context || 'general',
            }),
          });
          clearTimeout(timer);

          if (res.status === 429) {
            return {
              ok: false,
              status: 'rate_limited',
              source: 'none',
              translatedText: null,
              transliteration: null,
              detectedSourceLang: null,
              providerName: 'Bhashini Proxy',
              errorMessage: 'Translation rate limit reached. Please retry shortly.',
            };
          }

          if (res.status === 503) {
            return {
              ok: false,
              status: 'unconfigured',
              source: 'none',
              translatedText: null,
              transliteration: null,
              detectedSourceLang: null,
              providerName: 'Bhashini Proxy',
              errorMessage: 'Bhashini server-side credentials are not configured yet.',
            };
          }

          if (!res.ok) {
            lastErr = {
              ok: false,
              status: 'error',
              source: 'none',
              translatedText: null,
              transliteration: null,
              detectedSourceLang: null,
              providerName: 'Bhashini Proxy',
              errorMessage: `Translation provider returned HTTP ${res.status}.`,
            };
            continue;
          }

          const data = (await res.json()) as {
            translated_text?: string;
            transliteration?: string | null;
            detected_source_lang?: string | null;
          };
          if (!data || typeof data.translated_text !== 'string' || !data.translated_text.trim()) {
            return {
              ok: false,
              status: 'error',
              source: 'none',
              translatedText: null,
              transliteration: null,
              detectedSourceLang: null,
              providerName: 'Bhashini Proxy',
              errorMessage: 'Translation provider returned an empty response.',
            };
          }

          return {
            ok: true,
            status: 'ok',
            source: 'live_bhashini',
            translatedText: data.translated_text.trim(),
            transliteration: data.transliteration ? String(data.transliteration).trim() : null,
            detectedSourceLang: data.detected_source_lang ? String(data.detected_source_lang) : null,
            providerName: 'Bhashini Proxy',
            errorMessage: null,
          };
        } catch (err) {
          clearTimeout(timer);
          const isAbort = err instanceof Error && err.name === 'AbortError';
          lastErr = {
            ok: false,
            status: isAbort ? 'timeout' : 'error',
            source: 'none',
            translatedText: null,
            transliteration: null,
            detectedSourceLang: null,
            providerName: 'Bhashini Proxy',
            errorMessage: isAbort
              ? 'Translation request timed out. Try again or use offline curated phrases.'
              : 'Could not reach translation service.',
          };
        }
      }

      return lastErr || unconfiguredTranslationProvider.translate(req);
    },
  };
}

export interface TranslationHistoryEntry {
  id: string;
  sourceLang: string;
  targetLang: string;
  sourceText: string;
  translatedText: string;
  transliteration: string | null;
  context: string;
  source: 'curated_offline' | 'live_bhashini';
  createdAt: string;
}

const HISTORY_STORAGE_KEY_PREFIX = 'safargo_phrasebook_history_v1';

export function getTranslationHistoryKey(userId: string | null | undefined): string {
  return `${HISTORY_STORAGE_KEY_PREFIX}_${userId && String(userId).trim() ? String(userId).trim() : 'guest'}`;
}

export function readTranslationHistory(userId?: string | null): TranslationHistoryEntry[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getTranslationHistoryKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 30) : [];
  } catch {
    return [];
  }
}

export function appendTranslationHistory(
  entry: Omit<TranslationHistoryEntry, 'id' | 'createdAt'>,
  userId?: string | null
): TranslationHistoryEntry[] {
  const existing = readTranslationHistory(userId);
  const next: TranslationHistoryEntry[] = [
    {
      ...entry,
      id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    },
    ...existing.filter(
      (item) =>
        !(
          item.sourceText.toLowerCase() === entry.sourceText.toLowerCase() &&
          item.targetLang === entry.targetLang
        )
    ),
  ].slice(0, 30);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(getTranslationHistoryKey(userId), JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
  return next;
}

/**
 * Explainable phrase recommendation ranker operating on local/offline phrase datasets.
 */
export function recommendPhrasesForContext<T extends { context_tags?: string[]; category_slug?: string; emergency_type?: string | null; source_text?: string }>(
  phrases: ReadonlyArray<T>,
  contextId: string
): Array<{ phrase: T; reason: string }> {
  const target = String(contextId || 'general').toLowerCase();
  const matched: Array<{ phrase: T; reason: string }> = [];

  for (const phrase of phrases) {
    const tags = (phrase.context_tags || []).map((t) => String(t).toLowerCase());
    if (tags.includes(target)) {
      matched.push({
        phrase,
        reason: `Tagged for "${target}" travel scenario.`,
      });
    } else if (phrase.category_slug === target) {
      matched.push({
        phrase,
        reason: `Belongs to the "${target}" phrase category.`,
      });
    } else if (target === 'emergency' && phrase.emergency_type) {
      matched.push({
        phrase,
        reason: `Marked as emergency phrase (${phrase.emergency_type}).`,
      });
    }
  }

  return matched;
}
