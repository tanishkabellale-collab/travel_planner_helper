# Model 8 — Data Card (`rule_search`)

- **Corpus:** Generated strictly from Stage 1 verified/fetched JSON files (`data/clean/*.json`) via `ml/rule_search/build_corpus.py`.
- **Contents:** DGCA CAR M2/M4 passages (`#15`), UK/SG/ILP/MEA official visa entries (`#14`), RBI LRS + HDFC/ICICI bank fee schedules (`#12`), Tata AIG / Bajaj General / Go Digit policy wording summaries + Bima Bharosa (`#17`).
- **Provenance:** Every passage retains `source_url`, `publisher`, `checked_at`, and `status` (`verified_official` / `needs_verification` / `unknown`).
- **Evaluation set:** `ml/rule_search/eval_questions_template.csv` (template only; 100 human-written questions required for formal Recall@3).
