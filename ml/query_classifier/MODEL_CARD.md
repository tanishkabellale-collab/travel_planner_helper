# Model 2 — Model Card (`query_classifier`)

- **Enabled in `ml/registry.json`:** `false` (off until human dataset gate is met and MuRIL beats TF-IDF+LR baseline)
- **Base model:** `google/muril-base-cased` (licence **Apache-2.0**, verified on Hugging Face)
- **Baseline:** `TfidfVectorizer(char_wb, 3-5)` + balanced `LogisticRegression` (`ml/query_classifier/train_baseline.py`)
- **Training notebook:** `ml/query_classifier/colab_muril_finetune.ipynb` (fixed seed `42`, optional ONNX export)
- **Hard safety guardrail:** Deterministic keyword check (`ml/common/emergency.py`) runs first and **always** shows `112` regardless of model output.
- **What this model does NOT do:** It never generates travel, legal, financial, or medical advice — it only routes the query to the right feature page.
- **Known limits:** No evaluation metrics exist yet (`PROVISIONAL_INSUFFICIENT_DATA`).
