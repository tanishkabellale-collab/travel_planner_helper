# Travelerly ML (`ml/`)

All Python ML, DL, evaluation scripts, data cards, model cards, and the shared FastAPI serving layer live here on branch `models`.

**Core rule:** Never invent data, accuracy figures, or safety scores. Only models with `enabled: true` in [ml/registry.json](file:///e:/Software/yes/ml/registry.json) are loaded by the FastAPI service.

## Model Registry & Waves

| # | Model | Feature | Wave | Status | Enabled | Gate / Notes |
| --- | --- | --- | ---: | --- | :---: | --- |
| **1** | `flight_delay_risk` | `#15` | 2 | `awaiting_data` | ❌ | Kaggle `leofire123/indian-flight-delay-datasets` requires user download/token & provenance check. `Vonter/india-aviation-traffic` (`ODbL-1.0`) is traffic volume only. |
| **2** | `query_classifier` | all 5 | 1 | `awaiting_human_data` | ❌ | `google/muril-base-cased` (Apache-2.0) Colab notebook + TF-IDF baseline ready. Needs >=300/class train & >=40/class human test (`ml/data/to_label.csv`). Deterministic **112** override is **always ON**. |
| **3** | `airline_trend_forecast` | `#15` | 2 | `awaiting_data` | ❌ | Needs >24 months of DGCA monthly airline delay/cancellation CSVs; evaluates on latest 12 months vs last-month and YoY baselines. |
| **4** | `policy_clause_classifier` | `#17` | 2 | `awaiting_human_data` | ❌ | 3 of 8 required official policy wording PDFs fetched so far; unlabelled candidate clauses extracted to `clauses_to_label.csv`. Split by insurer. |
| **5** | `report_triage` | `#2` | 3 | `awaiting_human_data` | ❌ | Human-moderator triage aid only; never publishes, rejects, or rates areas. |
| **6** | `spam_abuse_filter` | `#2,shared` | 3 | `awaiting_data` | ❌ | Needs licensed multilingual dataset + separate Hindi/Hinglish error audit. Flag-only. |
| **7** | `currency_note_recognition` | `#12` | 3 | `awaiting_data` | ❌ | MobileNetV3 fine-tune; split by physical note; `"not sure"` below threshold. Does **not** detect counterfeit notes. |
| **8** | `rule_search` | `#14,#15,#17` | 1 | `corpus_ready_eval_pending` | **✅** | Pretrained `intfloat/multilingual-e5-small` (MIT) over **96 real fetched official passages** (`ml/rule_search/corpus.json`). Formal 100-question human Recall@3 pending. |
| **9** | `document_ocr` | `#14,#15` | 3 | `client_setup_documented` | ❌ | On-device Tesseract WASM only; images never uploaded or stored; user confirms every field. |

## Plain Rules (NO model)
- Passenger compensation (`src/lib/flights/rules.ts` — DGCA CAR M2/M4)
- Visa requirements (`src/lib/official-data/loader.ts`)
- Fee calculation & DCC warning (`src/features/money/fees-client.tsx`)
- Passport validity (exact date math)
- Emergency keywords (`ml/common/emergency.py` & `src/lib/ml/emergency-keywords.ts`)

## Not to Be Modelled
No area safety score or crime prediction, no exchange rate forecasting, no insurance recommendation, and no visa approval prediction.

## Local Run & Tests
```bash
# Build official rule-search corpus from Stage 1 data/clean/
python ml/rule_search/build_corpus.py

# Run pytest suite (emergency override, dedup, leakage, forecast, FastAPI)
python -m pytest ml/tests/test_ml.py -v

# Start shared FastAPI service (only loads enabled=true models)
python -m uvicorn ml.service.main:app --host 127.0.0.1 --port 8000
```

Set `ML_SERVICE_URL=http://127.0.0.1:8000` in `.env.local` for the Next.js server proxy (`/api/ml/rules-search`). The **browser never calls FastAPI directly**.

## Free Hosting Options Comparison (NOT deployed — ask before deploying)
| Host | Free Tier Reality | RAM / Limits | Fit for `multilingual-e5-small` (~470 MB) |
| --- | --- | --- | --- |
| **Hugging Face Spaces (Docker / FastAPI)** | Free CPU Basic (`2 vCPU`, **16 GB RAM**), sleeps after inactivity | Generous RAM; cold start on wake | **Best free fit** for transformer embeddings & ONNX classifiers |
| **Render Free Web Service** | **512 MB RAM**, sleeps after 15 min idle | Very tight for PyTorch + transformers | OK only for lightweight ONNX/scikit-learn, **not** PyTorch |
| **Fly.io** | Trial / limited small VMs (card typically required) | Small free allowances | Requires billing setup / careful monitoring |
| **Google Colab (Training only)** | Free T4 GPU sessions (temporary) | Use only for fine-tuning (`colab_muril_finetune.ipynb`) | Not for persistent API hosting |
