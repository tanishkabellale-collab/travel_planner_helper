"""Train & evaluate Model 6 (spam_abuse_filter) on real textdetox EN + HI parquet datasets.

Source: textdetox/multilingual_toxicity_dataset (Hugging Face, licence: OpenRAIL++).
Flag-only moderation aid — NEVER auto-deletes or blocks safety/emergency reports.
Reports metrics SEPARATELY for English and Hindi.
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC

EN_PATH = Path("ml/spam_abuse_filter/raw/en.parquet")
HI_PATH = Path("ml/spam_abuse_filter/raw/hi.parquet")
EVAL_OUT = Path("ml/spam_abuse_filter/eval.json")
MODEL_OUT = Path("ml/spam_abuse_filter/model_tfidf_lr.joblib")


def load_lang(path: Path, lang: str) -> pd.DataFrame:
    df = pd.read_parquet(path)
    text_col = "text" if "text" in df.columns else df.columns[0]
    label_col = "toxic" if "toxic" in df.columns else df.columns[1]
    out = pd.DataFrame(
        {
            "text": df[text_col].astype(str).str.strip(),
            "toxic": pd.to_numeric(df[label_col], errors="coerce").fillna(0).astype(int),
            "lang": lang,
        }
    )
    out = out[out["text"].str.len() > 0].drop_duplicates(subset=["text"])
    return out


def metrics_for(y_true, y_pred) -> dict[str, object]:
    return {
        "n": int(len(y_true)),
        "precision_toxic": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall_toxic": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1_toxic": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "macro_f1": round(float(f1_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "confusion_matrix": confusion_matrix(y_true, y_pred).tolist(),
    }


def main() -> None:
    en = load_lang(EN_PATH, "en")
    hi = load_lang(HI_PATH, "hi")
    df = pd.concat([en, hi], ignore_index=True)

    train_df, test_df = train_test_split(
        df,
        test_size=0.2,
        random_state=42,
        stratify=df["lang"] + "_" + df["toxic"].astype(str),
    )

    dummy = Pipeline(
        [("vec", TfidfVectorizer(max_features=1000)), ("clf", DummyClassifier(strategy="most_frequent"))]
    ).fit(train_df["text"], train_df["toxic"])

    lr = Pipeline(
        [
            ("vec", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), max_features=60000, sublinear_tf=True)),
            ("clf", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)),
        ]
    ).fit(train_df["text"], train_df["toxic"])

    svc = Pipeline(
        [
            ("vec", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), max_features=60000, sublinear_tf=True)),
            ("clf", LinearSVC(class_weight="balanced", random_state=42)),
        ]
    ).fit(train_df["text"], train_df["toxic"])

    results = {}
    for name, pipe in [("dummy_baseline", dummy), ("tfidf_logreg", lr), ("tfidf_linearsvc", svc)]:
        preds = pipe.predict(test_df["text"])
        en_mask = (test_df["lang"] == "en").to_numpy()
        hi_mask = (test_df["lang"] == "hi").to_numpy()
        results[name] = {
            "overall": metrics_for(test_df["toxic"], preds),
            "en": metrics_for(test_df["toxic"].to_numpy()[en_mask], preds[en_mask]),
            "hi": metrics_for(test_df["toxic"].to_numpy()[hi_mask], preds[hi_mask]),
        }

    # Save calibrated probability model (LogisticRegression) for flag-only review queue
    joblib.dump(lr, MODEL_OUT)

    report = {
        "model": "spam_abuse_filter",
        "source": "textdetox/multilingual_toxicity_dataset (Hugging Face, OpenRAIL++)",
        "counts": {
            "en_rows": int(len(en)),
            "hi_rows": int(len(hi)),
            "train_rows": int(len(train_df)),
            "test_rows": int(len(test_df)),
        },
        "results": results,
        "hinglish_audit": "NOT EVALUATED YET — dataset contains English and Hindi Devanagari only; Hinglish error audit required before production moderation.",
        "policy": "Flag-only aid for human moderators. Never blocks emergency keywords or auto-deletes reports.",
    }
    EVAL_OUT.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
