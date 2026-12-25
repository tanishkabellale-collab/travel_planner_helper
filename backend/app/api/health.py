from datetime import datetime, timezone
from fastapi import APIRouter

from app.core.config import get_settings
from app.core.supabase_client import get_supabase_status

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health_check() -> dict:
    settings = get_settings()
    supabase_status = get_supabase_status(settings)
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.app_env,
        "supabase": supabase_status,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
