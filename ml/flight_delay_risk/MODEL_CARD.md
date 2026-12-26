# Model 1 — Model Card (`flight_delay_risk`)

- **Enabled:** `false`
- **Leakage rule:** `strip_leakage()` removes `Departure_Delay`, `Actual_*`, `Arrival_Delay`, `Taxi_*`, `Air_Time`, `Cancel_Reason`, `Diverted` before training.
- **Split rule:** Chronological 80/20 (never random).
- **Models compared:** Dummy prior baseline, Logistic Regression, LightGBM.
- **Metrics:** Precision, Recall, F1, ROC-AUC, Brier calibration, confusion matrix.
- **Display rule:** When ever enabled, show as an **estimate with its data period**, never as a promise.
