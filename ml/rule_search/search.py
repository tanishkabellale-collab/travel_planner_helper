"""Model 8 — Multilingual official rule search (intfloat/multilingual-e5-small, MIT).

Returns the exact official passage with its source link and status.
If best cosine similarity < MIN_SCORE, honestly returns found=False and empty results.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np

MODEL_NAME = "intfloat/multilingual-e5-small"
MIN_SCORE = 0.78
CORPUS_PATH = Path(__file__).resolve().parent / "corpus.json"


class OfficialRuleSearcher:
    def __init__(self, corpus_path: Path = CORPUS_PATH, min_score: float = MIN_SCORE) -> None:
        self.corpus_path = corpus_path
        self.min_score = min_score
        self._model: Any = None
        self._docs: list[dict[str, Any]] = []
        self._embeddings: np.ndarray | None = None

    def _ensure_loaded(self) -> None:
        if self._model is not None and self._embeddings is not None:
            return
        from sentence_transformers import SentenceTransformer

        self._docs = json.loads(self.corpus_path.read_text(encoding="utf-8"))
        self._model = SentenceTransformer(MODEL_NAME)
        passages = [f"passage: {d['title']}. {d['text']}" for d in self._docs]
        self._embeddings = self._model.encode(passages, normalize_embeddings=True, show_progress_bar=False)

    def search(self, query: str, top_k: int = 3) -> dict[str, Any]:
        q = query.strip()
        if not q:
            return {"found": False, "message": "Empty query.", "results": [], "model": MODEL_NAME}
        self._ensure_loaded()
        assert self._model is not None and self._embeddings is not None

        q_vec = self._model.encode([f"query: {q}"], normalize_embeddings=True, show_progress_bar=False)[0]
        scores = self._embeddings @ q_vec
        ranked = np.argsort(-scores)[: max(1, min(top_k, 10))]
        results: list[dict[str, Any]] = []
        for idx in ranked:
            score = float(scores[idx])
            if score < self.min_score:
                continue
            doc = self._docs[int(idx)]
            results.append({**doc, "score": round(score, 4)})

        if not results:
            return {
                "found": False,
                "message": "No matching official passage found above the confidence threshold.",
                "results": [],
                "model": MODEL_NAME,
            }
        return {"found": True, "results": results, "model": MODEL_NAME}
