"""Pytest suite for Travelerly ML foundations, guardrails, corpus integrity, and FastAPI service."""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
from fastapi.testclient import TestClient

from ml.airline_trend_forecast.train import evaluate_forecasts
from ml.common.dedup import remove_cross_split_leaks
from ml.common.emergency import match_emergency_keyword
from ml.flight_delay_risk.train import strip_leakage
from ml.service.main import app


def test_emergency_keywords_multilingual() -> None:
    assert match_emergency_keyword("Please call 112 right now") == "112"
    assert match_emergency_keyword("bachao koi mera peecha kar raha hai") == "bachao"
    assert match_emergency_keyword("मुझे पुलिस बुलाओ") == "पुलिस बुलाओ"
    assert match_emergency_keyword("वाचवा मदत करा") == "वाचवा"
    assert match_emergency_keyword("What is the UK visitor visa fee?") is None


def test_cross_split_dedup_removes_exact_and_near_duplicates() -> None:
    train = [
        "My flight was cancelled 4 hours before departure",
        "My flight was cancelled 4 hours before departures!",
        "Where is the nearest accessible railway station in Pune?",
    ]
    test = ["My flight was cancelled 4 hours before departure"]
    keep_idx, removed = remove_cross_split_leaks(train, test, threshold=0.8)
    assert keep_idx == [2]
    assert len(removed) == 2


def test_flight_delay_strip_leakage_drops_post_departure_columns() -> None:
    df = pd.DataFrame(
        {
            "flight_date": ["2025-01-01"],
            "airline": ["6E"],
            "Departure_Delay": [35],
            "Arrival_Delay": [42],
            "actual_departure": ["10:35"],
            "taxi_out": [18],
            "is_delayed_15": [1],
        }
    )
    clean, dropped = strip_leakage(df, target_col="is_delayed_15", time_col="flight_date")
    assert "Departure_Delay" in dropped
    assert "Arrival_Delay" in dropped
    assert "actual_departure" in dropped
    assert "taxi_out" in dropped
    assert set(clean.columns) == {"flight_date", "airline", "is_delayed_15"}


def test_airline_trend_forecast_requires_more_than_12_months() -> None:
    short_df = pd.DataFrame(
        {
            "month": pd.date_range("2025-01-01", periods=10, freq="MS"),
            "airline": ["6E"] * 10,
            "delay_rate": [0.1] * 10,
        }
    )
    assert evaluate_forecasts(short_df, "delay_rate")["status"] == "INSUFFICIENT_HISTORY"


def test_airline_trend_forecast_evaluates_latest_12_months_on_math_fixture() -> None:
    months = pd.date_range("2023-01-01", periods=30, freq="MS")
    df = pd.DataFrame(
        {
            "month": months,
            "airline": ["6E"] * 30,
            "delay_rate": [0.10 + (i % 12) * 0.01 for i in range(30)],
        }
    )
    res = evaluate_forecasts(df, "delay_rate")
    assert res["status"] == "EVALUATED"
    assert res["n_rows"] == 12
    assert res["mae_same_month_last_year_baseline"] == 0.0


def test_rule_search_corpus_has_provenance_on_every_passage() -> None:
    corpus_path = Path("ml/rule_search/corpus.json")
    docs = json.loads(corpus_path.read_text(encoding="utf-8"))
    assert len(docs) >= 50
    for d in docs:
        assert d["id"]
        assert d["feature"] in ("#12", "#14", "#15", "#17")
        assert d["source_url"].startswith("https://")
        assert d["publisher"]
        assert d["status"] in ("verified_official", "needs_verification", "unknown")


def test_fastapi_health_emergency_override_and_disabled_gate() -> None:
    client = TestClient(app)
    h = client.get("/health")
    assert h.status_code == 200
    body = h.json()
    assert body["emergency_override"] == "always_on"
    assert "rule_search" in body["enabled_models"]
    assert "airline_trend_forecast" in body["enabled_models"]
    assert "query_classifier" not in body["enabled_models"]

    # Enabled Model 3 returns real DGCA OTP summary with Ridge MAE metrics
    otp = client.get("/v1/flights/otp")
    assert otp.status_code == 200
    otp_body = otp.json()
    assert otp_body["model_eval"]["beats_baselines"] is True
    assert len(otp_body["airlines"]) >= 5

    # Emergency keyword ALWAYS returns 112 even while query_classifier is disabled
    em = client.post("/v1/classify", json={"text": "Someone is stalking me, call police"})
    assert em.status_code == 200
    assert em.json()["emergency_number"] == "112"
    assert em.json()["source"] == "deterministic_emergency_rule"

    # Non-emergency returns 503 MODEL_DISABLED while awaiting human dataset
    dis = client.post("/v1/classify", json={"text": "What is the UK visa fee?"})
    assert dis.status_code == 503
    assert dis.json()["detail"]["code"] == "MODEL_DISABLED"

    # Input validation
    bad = client.post("/v1/classify", json={"text": ""})
    assert bad.status_code == 422
