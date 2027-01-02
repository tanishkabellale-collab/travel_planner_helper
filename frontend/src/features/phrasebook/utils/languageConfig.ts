/**
 * Feature #9 — Supported Multilingual Configuration (15 Languages).
 * Covers 10 Indian languages + 5 international travel languages with
 * native names, script direction (RTL for Arabic), and BCP-47 speech tags.
 */

export interface SupportedLanguage {
  code: string;
  name: string;
  native_name: string;
  script: string;
  speech_lang: string;
  direction: 'ltr' | 'rtl';
  region: 'indian' | 'international';
}

export const SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = Object.freeze([
  // 10 Indian languages
  { code: 'en', name: 'English', native_name: 'English', script: 'Latin', speech_lang: 'en-IN', direction: 'ltr', region: 'indian' },
  { code: 'hi', name: 'Hindi', native_name: 'हिन्दी', script: 'Devanagari', speech_lang: 'hi-IN', direction: 'ltr', region: 'indian' },
  { code: 'mr', name: 'Marathi', native_name: 'मराठी', script: 'Devanagari', speech_lang: 'mr-IN', direction: 'ltr', region: 'indian' },
  { code: 'bn', name: 'Bengali', native_name: 'বাংলা', script: 'Bengali', speech_lang: 'bn-IN', direction: 'ltr', region: 'indian' },
  { code: 'gu', name: 'Gujarati', native_name: 'ગુજરાતી', script: 'Gujarati', speech_lang: 'gu-IN', direction: 'ltr', region: 'indian' },
  { code: 'ta', name: 'Tamil', native_name: 'தமிழ்', script: 'Tamil', speech_lang: 'ta-IN', direction: 'ltr', region: 'indian' },
  { code: 'te', name: 'Telugu', native_name: 'తెలుగు', script: 'Telugu', speech_lang: 'te-IN', direction: 'ltr', region: 'indian' },
  { code: 'kn', name: 'Kannada', native_name: 'ಕನ್ನಡ', script: 'Kannada', speech_lang: 'kn-IN', direction: 'ltr', region: 'indian' },
  { code: 'ml', name: 'Malayalam', native_name: 'മലയാളം', script: 'Malayalam', speech_lang: 'ml-IN', direction: 'ltr', region: 'indian' },
  { code: 'pa', name: 'Punjabi', native_name: 'ਪੰਜਾਬੀ', script: 'Gurmukhi', speech_lang: 'pa-IN', direction: 'ltr', region: 'indian' },
  // 5 International languages
  { code: 'ja', name: 'Japanese', native_name: '日本語', script: 'Kanji / Kana', speech_lang: 'ja-JP', direction: 'ltr', region: 'international' },
  { code: 'fr', name: 'French', native_name: 'Français', script: 'Latin', speech_lang: 'fr-FR', direction: 'ltr', region: 'international' },
  { code: 'es', name: 'Spanish', native_name: 'Español', script: 'Latin', speech_lang: 'es-ES', direction: 'ltr', region: 'international' },
  { code: 'de', name: 'German', native_name: 'Deutsch', script: 'Latin', speech_lang: 'de-DE', direction: 'ltr', region: 'international' },
  { code: 'ar', name: 'Arabic', native_name: 'العربية', script: 'Arabic', speech_lang: 'ar-SA', direction: 'rtl', region: 'international' },
]);

export const LANGUAGE_BY_CODE: Readonly<Record<string, SupportedLanguage>> = Object.freeze(
  Object.fromEntries(SUPPORTED_LANGUAGES.map((l) => [l.code, l]))
);

export function getLanguageMeta(code: string | null | undefined): SupportedLanguage | null {
  const key = String(code || '').trim().toLowerCase();
  return LANGUAGE_BY_CODE[key] || null;
}

export function isSupportedLanguageCode(code: string | null | undefined): boolean {
  return Boolean(getLanguageMeta(code));
}

export const TRANSLATION_CONTEXTS = Object.freeze([
  { id: 'general', label: 'General' },
  { id: 'airport', label: 'Airport' },
  { id: 'hotel', label: 'Hotel' },
  { id: 'restaurant', label: 'Restaurant' },
  { id: 'transport', label: 'Transport' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'medical', label: 'Medical Assistance' },
  { id: 'emergency', label: 'Emergency' },
]);

export interface EssentialEmergencyPhrase {
  id: string;
  english: string;
  context: 'emergency' | 'medical';
  priority: 'critical' | 'high';
  note: string;
}

export const ESSENTIAL_EMERGENCY_PHRASES: readonly EssentialEmergencyPhrase[] = Object.freeze([
  { id: 'em-help', english: 'I need help.', context: 'emergency', priority: 'critical', note: 'Immediate distress alert' },
  { id: 'em-police', english: 'Call the police.', context: 'emergency', priority: 'critical', note: 'Safety / crime emergency' },
  { id: 'em-doctor', english: 'I need a doctor.', context: 'medical', priority: 'critical', note: 'Urgent medical care' },
  { id: 'em-ambulance', english: 'Please call an ambulance.', context: 'medical', priority: 'critical', note: 'Life-threatening medical emergency' },
  { id: 'em-lost', english: 'I am lost.', context: 'emergency', priority: 'high', note: 'Navigation / safety help' },
  { id: 'em-not-understand', english: 'I do not understand.', context: 'emergency', priority: 'high', note: 'Language barrier clarification' },
  { id: 'em-assist', english: 'I need emergency assistance.', context: 'emergency', priority: 'critical', note: 'General urgent assistance' },
]);
