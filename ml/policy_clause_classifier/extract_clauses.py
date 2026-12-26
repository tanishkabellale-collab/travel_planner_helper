"""Model 4 — Extract candidate clauses from fetched official insurer PDF text for human labelling."""

from __future__ import annotations

import csv
import re
from pathlib import Path

EXTRACTED_DIR = Path("data/raw/extracted")
OUT_CSV = Path("ml/policy_clause_classifier/clauses_to_label.csv")

SOURCES = [
    ("tata_aig", "tata_aig_international", EXTRACTED_DIR / "tataaig.txt"),
    ("bajaj_general", "bajaj_travel_ace", EXTRACTED_DIR / "bajaj.txt"),
    ("go_digit", "godigit_happy_traveller", EXTRACTED_DIR / "godigit.txt"),
]


def main() -> None:
    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    rows: list[dict[str, str]] = []
    for insurer, product, path in SOURCES:
        if not path.exists():
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        cleaned = re.sub(r"--- PAGE \d+ ---", "\n", text)
        cleaned = re.sub(r"[ \t]+", " ", cleaned)
        cleaned = re.sub(r"\r?\n", " ", cleaned)
        sentences = [s.strip() for s in re.split(r"(?<=\.)\s+", cleaned)]
        kept = 0
        for p in sentences:
            if 100 <= len(p) <= 550 and any(
                k in p.lower() for k in ("cover", "exclu", "claim", "deductible", "free look", "pre-existing")
            ):
                rows.append(
                    {
                        "id": f"{product}_{kept:03d}",
                        "insurer": insurer,
                        "product": product,
                        "clause_text": p,
                        "label": "",  # coverage | exclusion | condition | claim_step | other
                        "annotator": "",
                    }
                )
                kept += 1
                if kept >= 25:
                    break

    with OUT_CSV.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["id", "insurer", "product", "clause_text", "label", "annotator"])
        w.writeheader()
        w.writerows(rows)
    print(f"Wrote {len(rows)} unlabelled official clauses (from {len(SOURCES)}/8 products) -> {OUT_CSV}")


if __name__ == "__main__":
    main()
