# Model 2 — Data Card (`query_classifier`)

- **Task:** 7-class intent routing (`women_safety`, `payments`, `visa`, `flight_baggage`, `insurance`, `emergency`, `other`)
- **Languages:** English (`en`), Hindi (`hi`), Marathi (`mr`), mixed Hinglish (`hinglish`)
- **Current status:** **Awaiting team-labelled dataset** (`ml/data/to_label.csv` contains template header only — zero invented rows)
- **Licensed public source for `other`:** `AmazonScience/massive` (`en-US`, `hi-IN`, `mr-IN`), licence **CC BY 4.0** (verified via Hugging Face)
- **Required thresholds:**
  - Train + Val: **>= 300 examples per class** (synthetic rows allowed ONLY in train, marked `is_synthetic=true`)
  - Test: **>= 40 human-written examples per class** (`is_synthetic=false`)
- **Leakage prevention:** `ml/common/dedup.py` strips exact and char-shingle (Jaccard >= 0.8) train/test overlaps before training.
