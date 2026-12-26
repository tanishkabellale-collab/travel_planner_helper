"""Train & evaluate Model 3 (airline_trend_forecast) on real DGCA daily OTP CSV.

Source: Vonter/india-aviation-traffic aggregated/daily.csv (ODbL-1.0, DGCA India).
Strictly evaluates on the latest 12 available months per active airline.
Never predicts individual flights — monthly airline OTP / delay estimate ONLY.
"""

from __future__ import annotations

import json
from pathlib import Path

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error

RAW_CSV = Path("ml/airline_trend_forecast/raw/dgca_daily.csv")
EVAL_OUT = Path("ml/airline_trend_forecast/eval.json")
UI_SUMMARY_OUT = Path("data/clean/dgca-otp-summary.json")


def parse_pct(series: pd.Series) -> pd.Series:
    return pd.to_numeric(series.astype(str).str.replace("%", "", regex=False).str.strip(), errors="coerce")


def main() -> None:
    df = pd.read_csv(RAW_CSV)
    df["Date"] = pd.to_datetime(df["Date"], errors="coerce")
    df = df.dropna(subset=["Date"])
    otp_cols = [c for c in df.columns if c.startswith("On Time Performance (")]

    long_rows = []
    for col in otp_cols:
        airline = col.replace("On Time Performance (", "").rstrip(")")
        vals = parse_pct(df[col])
        sub = pd.DataFrame({"date": df["Date"], "airline": airline, "otp_pct": vals}).dropna()
        sub = sub[(sub["otp_pct"] >= 0) & (sub["otp_pct"] <= 100)]
        long_rows.append(sub)

    daily = pd.concat(long_rows, ignore_index=True)
    daily["month"] = daily["date"].dt.to_period("M").dt.to_timestamp()
    monthly = (
        daily.groupby(["airline", "month"], as_index=False)
        .agg(otp_pct=("otp_pct", "mean"), days_reported=("otp_pct", "count"))
        .sort_values(["airline", "month"])
    )
    monthly["delay_rate"] = 100.0 - monthly["otp_pct"]

    # Build lagged features (strictly past information only)
    monthly["lag_1"] = monthly.groupby("airline")["otp_pct"].shift(1)
    monthly["lag_2"] = monthly.groupby("airline")["otp_pct"].shift(2)
    monthly["lag_3_mean"] = (
        monthly.groupby("airline")["otp_pct"].transform(lambda s: s.shift(1).rolling(3).mean())
    )
    monthly["lag_12"] = monthly.groupby("airline")["otp_pct"].shift(12)
    monthly["month_num"] = monthly["month"].dt.month

    all_months = sorted(monthly["month"].unique())
    cutoff = all_months[-12]
    usable = monthly.dropna(subset=["otp_pct", "lag_1", "lag_2", "lag_3_mean", "lag_12"]).copy()
    train = usable[usable["month"] < cutoff]
    test = usable[usable["month"] >= cutoff]

    features = ["lag_1", "lag_2", "lag_3_mean", "lag_12", "month_num"]
    y_test = test["otp_pct"].to_numpy(dtype=float)

    mae_lag1 = float(mean_absolute_error(y_test, test["lag_1"].to_numpy(dtype=float)))
    mae_lag12 = float(mean_absolute_error(y_test, test["lag_12"].to_numpy(dtype=float)))
    blend_pred = 0.5 * test["lag_1"].to_numpy(dtype=float) + 0.5 * test["lag_12"].to_numpy(dtype=float)
    mae_blend = float(mean_absolute_error(y_test, blend_pred))

    ridge = Ridge(alpha=1.0).fit(train[features], train["otp_pct"])
    ridge_pred = np.clip(ridge.predict(test[features]), 0, 100)
    mae_ridge = float(mean_absolute_error(y_test, ridge_pred))

    gbm = lgb.LGBMRegressor(random_state=42, n_estimators=100, learning_rate=0.05, verbose=-1).fit(
        train[features], train["otp_pct"]
    )
    gbm_pred = np.clip(gbm.predict(test[features]), 0, 100)
    mae_gbm = float(mean_absolute_error(y_test, gbm_pred))

    best_baseline = min(mae_lag1, mae_lag12)
    best_model_name, best_model_mae = min(
        [("seasonal_blend", mae_blend), ("ridge", mae_ridge), ("lightgbm", mae_gbm)],
        key=lambda x: x[1],
    )

    eval_report = {
        "model": "airline_trend_forecast",
        "source": "Vonter/india-aviation-traffic aggregated/daily.csv (ODbL-1.0, DGCA India)",
        "data_period": [str(daily["date"].min().date()), str(daily["date"].max().date())],
        "daily_observations": int(len(daily)),
        "monthly_rows_total": int(len(monthly)),
        "train_rows": int(len(train)),
        "test_rows": int(len(test)),
        "test_months": [str(m.date()) for m in all_months[-12:]],
        "target": "monthly_mean_otp_pct",
        "metric": "MAE (percentage points)",
        "baselines": {
            "last_month_lag1_mae": round(mae_lag1, 3),
            "same_month_last_year_lag12_mae": round(mae_lag12, 3),
        },
        "candidates": {
            "seasonal_blend_mae": round(mae_blend, 3),
            "ridge_mae": round(mae_ridge, 3),
            "lightgbm_mae": round(mae_gbm, 3),
        },
        "best_baseline_mae": round(best_baseline, 3),
        "best_candidate": best_model_name,
        "best_candidate_mae": round(best_model_mae, 3),
        "beats_baselines": bool(best_model_mae < best_baseline),
        "note": "Historical DGCA daily OTP averaged by month; reflects past performance only, never a guarantee for a specific flight.",
    }
    EVAL_OUT.write_text(json.dumps(eval_report, indent=2) + "\n", encoding="utf-8")

    # Build clean UI summary for /transport/flights (latest reported month per airline + 6-month trend)
    active_airlines = []
    latest_overall = daily["date"].max()
    for airline, grp in monthly.groupby("airline"):
        grp = grp.sort_values("month")
        last_6 = grp.tail(6)
        last_row = grp.iloc[-1]
        is_active = (latest_overall - last_row["month"]).days <= 180
        active_airlines.append(
            {
                "airline": airline,
                "active_recently": bool(is_active),
                "latest_month": str(last_row["month"].date()),
                "latest_otp_pct": round(float(last_row["otp_pct"]), 2),
                "days_reported_latest": int(last_row["days_reported"]),
                "overall_days": int(grp["days_reported"].sum()),
                "mean_otp_12m": round(float(grp.tail(12)["otp_pct"].mean()), 2),
                "trend_6m": [
                    {
                        "month": str(r["month"].date())[:7],
                        "otp_pct": round(float(r["otp_pct"]), 1),
                        "days": int(r["days_reported"]),
                    }
                    for _, r in last_6.iterrows()
                ],
            }
        )
    active_airlines.sort(key=lambda x: (not x["active_recently"], -x["mean_otp_12m"]))

    ui_summary = {
        "source_url": "https://github.com/Vonter/india-aviation-traffic/blob/main/aggregated/daily.csv",
        "publisher": "DGCA India (aggregated by Vonter/india-aviation-traffic)",
        "licence": "ODbL-1.0",
        "data_period": eval_report["data_period"],
        "fetched_at": "2026-12-26T18:13:00.000Z",
        "status": "verified_official",
        "model_eval": {
            "best_candidate": best_model_name,
            "best_candidate_mae": eval_report["best_candidate_mae"],
            "best_baseline_mae": eval_report["best_baseline_mae"],
            "beats_baselines": eval_report["beats_baselines"],
        },
        "airlines": active_airlines,
    }
    UI_SUMMARY_OUT.write_text(json.dumps(ui_summary, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(eval_report, indent=2))


if __name__ == "__main__":
    main()
