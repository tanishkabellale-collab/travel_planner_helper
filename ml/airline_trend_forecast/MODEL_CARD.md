# Model 3 — Model Card (`airline_trend_forecast`)

- **Enabled:** `false` by default in `ml/registry.json` (`v1.0.0`, standalone optional microservice)
- **Data source:** `Vonter/india-aviation-traffic/aggregated/daily.csv` (**ODbL-1.0**, DGCA India)
- **Data period:** `2021-07-29` to `2026-09-20` (`7,768` daily airline observations → `360` airline-month rows)
- **Evaluation window:** Latest 12 months (`2025-09` → `2026-09`, `60` airline-month rows)
- **Results (MAE in OTP percentage points — lower is better):**
  - `last_month` baseline (`lag_1`): **`5.009`**
  - `same_month_last_year` baseline (`lag_12`): **`8.742`**
  - `seasonal_blend`: `5.452` *(did not beat baseline)*
  - `lightgbm`: `5.269` *(did not beat baseline)*
  - **`ridge`:** **`4.811`** ✅ **beats best baseline (`-0.198` pp)**
- **Display rule:** Always shown as a historical monthly estimate with its data period, never as a promise for an individual flight.
