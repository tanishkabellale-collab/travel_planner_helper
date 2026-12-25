from fastapi import APIRouter

from app.api.v1.phrasebook import router as phrasebook_router

v1_router = APIRouter(prefix="/api/v1")
v1_router.include_router(phrasebook_router)
