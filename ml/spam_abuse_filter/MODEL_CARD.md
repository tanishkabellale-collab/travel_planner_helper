# Model 6 — Model Card (`spam_abuse_filter`)

- **Enabled:** `false` _(pending Hinglish error audit)_
- **Data source:** `textdetox/multilingual_toxicity_dataset` (Hugging Face, **OpenRAIL++**) — `4,900` EN + `4,963` HI deduplicated rows (`7,890` train / `1,973` stratified test)
- **Results (holdout `n=1,973`):**
  - `dummy_baseline`: macro-F1 `0.3359`
  - `tfidf_logreg`: overall macro-F1 **`0.9295`** (EN **`0.9314`**, HI **`0.9275`**)
  - `tfidf_linearsvc`: overall macro-F1 **`0.9453`** (EN **`0.9449`**, HI **`0.9456`**)
- **Known gap:** `textdetox` covers English and Hindi Devanagari only — **Hinglish error audit is NOT done yet**, so production gating stays OFF.
- **Hard guardrail:** Flag-only aid for human moderators. Never blocks emergency keywords or auto-deletes reports.
