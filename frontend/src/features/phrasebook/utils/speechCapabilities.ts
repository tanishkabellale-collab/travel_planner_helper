/**
 * Feature #9 — Speech Synthesis & Recognition Capability Detection.
 * Gracefully handles browsers without Web Speech API or missing language voices.
 */

export interface SpeechCapabilities {
  ttsSupported: boolean;
  sttSupported: boolean;
  pauseResumeSupported: boolean;
}

export function detectSpeechCapabilities(): SpeechCapabilities {
  if (typeof window === 'undefined') {
    return { ttsSupported: false, sttSupported: false, pauseResumeSupported: false };
  }
  const win = window as unknown as {
    speechSynthesis?: SpeechSynthesis;
    SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance;
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  const ttsSupported = Boolean(win.speechSynthesis && win.SpeechSynthesisUtterance);
  const sttSupported = Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  const pauseResumeSupported = Boolean(
    ttsSupported &&
      typeof win.speechSynthesis?.pause === 'function' &&
      typeof win.speechSynthesis?.resume === 'function'
  );
  return { ttsSupported, sttSupported, pauseResumeSupported };
}

export function findBestVoiceForLanguage(
  voices: ReadonlyArray<{ lang: string; name?: string }>,
  bcp47Lang: string
): { lang: string; name?: string } | null {
  const target = String(bcp47Lang || '').trim().toLowerCase();
  if (!target || voices.length === 0) return null;
  const prefix = target.split('-')[0];

  const exact = voices.find((v) => v.lang.toLowerCase() === target);
  if (exact) return exact;

  const partial = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
  return partial || null;
}
