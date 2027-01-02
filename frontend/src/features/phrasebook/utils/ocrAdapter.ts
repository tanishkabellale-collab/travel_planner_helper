/**
 * Feature #9 — OCR & Photo Translation Adapter Readiness.
 *
 * Strictly forbids pretending OCR or image translation works when no real
 * OCR provider is configured.
 */

export const ALLOWED_OCR_MIME_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_OCR_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

export interface OcrResult {
  ok: boolean;
  status: 'ok' | 'unconfigured' | 'invalid_file' | 'error';
  extractedText: string | null;
  detectedLanguage: string | null;
  providerName: string;
  errorMessage: string | null;
}

export interface OcrProvider {
  readonly name: string;
  readonly isConfigured: boolean;
  extractText: (file: File) => Promise<OcrResult>;
}

export function validateOcrImageFile(file: { type?: string; size?: number } | null | undefined): string | null {
  if (!file) return 'Select a JPEG, PNG, or WebP image.';
  if (!file.type || !ALLOWED_OCR_MIME_TYPES.includes(file.type)) {
    return 'Only JPEG, PNG, and WebP images are supported for OCR.';
  }
  const size = Number(file.size || 0);
  if (!Number.isFinite(size) || size <= 0 || size > MAX_OCR_IMAGE_BYTES) {
    return 'Image size must be between 1 byte and 8 MB.';
  }
  return null;
}

export const unconfiguredOcrProvider: OcrProvider = {
  name: 'OCR Provider (Unconfigured)',
  isConfigured: false,
  async extractText(file: File): Promise<OcrResult> {
    const fileError = validateOcrImageFile(file);
    if (fileError) {
      return {
        ok: false,
        status: 'invalid_file',
        extractedText: null,
        detectedLanguage: null,
        providerName: 'OCR Provider (Unconfigured)',
        errorMessage: fileError,
      };
    }
    return {
      ok: false,
      status: 'unconfigured',
      extractedText: null,
      detectedLanguage: null,
      providerName: 'OCR Provider (Unconfigured)',
      errorMessage:
        'Photo OCR extraction is integration-ready but not active yet because no OCR provider credentials are configured.',
    };
  },
};
