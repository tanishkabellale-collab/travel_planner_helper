"""Model 2 (DL/ML) — Traveller Query Classifier Baseline (TF-IDF + Logistic Regression).

Does NOT invent training data or metrics.
Reads CSV rows from ml/data/to_label.csv (or --data path), ignores comments (#),
checks exact & near-duplicate leakage across train/test splits, checks whether the
test set has >=40 human-written (is_synthetic=false) rows per class, and marks the
report PROVISIONAL whenever that gate is not met.
"""

from __future__ import annotations

import argparse
import csv
import json
from collections import Counter
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score

from ml.common.dedup import remove_cross_split_leaks

LABELS = [
    "women_safety",
    "payments",
    "visa",
    "flight_baggage",
    "insurance",
    "emergency",
    "other",
]
MIN_TRAIN_PER_CLASS = 300
MIN_HUMAN_TEST_PER_CLASS = 40


def load_rows(csv_path: Path) -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    with csv_path.open("r", encoding="utf-8") as f:
        lines = (line for line in f if line.strip() and not line.lstrip().startswith("#"))
        reader = csv.DictReader(lines)
        for row in reader:
            if not row.get("text") or not row.get("label"):
                continue
            rows.append({k: (v or "").strip() for k, v in row.items()})
    return rows


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=Path("ml/data/to_label.csv"))
    parser.add_argument("--out", type=Path, default=Path("ml/query_classifier/eval_baseline.json"))
    args = parser.parse_args()

    rows = load_rows(args.data)
    train_rows = [r for r in rows if r.get("split", "train") in ("train", "val")]
    test_rows = [r for r in rows if r.get("split") == "test"]
    human_test_rows = [r for r in test_rows if r.get("is_synthetic", "false").lower() != "true"]

    train_counts = Counter(r["label"] for r in train_rows)
    human_test_counts = Counter(r["label"] for r in human_test_rows)

    readiness = {
        "total_rows": len(rows),
        "train_val_rows": len(train_rows),
        "test_rows": len(test_rows),
        "human_test_rows": len(human_test_rows),
        "train_counts_by_class": dict(train_counts),
        "human_test_counts_by_class": dict(human_test_counts),
        "meets_train_gate": all(train_counts.get(c, 0) >= MIN_TRAIN_PER_CLASS for c in LABELS),
        "meets_human_test_gate": all(human_test_counts.get(c, 0) >= MIN_HUMAN_TEST_PER_CLASS for c in LABELS),
    }

    if len(train_rows) < 7 or len(test_rows) < 7:
        report = {
            "model": "tfidf_logreg_baseline",
            "status": "PROVISIONAL_INSUFFICIENT_DATA",
            "message": (
                "Not enough labelled rows to train/evaluate. Populate ml/data/to_label.csv "
                f"with >= {MIN_TRAIN_PER_CLASS}/class train and >= {MIN_HUMAN_TEST_PER_CLASS}/class human test."
            ),
            "readiness": readiness,
        }
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(json.dumps(report, indent=2))
        return

    keep_idx, removed = remove_cross_split_leaks(
        [r["text"] for r in train_rows],
        [r["text"] for r in test_rows],
        threshold=0.8,
    )
    clean_train = [train_rows[i] for i in keep_idx]

    vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), min_df=1)
    X_train = vec.fit_transform([r["text"] for r in clean_train])
    y_train = [r["label"] for r in clean_train]
    X_test = vec.transform([r["text"] for r in test_rows])
    y_test = [r["label"] for r in test_rows]

    clf = LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)
    clf.fit(X_train, y_train)
    preds = clf.predict(X_test)

    per_lang: dict[str, dict[str, float | int]] = {}
    for lang in sorted({r.get("language", "unknown") for r in test_rows}):
        idxs = [i for i, r in enumerate(test_rows) if r.get("language", "unknown") == lang]
        yt = [y_test[i] for i in idxs]
        yp = [preds[i] for i in idxs]
        per_lang[lang] = {
            "n": len(idxs),
            "accuracy": round(float(accuracy_score(yt, yp)), 4),
            "macro_f1": round(float(f1_score(yt, yp, average="macro", zero_division=0)), 4),
        }

    cls_rep = classification_report(y_test, preds, labels=LABELS, output_dict=True, zero_division=0)
    emergency_recall = cls_rep.get("emergency", {}).get("recall")

    is_provisional = not (readiness["meets_train_gate"] and readiness["meets_human_test_gate"])
    report = {
        "model": "tfidf_logreg_baseline",
        "status": "PROVISIONAL" if is_provisional else "EVALUATED",
        "leaks_removed": len(removed),
        "accuracy": round(float(accuracy_score(y_test, preds)), 4),
        "macro_f1": round(float(f1_score(y_test, preds, average="macro", zero_division=0)), 4),
        "emergency_recall": round(float(emergency_recall), 4) if emergency_recall is not None else None,
        "per_class": cls_rep,
        "per_language": per_lang,
        "readiness": readiness,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
