# Model 9 — Model Card (`document_ocr`)

- **Enabled:** `false` (on-device client integration ready to wire when `tesseract.js` is approved; no server endpoint).
- **Deterministic post-check:** Passport validity (e.g. 6-month rule) is computed by exact date math, never by an ML model.
- **Limits:** Low light, glare, skewed photos, or older laminated passports produce OCR errors — user confirmation is mandatory.
