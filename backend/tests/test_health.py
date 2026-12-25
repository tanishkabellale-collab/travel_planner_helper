from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.supabase_client import get_supabase_client, get_supabase_status
from app.main import create_app


def test_health_endpoint_reports_ok_and_safe_supabase_state():
    app = create_app()
    client = TestClient(app)

    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()

    assert payload["status"] == "ok"
    assert "service" in payload
    assert "environment" in payload
    assert "timestamp" in payload
    assert "supabase" in payload
    assert payload["supabase"]["configured"] is False
    assert payload["supabase"]["status"] == "not_configured"
    assert "supabase_service_role_key" not in str(payload)
    assert "supabase_anon_key" not in str(payload)


def test_supabase_client_returns_none_when_unconfigured():
    empty_settings = Settings(
        _env_file=None,
        supabase_url="",
        supabase_anon_key="",
        supabase_service_role_key="",
    )
    assert empty_settings.is_supabase_configured is False
    assert get_supabase_status(empty_settings)["status"] == "not_configured"
    assert get_supabase_client(empty_settings) is None


def test_unknown_route_returns_404():
    app = create_app()
    client = TestClient(app)

    response = client.get("/api/does-not-exist")
    assert response.status_code == 404
