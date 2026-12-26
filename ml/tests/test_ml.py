"""Tests for the optional, default-OFF Safar Go ML package."""

from __future__ import annotations

import json
from pathlib import Path

from fastapi.testclient import TestClient

from ml.common.emergency import match_emergency_keyword
from ml.service.main import app

ROOT = Path(__file__).resolve().parents[2]
REGISTRY = json.loads((ROOT / "ml" / "registry.json").read_text(encoding="utf-8"))


def test_only_three_reproducible_models_and_all_default_off() -> None:
    expected = {"airline_trend_forecast", "spam_abuse_filter", "rule_search"}
    assert set(REGISTRY["models"].keys()) == expected
    for name, meta in REGISTRY["models"].items():
        assert meta["enabled"] is False, f"{name} must stay OFF by default"


def test_airline_trend_eval_beats_baselines() -> None:
    ev = json.loads((ROOT / "ml" / "airline_trend_forecast" / "eval.json").read_text(encoding="utf-8"))
    assert ev["beats_baselines"] is True
    assert ev["candidates"]["ridge_mae"] < ev["baselines"]["last_month_lag1_mae"]
    assert ev["candidates"]["ridge_mae"] < ev["baselines"]["same_month_last_year_lag12_mae"]


def test_spam_filter_eval_makes_no_hinglish_claim() -> None:
    ev = json.loads((ROOT / "ml" / "spam_abuse_filter" / "eval.json").read_text(encoding="utf-8"))
    assert ev["results"]["tfidf_linearsvc"]["overall"]["macro_f1"] > 0.9
    assert "NOT EVALUATED" in ev["hinglish_audit"]


def test_emergency_keyword_override_multilingual() -> None:
    assert match_emergency_keyword("call police right now") is not None
    assert match_emergency_keyword("bachao koi peecha kar raha") is not None
    assert match_emergency_keyword("बचाओ मदद करो") is not None
    assert match_emergency_keyword("वाचवा पोलीस बोलवा") is not None
    assert match_emergency_keyword("what is the baggage allowance") is None


def test_service_endpoints_respect_default_off_and_emergency_rule() -> None:
    client = TestClient(app)
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["enabled_models"] == {}

    assert client.get("/v1/flights/otp/eval").status_code == 503
    assert client.post("/v1/rules/search", json={"query": "DGCA refund timeline"}).status_code == 503

    em = client.post("/v1/emergency-check", json={"text": "emergency need ambulance"})
    assert em.status_code == 200
    assert em.json()["emergency"] is True
    assert em.json()["emergency_number"] == "112"
