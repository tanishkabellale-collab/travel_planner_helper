"""Model 1 — Flight Delay Risk (Pre-departure ONLY, strict time split).

Compares Dummy baseline vs LogisticRegression vs LightGBM.
Drops all post-departure leakage columns (e.g. Departure_Delay, Actual_Departure,
Arrival_Delay, Cancelled_Reason) before training.
Refuses to run unless a provenance-approved CSV is supplied.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

LEAKAGE_COLUMNS = {
    "departure_delay",
    "dep_delay",
    "actual_departure",
    "arrival_delay",
    "arr_delay",
    "actual_arrival",
    "taxi_out",
    "taxi_in",
    "wheels_off",
    "wheels_on",
    "air_time",
    "cancel_reason",
    "diverted",
    "delay_cause",
}


def strip_leakage(df: pd.DataFrame, target_col: str, time_col: str) -> tuple[pd.DataFrame, list[str]]:
    dropped: list[str] = []
    keep: list[str] = []
    for col in df.columns:
        low = col.strip().lower()
        if col == target_col or col == time_col:
            keep.append(col)
        elif low in LEAKAGE_COLUMNS or "actual" in low or ("delay" in low and col != target_col):
            dropped.append(col)
        else:
            keep.append(col)
    return df[keep].copy(), dropped


def eval_model(name: str, y_true: np.ndarray, probs: np.ndarray, threshold: float = 0.5) -> dict[str, object]:
    preds = (probs >= threshold).astype(int)
    return {
        "model": name,
        "precision": round(float(precision_score(y_true, preds, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, preds, zero_division=0)), 4),
        "f1": round(float(f1_score(y_true, preds, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, probs)), 4) if len(set(y_true)) > 1 else None,
        "brier_calibration": round(float(brier_score_loss(y_true, probs)), 4),
        "confusion_matrix": confusion_matrix(y_true, preds).tolist(),
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", type=Path, required=True)
    parser.add_argument("--time-col", required=True)
    parser.add_argument("--target-col", required=True)
    parser.add_argument("--provenance-approved", action="store_true")
    parser.add_argument("--out", type=Path, default=Path("ml/flight_delay_risk/eval.json"))
    args = parser.parse_args()

    if not args.provenance_approved:
        raise SystemExit(
            "REFUSED: Run provenance checks first and pass --provenance-approved only if data is real & verified."
        )

    df = pd.read_csv(args.csv)
    df, dropped = strip_leakage(df, args.target_col, args.time_col)
    df[args.time_col] = pd.to_datetime(df[args.time_col], errors="coerce")
    df = df.dropna(subset=[args.time_col, args.target_col]).sort_values(args.time_col)

    # Strict chronological split: oldest 80% train, newest 20% test (NEVER random)
    split_idx = int(len(df) * 0.8)
    train_df, test_df = df.iloc[:split_idx], df.iloc[split_idx:]
    feature_cols = [c for c in df.columns if c not in (args.time_col, args.target_col)]
    cat_cols = [c for c in feature_cols if df[c].dtype == "object"]
    num_cols = [c for c in feature_cols if c not in cat_cols]

    pre = ColumnTransformer(
        [
            ("cat", OneHotEncoder(handle_unknown="ignore"), cat_cols),
            ("num", StandardScaler(), num_cols),
        ]
    )
    X_tr, y_tr = train_df[feature_cols], train_df[args.target_col].astype(int).to_numpy()
    X_te, y_te = test_df[feature_cols], test_df[args.target_col].astype(int).to_numpy()

    dummy = Pipeline([("pre", pre), ("clf", DummyClassifier(strategy="prior"))]).fit(X_tr, y_tr)
    lr = Pipeline([("pre", pre), ("clf", LogisticRegression(max_iter=1000, random_state=42))]).fit(X_tr, y_tr)
    gbm = Pipeline([("pre", pre), ("clf", lgb.LGBMClassifier(random_state=42, verbose=-1))]).fit(X_tr, y_tr)

    report = {
        "status": "EVALUATED",
        "dropped_leakage_columns": dropped,
        "train_period": [str(train_df[args.time_col].min()), str(train_df[args.time_col].max())],
        "test_period": [str(test_df[args.time_col].min()), str(test_df[args.time_col].max())],
        "train_rows": len(train_df),
        "test_rows": len(test_df),
        "results": [
            eval_model("dummy_prior", y_te, dummy.predict_proba(X_te)[:, 1]),
            eval_model("logistic_regression", y_te, lr.predict_proba(X_te)[:, 1]),
            eval_model("lightgbm", y_te, gbm.predict_proba(X_te)[:, 1]),
        ],
    }
    args.out.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
