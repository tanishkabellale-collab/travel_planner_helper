const EMERGENCY_PHRASES = [
  "112",
  "181",
  "100",
  "108",
  "emergency",
  "ambulance",
  "call police",
  "need police",
  "heart attack",
  "bleeding",
  "unconscious",
  "attacked",
  "assault",
  "stalking me",
  "following me",
  "kidnap",
  "help me now",
  "danger right now",
  "unsafe right now",
  "sexual assault",
  "harassing me",
  "bachao",
  "madad chahiye",
  "police bulao",
  "accident hua",
  "hospital emergency",
  "mera peecha",
  "koi peecha",
  "khatra hai",
  "madat kara",
  "बचाओ",
  "आपातकाल",
  "पुलिस बुलाओ",
  "एम्बुलेंस",
  "पीछा कर रहा",
  "पीछा कर रही",
  "खतरा है",
  "मदद करो",
  "हमला",
  "वाचवा",
  "मदत करा",
  "पोलीस बोलवा",
  "रुग्णवाहिका",
  "पाठलाग",
  "आणीबाणी",
] as const;

const PATTERNS = EMERGENCY_PHRASES.map((phrase) => ({
  phrase,
  regex: /^[a-z0-9 ]+$/i.test(phrase)
    ? new RegExp(`(?<!\\w)${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\w)`, "i")
    : new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
}));

/**
 * Deterministic emergency keyword matcher (no ML model).
 * Mirrors ml/common/emergency.py so 112 always surfaces even when FastAPI is offline.
 */
export function matchEmergencyKeyword(text: string): string | null {
  if (!text) return null;
  for (const { phrase, regex } of PATTERNS) {
    if (regex.test(text)) return phrase;
  }
  return null;
}
