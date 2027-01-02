import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  ESSENTIAL_EMERGENCY_PHRASES,
  SUPPORTED_LANGUAGES,
  getLanguageMeta,
} from './utils/languageConfig';
import {
  appendTranslationHistory,
  createBhashiniProxyProvider,
  getTranslationHistoryKey,
  readTranslationHistory,
  recommendPhrasesForContext,
  unconfiguredTranslationProvider,
  validateTranslationRequest,
} from './utils/translationEngine';
import {
  detectSpeechCapabilities,
  findBestVoiceForLanguage,
} from './utils/speechCapabilities';
import {
  unconfiguredOcrProvider,
  validateOcrImageFile,
} from './utils/ocrAdapter';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, RouterProvider, createMemoryRouter } from 'react-router-dom';
import { PhraseItemCard } from './components/PhraseItemCard';
import { ShowLocalModal } from './components/ShowLocalModal';
import { PhrasebookHomePage } from './pages/PhrasebookHomePage';
import { LanguageSelectionPage } from './pages/LanguageSelectionPage';
import { PhraseCategoriesPage } from './pages/PhraseCategoriesPage';
import { PhraseSearchPage } from './pages/PhraseSearchPage';
import { PhraseDetailPage } from './pages/PhraseDetailPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { OfflinePacksPage } from './pages/OfflinePacksPage';
import { EmergencyPhraseModePage } from './pages/EmergencyPhraseModePage';
import { useSpeech } from './hooks/useSpeech';
import { ApiNotConfiguredError, apiRequest } from '../../services/apiClient';
import { AuthNotConfiguredError, clearSession, getStoredSession, signInWithPassword, signOut } from '../../services/supabaseAuth';
import * as phrasebookApi from './api';

const SAMPLE_LANGUAGES = [
  {
    code: 'ja',
    name: 'Japanese',
    native_name: '日本語',
    speech_lang: 'ja-JP',
    direction: 'ltr',
    region_note: 'Polite form is safest.',
    popular_destinations: ['Japan', 'Tokyo', 'Kyoto'],
    sort_order: 1,
  },
  {
    code: 'es',
    name: 'Spanish',
    native_name: 'Español',
    speech_lang: 'es-ES',
    direction: 'ltr',
    region_note: 'Widely understood.',
    popular_destinations: ['Spain', 'Madrid', 'Mexico'],
    sort_order: 2,
  },
];

const SAMPLE_PHRASE = {
  id: 'p-allergy',
  category: 'food',
  english_text: 'I have a severe food allergy',
  context_tags: ['restaurant', 'hospital'],
  severity: 'critical',
  emergency_type: 'medical',
  is_allergy_related: true,
  formality: 'polite',
  translation: {
    id: 'tr-1',
    phrase_id: 'p-allergy',
    language_code: 'ja',
    translated_text: '重い食物アレルギーがあります',
    transliteration: 'o-moi sho-ku-mo-tsu a-re-ru-gī ga a-ri-ma-su',
    usage_note: 'Show allergen card.',
    translation_source: 'curated_seed',
    review_status: 'unverified',
    reviewed_by: null,
    last_reviewed_at: null,
  },
};

function SpeechHarness() {
  const { speechNotice, speak } = useSpeech();
  return (
    <div>
      <button
        type="button"
        onClick={() =>
          speak({
            id: 'p-1',
            translatedText: 'こんにちは',
            speechLang: 'ja-JP',
            languageName: 'Japanese',
          })
        }
      >
        Speak Test
      </button>
      {speechNotice && <p role="status">{speechNotice}</p>}
    </div>
  );
}

describe('Feature 9 – Smart Travel Phrasebook Frontend', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders phrase translation, transliteration, unverified medical warning, and collection actions', async () => {
    const onShowLocal = vi.fn();
    const onToggleFavorite = vi.fn();
    const onAddToCollection = vi.fn();

    render(
      <MemoryRouter>
        <PhraseItemCard
          phrase={SAMPLE_PHRASE}
          languageCode="ja"
          isFavorite={false}
          collections={[{ id: 'col-1', name: 'Tokyo Trip' }]}
          onShowLocal={onShowLocal}
          onToggleFavorite={onToggleFavorite}
          onAddToCollection={onAddToCollection}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('I have a severe food allergy')).toBeInTheDocument();
    expect(screen.getByText('重い食物アレルギーがあります')).toBeInTheDocument();
    expect(screen.getByText('/o-moi sho-ku-mo-tsu a-re-ru-gī ga a-ri-ma-su/')).toBeInTheDocument();
    expect(screen.getByText('Unverified')).toBeInTheDocument();
    expect(
      screen.getByText(/Not yet human-reviewed for medical reliability/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /show local/i }));
    expect(onShowLocal).toHaveBeenCalledWith(SAMPLE_PHRASE);

    fireEvent.click(screen.getByRole('button', { name: /save to favorites/i }));
    expect(onToggleFavorite).toHaveBeenCalledWith(SAMPLE_PHRASE);

    fireEvent.click(screen.getByRole('button', { name: /add phrase to collection/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Tokyo Trip' }));
    await waitFor(() => {
      expect(onAddToCollection).toHaveBeenCalledWith('col-1', SAMPLE_PHRASE);
      expect(screen.getByText(/Added to/i)).toBeInTheDocument();
    });
  });

  it('renders Show-to-Local modal with destination script, transliteration, and Escape close', () => {
    const onClose = vi.fn();
    render(
      <ShowLocalModal
        phrase={SAMPLE_PHRASE}
        isSpeaking={false}
        onSpeak={vi.fn()}
        onClose={onClose}
      />
    );

    expect(screen.getByRole('dialog', { name: /show phrase to a local/i })).toBeInTheDocument();
    expect(screen.getByText('重い食物アレルギーがあります')).toBeInTheDocument();
    expect(screen.getByText('o-moi sho-ku-mo-tsu a-re-ru-gī ga a-ri-ma-su')).toBeInTheDocument();
    expect(screen.getByText('I have a severe food allergy')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('handles unsupported browser Text-to-Speech with a graceful fallback notice', () => {
    const originalSpeech = window.speechSynthesis;
    delete window.speechSynthesis;

    render(<SpeechHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Speak Test' }));
    expect(
      screen.getByText(/Audio playback is not supported in this browser/i)
    ).toBeInTheDocument();

    window.speechSynthesis = originalSpeech;
  });

  it('throws ApiNotConfiguredError cleanly when VITE_API_BASE_URL is empty', async () => {
    await expect(apiRequest('/v1/languages')).rejects.toBeInstanceOf(ApiNotConfiguredError);
  });

  it('renders ErrorState cleanly on API failure without crashing', async () => {
    render(
      <MemoryRouter>
        <PhrasebookHomePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });

  it('supports destination language selection and keyboard-accessible language switching', async () => {
    vi.spyOn(phrasebookApi, 'fetchLanguages').mockImplementation(async (dest) => {
      const needle = (dest || '').toLowerCase();
      return {
        languages: SAMPLE_LANGUAGES.filter(
          (l) =>
            !needle ||
            l.name.toLowerCase().includes(needle) ||
            l.popular_destinations.some((d) => d.toLowerCase().includes(needle))
        ),
      };
    });

    render(
      <MemoryRouter>
        <LanguageSelectionPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Spanish')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Spanish/i }));
    expect(localStorage.getItem('thp_phrasebook_lang')).toBe('es');
  });

  it('supports category filtering, allergy toggle, and keyword search suggestions', async () => {
    vi.spyOn(phrasebookApi, 'fetchLanguages').mockResolvedValue({ languages: SAMPLE_LANGUAGES });
    const fetchPhrasesSpy = vi.spyOn(phrasebookApi, 'fetchPhrases').mockResolvedValue({
      phrases: [SAMPLE_PHRASE],
      total: 1,
    });
    const searchSpy = vi.spyOn(phrasebookApi, 'searchPhrases').mockResolvedValue({
      phrases: [SAMPLE_PHRASE],
      total: 1,
    });

    const catView = render(
      <MemoryRouter>
        <PhraseCategoriesPage />
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByText('重い食物アレルギーがあります')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Medical' }));
    fireEvent.click(screen.getByRole('button', { name: /Allergy & Dietary Only/i }));
    await waitFor(() => {
      expect(fetchPhrasesSpy).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'medical', allergy_only: true }),
        expect.anything()
      );
    });
    catView.unmount();

    render(
      <MemoryRouter>
        <PhraseSearchPage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'allergy' }));
    await waitFor(
      () => {
        expect(searchSpy).toHaveBeenCalledWith('allergy', expect.anything(), expect.anything());
      },
      { timeout: 1000 }
    );
  });

  it('displays translation quality metadata and supports language switching on PhraseDetailPage', async () => {
    vi.spyOn(phrasebookApi, 'fetchLanguages').mockResolvedValue({ languages: SAMPLE_LANGUAGES });
    const detailSpy = vi.spyOn(phrasebookApi, 'fetchPhraseById').mockResolvedValue(SAMPLE_PHRASE);

    const routes = [
      { path: '/modules/smart-phrasebook/phrases/:phraseId', element: <PhraseDetailPage /> },
    ];
    const memRouter = createMemoryRouter(routes, {
      initialEntries: ['/modules/smart-phrasebook/phrases/p-allergy?language=ja'],
    });

    render(<RouterProvider router={memRouter} />);
    await waitFor(() => {
      expect(screen.getByText('curated_seed')).toBeInTheDocument();
      expect(screen.getAllByText('unverified').length).toBeGreaterThanOrEqual(1);
    });

    fireEvent.change(screen.getByLabelText('Active destination language'), {
      target: { value: 'es' },
    });
    await waitFor(() => {
      expect(detailSpy).toHaveBeenCalledWith('p-allergy', 'es', expect.anything());
    });
  });

  it('renders Emergency Mode categories and validates Collection creation', async () => {
    vi.spyOn(phrasebookApi, 'fetchLanguages').mockResolvedValue({ languages: SAMPLE_LANGUAGES });
    const emergencySpy = vi.spyOn(phrasebookApi, 'fetchPhrases').mockResolvedValue({
      phrases: [SAMPLE_PHRASE],
      total: 1,
    });

    const emergencyView = render(
      <MemoryRouter>
        <EmergencyPhraseModePage />
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByText('Medical Assistance')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Lost Passport' }));
    await waitFor(() => {
      expect(emergencySpy).toHaveBeenCalledWith(
        expect.objectContaining({ emergency_type: 'lost_passport' }),
        expect.anything()
      );
    });
    emergencyView.unmount();

    render(
      <MemoryRouter>
        <CollectionsPage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: /Create/i }));
    expect(
      screen.getByText(/Collection name must be at least 2 characters/i)
    ).toBeInTheDocument();
  });

  it('throws AuthNotConfiguredError when Supabase Auth env vars are unset and supports clean logout', async () => {
    await expect(
      signInWithPassword({ email: 'traveler@example.com', password: 'password123' })
    ).rejects.toBeInstanceOf(AuthNotConfiguredError);

    localStorage.setItem('thp_access_token', 'fake-token-for-unit-test');
    localStorage.setItem('thp_auth_user', JSON.stringify({ id: 'u1', email: 'traveler@example.com' }));
    expect(getStoredSession()?.accessToken).toBe('fake-token-for-unit-test');

    await signOut();
    expect(getStoredSession()).toBeNull();
    clearSession();
  });

  it('renders all 9 Phrasebook routes through React Router without errors', async () => {
    const routes = [
      { path: '/modules/smart-phrasebook', element: <PhrasebookHomePage /> },
      { path: '/modules/smart-phrasebook/languages', element: <LanguageSelectionPage /> },
      { path: '/modules/smart-phrasebook/categories', element: <PhraseCategoriesPage /> },
      { path: '/modules/smart-phrasebook/search', element: <PhraseSearchPage /> },
      { path: '/modules/smart-phrasebook/phrases/p-allergy', element: <PhraseDetailPage /> },
      { path: '/modules/smart-phrasebook/favorites', element: <FavoritesPage /> },
      { path: '/modules/smart-phrasebook/collections', element: <CollectionsPage /> },
      { path: '/modules/smart-phrasebook/offline', element: <OfflinePacksPage /> },
      { path: '/modules/smart-phrasebook/emergency', element: <EmergencyPhraseModePage /> },
    ];

    for (const route of routes) {
      const memRouter = createMemoryRouter(routes, { initialEntries: [route.path] });
      const { unmount } = render(<RouterProvider router={memRouter} />);
      await waitFor(() => {
        expect(screen.getByRole('navigation', { name: /phrasebook sections/i })).toBeInTheDocument();
      });
      unmount();
    }
  });
});

describe('Feature 9 – Multilingual Engine, Bhashini Adapter, Speech, OCR & Emergency', () => {
  it('configures all 15 required languages (10 Indian + 5 international) with RTL metadata', () => {
    const codes = SUPPORTED_LANGUAGES.map((l) => l.code);
    for (const required of ['en', 'hi', 'mr', 'bn', 'gu', 'ta', 'te', 'kn', 'ml', 'pa', 'ja', 'fr', 'es', 'de', 'ar']) {
      expect(codes).toContain(required);
    }
    expect(SUPPORTED_LANGUAGES.filter((l) => l.region === 'indian')).toHaveLength(10);
    expect(SUPPORTED_LANGUAGES.filter((l) => l.region === 'international')).toHaveLength(5);
    expect(getLanguageMeta('ar')?.direction).toBe('rtl');
    expect(getLanguageMeta('hi')?.native_name).toBe('हिन्दी');
    expect(ESSENTIAL_EMERGENCY_PHRASES.length).toBeGreaterThanOrEqual(7);
  });

  it('validates translation requests and handles unconfigured, 503, 429, timeout, and ok Bhashini proxy responses', async () => {
    expect(validateTranslationRequest({ text: '', sourceLang: 'en', targetLang: 'hi' })).toBeTruthy();
    expect(validateTranslationRequest({ text: 'Hello', sourceLang: 'en', targetLang: 'en' })).toBeTruthy();
    expect(validateTranslationRequest({ text: 'Hello', sourceLang: 'en', targetLang: 'zz' })).toBeTruthy();

    const unconf = await unconfiguredTranslationProvider.translate({
      text: 'Help',
      sourceLang: 'en',
      targetLang: 'hi',
    });
    expect(unconf.ok).toBe(false);
    expect(unconf.status).toBe('unconfigured');

    const proxy = createBhashiniProxyProvider({
      endpointUrl: 'https://example.supabase.co/functions/v1/bhashini-translate',
      retries: 0,
    });

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ translated_text: 'मदद', transliteration: 'madad' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(new Response('', { status: 429 }))
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockRejectedValueOnce(Object.assign(new Error('Aborted'), { name: 'AbortError' }));

    const okRes = await proxy.translate({ text: 'Help', sourceLang: 'en', targetLang: 'hi' });
    expect(okRes.ok).toBe(true);
    expect(okRes.source).toBe('live_bhashini');
    expect(okRes.translatedText).toBe('मदद');

    expect((await proxy.translate({ text: 'Help', sourceLang: 'en', targetLang: 'hi' })).status).toBe('rate_limited');
    expect((await proxy.translate({ text: 'Help', sourceLang: 'en', targetLang: 'hi' })).status).toBe('unconfigured');
    expect((await proxy.translate({ text: 'Help', sourceLang: 'en', targetLang: 'hi' })).status).toBe('timeout');
  });

  it('isolates translation history by userId and ranks explainable contextual recommendations', () => {
    expect(getTranslationHistoryKey('u1')).not.toBe(getTranslationHistoryKey('u2'));
    appendTranslationHistory(
      {
        sourceLang: 'en',
        targetLang: 'hi',
        sourceText: 'Where is the station?',
        translatedText: 'स्टेशन कहाँ है?',
        transliteration: 'station kahan hai?',
        context: 'transport',
        source: 'curated_offline',
      },
      'u1'
    );
    expect(readTranslationHistory('u1')).toHaveLength(1);
    expect(readTranslationHistory('u2')).toHaveLength(0);

    const recs = recommendPhrasesForContext(
      [
        { id: '1', context_tags: ['airport'], category_slug: 'transport' },
        { id: '2', context_tags: ['restaurant'], category_slug: 'food' },
      ],
      'airport'
    );
    expect(recs).toHaveLength(1);
    expect(recs[0].reason).toContain('airport');
  });

  it('detects speech capabilities, matches language voices, and validates OCR honesty', async () => {
    const caps = detectSpeechCapabilities();
    expect(typeof caps.ttsSupported).toBe('boolean');
    expect(typeof caps.sttSupported).toBe('boolean');

    const voice = findBestVoiceForLanguage(
      [{ lang: 'en-US', name: 'English' }, { lang: 'hi-IN', name: 'Hindi' }],
      'hi-IN'
    );
    expect(voice?.lang).toBe('hi-IN');
    expect(findBestVoiceForLanguage([{ lang: 'en-US' }], 'ja-JP')).toBeNull();

    expect(validateOcrImageFile({ type: 'application/pdf', size: 1000 })).toBeTruthy();
    expect(validateOcrImageFile({ type: 'image/png', size: 10 * 1024 * 1024 })).toBeTruthy();
    expect(validateOcrImageFile({ type: 'image/jpeg', size: 5000 })).toBeNull();

    const ocrRes = await unconfiguredOcrProvider.extractText({ type: 'image/jpeg', size: 2048 });
    expect(ocrRes.ok).toBe(false);
    expect(ocrRes.status).toBe('unconfigured');

    const fnSource = readFileSync(
      resolve(process.cwd(), '../supabase/functions/bhashini-translate/index.ts'),
      'utf8'
    );
    expect(fnSource).toContain("Deno.env.get('BHASHINI_API_KEY')");
    expect(fnSource).toContain('BHASHINI_UNCONFIGURED');
    expect(fnSource).not.toMatch(/VITE_.*KEY/);
  });
});
