# Model 4 — Data Card (`policy_clause_classifier`)

- **Labels:** `coverage`, `exclusion`, `condition`, `claim_step`, `other`
- **Requirement:** Official policy wordings from **at least 8 products**, human-labelled, split **by insurer** so test insurers are unseen.
- **Current status:** **3 of 8** full official PDF wordings fetched (`Tata AIG`, `Bajaj General`, `Go Digit`). Candidate unlabelled clauses extracted by `extract_clauses.py`. **5 more products + human labels needed** before training.
