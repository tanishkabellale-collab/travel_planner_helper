"""Model 3 — Airline Monthly Delay & Cancellation Forecast (DGCA monthly data).

Baselines: (1) last month's rate, (2) same month last year's rate.
Evaluated strictly on the latest 12 months.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error


def evaluate_forecasts(df: pd.DataFrame, target_col: str) -> dict[str, object]:
    df = df.copy()
    df["month"] = pd.to_datetime(df["month"])
    df = df.sort_values(["airline", "month"])
    df["lag_1"] = df.groupby("airline")[target_col].shift(1)
    df["lag_12"] = df.groupby("airline")[target_col].shift(12)

    months = sorted(df["month"].unique())
    if len(months) <= 12:
        return {"status": "INSUFFICIENT_HISTORY", "months": len(months), "required": ">24"}

    cutoff = months[-12]
    test = df[df["month"] >= cutoff].dropna(subset=[target_col, "lag_1", "lag_12"])
    if test.empty:
        return {"status": "INSUFFICIENT_PAIRED_TEST_ROWS", "months": len(months)}

    y = test[target_col].to_numpy(dtype=float)
    mae_last = float(mean_absolute_error(y, test["lag_1"].to_numpy(dtype=float)))
    mae_yoy = float(mean_absolute_error(y, test["lag_12"].to_numpy(dtype=float)))
    # Simple seasonal-blend candidate (50% last month + 50% same month last year)
    blend = 0.5 * test["lag_1"].to_numpy(dtype=float) + 0.5 * test["lag_12"].to_numpy(dtype=float)
    mae_blend = float(mean_absolute_error(y, blend))

    best_baseline = min(mae_last, mae_yoy)
    return {
        "status": "EVALUATED",
        "target": target_col,
        "test_months": [str(m.date()) for m in months[-12:]],
        "n_rows": len(test),
        "mae_last_month_baseline": round(mae_last, 4),
        "mae_same_month_last_year_baseline": round(mae_yoy, 4),
        "mae_seasonal_blend": round(mae_blend, 4),
        "beats_baselines": mae_blend < best_baseline,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--csv", type=Path, required=True, help="Columns: month,airline,delay_rate,cancel_rate")
    parser.add_argument("--out", type=Path, default=Path("ml/airline_trend_forecast/eval.json"))
    args = parser.parse_args()

    df = pd.read_csv(args.csv)
    report = {
        "delay_rate": evaluate_forecasts(df, "delay_rate"),
        "cancel_rate": evaluate_forecasts(df, "cancel_rate"),
    }
    args.out.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
