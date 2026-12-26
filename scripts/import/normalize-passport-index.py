"""Normalize MIT ilyankou/passport-index-dataset into a compact secondary lookup JSON."""

from __future__ import annotations

import csv
import json
from pathlib import Path

IN_CSV = Path("data/raw/passport-index-tidy.csv")
OUT_JSON = Path("data/clean/visas-passport-index.json")


def main() -> None:
    matrix: dict[str, dict[str, str]] = {}
    rows = 0
    with IN_CSV.open("r", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            p = r["Passport"].strip()
            d = r["Destination"].strip()
            req = r["Requirement"].strip()
            if not p or not d or p == d or req == "-1":
                continue
            matrix.setdefault(p, {})[d] = req
            rows += 1

    payload = {
        "source_url": "https://github.com/ilyankou/passport-index-dataset",
        "publisher": "ilyankou/passport-index-dataset (MIT secondary index)",
        "licence": "MIT",
        "fetched_at": "2026-12-26T18:13:00.000Z",
        "status": "needs_verification",
        "pairs_count": rows,
        "passports": sorted(matrix.keys()),
        "matrix": matrix,
        "note": "Secondary convenience matrix covering 199 passports. Always verify exact fee, validity, and documents on official MEA / destination immigration portals.",
    }
    OUT_JSON.write_text(json.dumps(payload, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {rows} pairs across {len(matrix)} passports -> {OUT_JSON} ({OUT_JSON.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
