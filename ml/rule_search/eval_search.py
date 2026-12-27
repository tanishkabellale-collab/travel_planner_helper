"""Evaluate Model 8 Recall@3 strictly on human-written questions (no fabricated queries)."""

from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path

from ml.rule_search.search import OfficialRuleSearcher

MIN_HUMAN_QUESTIONS = 100


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--questions", type=Path, default=Path("ml/rule_search/eval_questions_template.csv"))
    parser.add_argument("--out", type=Path, default=Path("ml/rule_search/eval_recall3.json"))
    args = parser.parse_args()

    rows: list[dict[str, str]] = []
    with args.questions.open("r", encoding="utf-8") as f:
        lines = (line for line in f if line.strip() and not line.lstrip().startswith("#"))
        for r in csv.DictReader(lines):
            if r.get("question") and r.get("expected_doc_id"):
                rows.append({k: (v or "").strip() for k, v in r.items()})

    if len(rows) == 0:
        report = {
            "model": "intfloat/multilingual-e5-small",
            "status": "PROVISIONAL_AWAITING_HUMAN_QUESTIONS",
            "question_count": 0,
            "required_human_questions": MIN_HUMAN_QUESTIONS,
            "recall_at_3": None,
        }
        args.out.write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(json.dumps(report, indent=2))
        return

    searcher = OfficialRuleSearcher()
    hits = 0
    for r in rows:
        res = searcher.search(r["question"], top_k=3)
        ids = [d["id"] for d in res["results"]]
        if r["expected_doc_id"] in ids:
            hits += 1

    report = {
        "model": "intfloat/multilingual-e5-small",
        "status": "EVALUATED" if len(rows) >= MIN_HUMAN_QUESTIONS else "PROVISIONAL",
        "question_count": len(rows),
        "required_human_questions": MIN_HUMAN_QUESTIONS,
        "hits_at_3": hits,
        "recall_at_3": round(hits / len(rows), 4),
    }
    args.out.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
