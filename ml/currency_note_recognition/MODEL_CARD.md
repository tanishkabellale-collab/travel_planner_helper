# Model 7 — Model Card (`currency_note_recognition`)

- **Enabled:** `false`
- **Behaviour:** Returns `"not sure"` when top softmax probability is below the calibrated confidence threshold.
- **Explicit limit:** Recognises denomination only — **does NOT detect counterfeit notes**.
