"""Optional standalone Safar Go ML FastAPI Service.

- Completely separate from the Next.js web app; app works 100% without it.
- Reads ml/registry.json and loads ONLY models with enabled=true (all default OFF).
- Deterministic emergency keyword override (112) runs BEFORE any model lookup.
- Never logs raw query text or personal data.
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

app = FastAPI(title="Safar Go Optional ML Service", version="0.1.0")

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


class EmergencyCheckRequest(BaseModel):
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


@app.post("/v1/emergency-check")
def emergency_check(req: EmergencyCheckRequest) -> dict[str, Any]:
    kw = match_emergency_keyword(req.text)
    if kw:
        return {
            "emergency": True,
            "emergency_number": "112",
            "matched_keyword": kw,
            "source": "deterministic_emergency_rule",
        }
    return {"emergency": False, "emergency_number": None, "matched_keyword": None}


@app.get("/v1/flights/otp/eval")
def flight_otp_eval() -> dict[str, Any]:
    meta = MODELS["airline_trend_forecast"]
    if not meta.get("enabled"):
        raise HTTPException(
            status_code=503,
            detail={"code": "MODEL_DISABLED", "message": "airline_trend_forecast is disabled by default."},
        )
    eval_path = ROOT / "ml" / "airline_trend_forecast" / "eval.json"
    return {**json.loads(eval_path.read_text(encoding="utf-8")), "model_version": meta["version"]}


@app.post("/v1/rules/search")
def search_rules(req: SearchRequest) -> dict[str, Any]:
    kw = match_emergency_keyword(req.query)
    meta = MODELS["rule_search"]
    if not meta.get("enabled"):
        raise HTTPException(
            status_code=503,
            detail={
                "code": "MODEL_DISABLED",
                "message": "rule_search is disabled by default pending 100-question human Recall@3 evaluation.",
            },
        )
    res = get_rule_searcher().search(req.query, top_k=req.top_k)
    return {
        **res,
        "model_version": meta["version"],
        "emergency_override": {"matched": True, "number": "112", "keyword": kw} if kw else {"matched": False},
    }
