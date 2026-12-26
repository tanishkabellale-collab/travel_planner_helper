# Model 9 — Data Card (`document_ocr`)

- **Feature:** `#14` Passport expiry date & `#15` boarding pass details.
- **Engine:** On-device Tesseract (`tesseract.js` WASM in browser — zero server upload).
- **Privacy:** Images stay in device memory only, are **never stored or uploaded**, and the user confirms every extracted field.
