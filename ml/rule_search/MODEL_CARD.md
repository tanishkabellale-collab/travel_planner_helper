# Model 8 — Model Card (`rule_search`)

- **Model:** `intfloat/multilingual-e5-small` (pretrained, NOT fine-tuned by us)
- **Licence:** **MIT** (verified on Hugging Face)
- **Behaviour:** Encodes corpus passages with `passage:` prefix and queries with `query:` prefix; computes cosine similarity. Returns top-k passages only if similarity >= `0.78`; otherwise explicitly returns `found: false` ("No matching official passage found").
- **Enabled:** `false` by default in `ml/registry.json` (zero generated text — only returns verbatim fetched official passages with links; kept OFF pending 100-question human Recall@3 benchmark).
- **Known limits:** Formal 100-question human Recall@3 benchmark has NOT yet been collected (`PROVISIONAL_AWAITING_HUMAN_QUESTIONS`).
