# Optional ML Package (`ml/`)

Completely separate from the Next.js web app. **All models are OFF by default** in [`registry.json`](registry.json). The web app does not import or call this directory and works 100% without Python.

Only models that exist, are trained or grounded in fetched official data, and reproduce their reported metrics are included. Untrained models are intentionally omitted.

## Included Models (All `enabled: false` by default)

| Model                    | Purpose                                              | Data & Licence                                                                                            | Reproduced Metric (`2026-12-27`)                                               | Limits                                                                                                                               |
| ------------------------ | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `airline_trend_forecast` | Monthly airline on-time performance estimate (`#15`) | DGCA daily OTP via `Vonter/india-aviation-traffic` (`ODbL-1.0`, `2021-07-29` → `2026-09-20`, `7,768` obs) | `Ridge` MAE **`4.811` pp** vs last-month baseline `5.009` pp & YoY `8.742` pp  | Historical average only; never promises punctuality for a specific flight.                                                           |
| `spam_abuse_filter`      | Flag-only moderation aid (`#2` / shared)             | `textdetox/multilingual_toxicity_dataset` (`OpenRAIL++`, `4,900` EN + `4,963` HI Devanagari)              | `LinearSVC` macro-F1 **`0.9453`** (EN `0.9449`, HI `0.9456`) vs dummy `0.3359` | **English & Hindi Devanagari ONLY. No Hinglish claim or coverage.** Flag-only for human moderators; never blocks emergency keywords. |
| `rule_search`            | Verbatim official-rule retrieval (`#14/#15/#17`)     | Pretrained `intfloat/multilingual-e5-small` (`MIT`) over `corpus.json` (`>= 0.78` cosine threshold)       | `PROVISIONAL_AWAITING_HUMAN_QUESTIONS` (`Recall@3: null`)                      | Formal 100-question human Recall@3 benchmark not yet collected.                                                                      |

## Reproduce & Test

```bash
python ml/airline_trend_forecast/train_dgca_otp.py
python ml/spam_abuse_filter/train_textdetox.py
python -m pytest ml/tests/test_ml.py -q
```

To run the optional standalone FastAPI service (returns `503 MODEL_DISABLED` for every disabled model; deterministic `112` keyword override stays active):

```bash
python -m uvicorn ml.service.main:app --host 127.0.0.1 --port 8000
```
