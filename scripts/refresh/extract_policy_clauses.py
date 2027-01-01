#!/usr/bin/env python3
"""
Reusable clause extractor for Indian insurer travel policy wording / CIS PDFs (#17).

Usage:
    python scripts/refresh/extract_policy_clauses.py path/to/policy.pdf
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from pypdf import PdfReader

PATTERNS = {
    "uin": r"(?:UIN|Unique Identification No\.?)\s*[:\-]?\s*([A-Z0-9/\-\.]{8,40})",
    "irdai_reg_no": r"IRDAI\s+Reg(?:n|istration)?\.?\s*No\.?\s*[:\-]?\s*(\d{2,4})",
    "ped_months": r"(\d{2}\s*months?\s+prior\s+to[^.]{0,120})",
    "free_look": r"(free[\s\-]*look[^.]{0,180})",
    "toll_free": r"(1800[\s\-]?\d{2,4}[\s\-]?\d{4}|1860[\s\-]?\d{3}[\s\-]?\d{4})",
    "alcohol_exclusion": r"([^.]{0,80}(?:intoxicating liquor|alcohol)[^.]{0,120})",
}


def extract_summary(pdf_path: Path) -> dict[str, object]:
    reader = PdfReader(str(pdf_path))
    full_text = "\n".join((page.extract_text() or "") for page in reader.pages)
    compact = re.sub(r"\s+", " ", full_text)

    findings: dict[str, object] = {
        "file": pdf_path.name,
        "pages": len(reader.pages),
        "characters": len(compact),
    }
    for key, pattern in PATTERNS.items():
        match = re.search(pattern, compact, re.IGNORECASE)
        findings[key] = match.group(1).strip() if match else None
    return findings


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python scripts/refresh/extract_policy_clauses.py <pdf-path> [...]", file=sys.stderr)
        return 1
    results = [extract_summary(Path(arg)) for arg in sys.argv[1:]]
    print(json.dumps(results, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
