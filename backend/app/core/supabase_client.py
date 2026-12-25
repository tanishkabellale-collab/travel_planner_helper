"""Safely configurable Supabase client boundary.

Returns None when credentials are not configured instead of raising or using
hardcoded placeholder credentials. Never exposes secret key values in status output.
"""

from typing import Any

from app.core.config import Settings, get_settings

_client: Any = None


def get_supabase_status(settings: Settings | None = None) -> dict[str, Any]:
    cfg = settings or get_settings()
    return {
        "configured": cfg.is_supabase_configured,
        "status": "configured" if cfg.is_supabase_configured else "not_configured",
        "database_url_configured": cfg.is_database_configured,
    }


def get_supabase_client(settings: Settings | None = None) -> Any | None:
    """Return a Supabase client instance if configured and SDK is installed."""
    global _client
    cfg = settings or get_settings()

    if not cfg.is_supabase_configured:
        return None

    if _client is not None:
        return _client

    try:
        from supabase import create_client  # type: ignore[import-not-found]
    except ImportError:
        return None

    key = cfg.supabase_service_role_key.strip() or cfg.supabase_anon_key.strip()
    _client = create_client(cfg.supabase_url.strip(), key)
    return _client
