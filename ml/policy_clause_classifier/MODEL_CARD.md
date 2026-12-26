# Model 4 — Model Card (`policy_clause_classifier`)

- **Enabled:** `false` (only 3/8 products fetched, 0 human-labelled clauses yet)
- **Split strategy:** Group split by `insurer` (`GroupShuffleSplit` / `GroupKFold`) so test insurers are strictly unseen.
- **UI rule:** Always display the **exact verbatim original clause** next to any predicted label.
