"""Shared Travelerly ML FastAPI Service.

- Reads ml/registry.json and loads ONLY models with enabled=true.
- Deterministic emergency keyword override (112) runs BEFORE any model on /classify.
- Validates input lengths, reports model versions, and NEVER logs raw query text or PII.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from ml.common.emergency import match_emergency_keyword

ROOT = Path(__file__).resolve().parents[2]
REGISTRY_PATH = ROOT / "ml" / "registry.json"


def load_registry() -> dict[str, Any]:
    return json.loads(REGISTRY_PATH.read_text(encoding="utf-8"))


REGISTRY = load_registry()
MODELS = REGISTRY["models"]

app = FastAPI(title="Travelerly ML Service", version="0.1.0")

# Lazy singleton for Model 8 (enabled by default in registry)
_rule_searcher: Any = None


def get_rule_searcher() -> Any:
    global _rule_searcher
    if _rule_searcher is None:
        from ml.rule_search.search import OfficialRuleSearcher

        _rule_searcher = OfficialRuleSearcher()
    return _rule_searcher


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=300)
    top_k: int = Field(default=3, ge=1, le=5)


class ClassifyRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=400)


@app.get("/health")
def health() -> dict[str, Any]:
    enabled = {name: meta["version"] for name, meta in MODELS.items() if meta.get("enabled")}
    return {
        "status": "ok",
        "registry_version": REGISTRY.get("schema_version"),
        "enabled_models": enabled,
        "emergency_override": "always_on",
    }


@app.post("/v1/classify")
def classify(req: ClassifyRequest) -> dict[str, Any]:
    # Safety-critical deterministic rule ALWAYS runs first, regardless of model state.
    kw = match_emergency_keyword(req.text)
    if kw:
        return {
            "label": "emergency",
            "source": "deterministic_emergency_rule",
            "matched_keyword": kw,
            "emergency_number": "112",
            "model_version": "rule-v1",
        }

    meta = MODELS["query_classifier"]
    if not meta.get("enabled"):
        raise HTTPException(
            status_code=503,
            detail={
                "code": "MODEL_DISABLED",
                "message": "query_classifier is disabled pending human-labelled dataset verification.",
            },
        )
    raise HTTPException(status_code=503, detail={"code": "MODEL_NOT_LOADED", "message": "Trained weights not loaded."})


@app.get("/v1/flights/otp")
def flight_otp_summary() -> dict[str, Any]:
    meta = MODELS["airline_trend_forecast"]
    if not meta.get("enabled"):
        raise HTTPException(
            status_code=503,
            detail={"code": "MODEL_DISABLED", "message": "airline_trend_forecast is disabled."},
        )
    summary_path = ROOT / "data" / "clean" / "dgca-otp-summary.json"
    data = json.loads(summary_path.read_text(encoding="utf-8"))
    return {**data, "model_version": meta["version"]}


@app.post("/v1/rules/search")
def search_rules(req: SearchRequest) -> dict[str, Any]:
    # Also surface emergency notice if the user searches an emergency phrase.
    kw = match_emergency_keyword(req.query)
    meta = MODELS["rule_search"]
    if not meta.get("enabled"):
        raise HTTPException(
            status_code=503,
            detail={"code": "MODEL_DISABLED", "message": "rule_search is currently disabled."},
        )

    res = get_rule_searcher().search(req.query, top_k=req.top_k)
    return {
        **res,
        "model_version": meta["version"],
        "emergency_override": {"matched": True, "number": "112", "keyword": kw} if kw else {"matched": False},
    }
