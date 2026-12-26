"""Deterministic exact emergency keyword override (no ML model).

Rule: emergency keywords ALWAYS trigger the 112 notice regardless of any model score.
Covers English, Hindi (Devanagari), Marathi (Devanagari), and common Hinglish romanisations.
"""

from __future__ import annotations

import re

EMERGENCY_PHRASES = (
    # English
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
    # Hinglish / Romanised Hindi-Marathi
    "bachao",
    "madad chahiye",
    "police bulao",
    "accident hua",
    "hospital emergency",
    "mera peecha",
    "koi peecha",
    "khatra hai",
    "madat kara",
    # Hindi (Devanagari)
    "बचाओ",
    "आपातकाल",
    "पुलिस बुलाओ",
    "एम्बुलेंस",
    "पीछा कर रहा",
    "पीछा कर रही",
    "खतरा है",
    "मदद करो",
    "हमला",
    # Marathi (Devanagari)
    "वाचवा",
    "मदत करा",
    "पोलीस बोलवा",
    "रुग्णवाहिका",
    "पाठलाग",
    "आणीबाणी",
)

_WORD_PATTERNS = [
    re.compile(rf"(?<!\w){re.escape(p)}(?!\w)", re.IGNORECASE)
    if re.match(r"^[a-z0-9 ]+$", p, re.IGNORECASE)
    else re.compile(re.escape(p), re.IGNORECASE)
    for p in EMERGENCY_PHRASES
]


def match_emergency_keyword(text: str) -> str | None:
    """Return the matched emergency phrase if present, else None."""
    if not text:
        return None
    for phrase, pat in zip(EMERGENCY_PHRASES, _WORD_PATTERNS):
        if pat.search(text):
            return phrase
    return None
