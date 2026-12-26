from fastapi import Depends, HTTPException, status

from app.core.config import Settings, get_settings
from app.core.supabase_client import get_supabase_client
from app.services.phrasebook_repository import (
    PhrasebookRepository,
    SupabasePhrasebookRepository,
)


class PhrasebookService:
    """Business logic layer for Feature 9 – Smart Travel Phrasebook."""

    def __init__(self, repo: PhrasebookRepository):
        self.repo = repo

    def list_languages(self, destination: str | None = None) -> dict:
        languages = self.repo.list_languages(destination=destination)
        return {"languages": languages, "total": len(languages)}

    def list_phrases(
        self,
        *,
        language_code: str | None = None,
        category: str | None = None,
        context: str | None = None,
        emergency_type: str | None = None,
        allergy_only: bool = False,
        severity: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> dict:
        phrases, total = self.repo.list_phrases(
            language_code=language_code,
            category=category,
            context=context,
            emergency_type=emergency_type,
            allergy_only=allergy_only,
            severity=severity,
            page=page,
            page_size=page_size,
        )
        return {
            "phrases": phrases,
            "total": total,
            "page": page,
            "page_size": page_size,
        }

    def search_phrases(
        self,
        *,
        query: str,
        language_code: str | None = None,
        category: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> dict:
        cleaned = query.strip()
        if not cleaned:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Search query 'q' cannot be empty.",
            )
        phrases, total = self.repo.search_phrases(
            query=cleaned,
            language_code=language_code,
            category=category,
            page=page,
            page_size=page_size,
        )
        return {
            "phrases": phrases,
            "total": total,
            "page": page,
            "page_size": page_size,
        }

    def get_phrase(self, phrase_id: str, language_code: str | None = None) -> dict:
        phrase = self.repo.get_phrase(phrase_id=phrase_id, language_code=language_code)
        if phrase is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Phrase '{phrase_id}' not found.",
            )
        return phrase

    def get_phrase_pack(self, language_code: str) -> dict:
        pack = self.repo.get_phrase_pack(language_code=language_code.strip().lower())
        if pack is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Language pack '{language_code}' not found.",
            )
        return pack

    def list_favorites(self, user_id: str) -> dict:
        favorites = self.repo.list_favorites(user_id)
        return {"favorites": favorites, "total": len(favorites)}

    def add_favorite(self, user_id: str, phrase_id: str, language_code: str) -> dict:
        return self.repo.add_favorite(user_id, phrase_id, language_code)

    def remove_favorite(self, user_id: str, phrase_id: str, language_code: str | None = None) -> None:
        deleted = self.repo.remove_favorite(user_id, phrase_id, language_code=language_code)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Favorite entry not found for this user.",
            )

    def list_collections(self, user_id: str) -> dict:
        collections = self.repo.list_collections(user_id)
        return {"collections": collections, "total": len(collections)}

    def create_collection(self, user_id: str, name: str, description: str, color_accent: str) -> dict:
        return self.repo.create_collection(user_id, name.strip(), description.strip(), color_accent)

    def add_phrase_to_collection(
        self, user_id: str, collection_id: str, phrase_id: str, language_code: str
    ) -> dict:
        added = self.repo.add_phrase_to_collection(user_id, collection_id, phrase_id, language_code)
        if added is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Collection not found or not owned by user.",
            )
        return added

    def remove_phrase_from_collection(
        self, user_id: str, collection_id: str, phrase_id: str, language_code: str | None = None
    ) -> None:
        removed = self.repo.remove_phrase_from_collection(
            user_id, collection_id, phrase_id, language_code=language_code
        )
        if not removed:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Phrase not found in this collection.",
            )

    def delete_collection(self, user_id: str, collection_id: str) -> None:
        deleted = self.repo.delete_collection(user_id, collection_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Collection not found or not owned by user.",
            )

    def list_recent(self, user_id: str, limit: int = 20) -> dict:
        recent = self.repo.list_recent(user_id, limit=limit)
        return {"recent": recent, "total": len(recent)}

    def record_recent(
        self, user_id: str, phrase_id: str, language_code: str, context: str | None = None
    ) -> dict:
        return self.repo.record_recent(user_id, phrase_id, language_code, context=context)

    def list_offline_packs(self, user_id: str) -> dict:
        packs = self.repo.list_offline_packs(user_id)
        return {"packs": packs, "total": len(packs)}

    def upsert_offline_pack(
        self,
        user_id: str,
        language_code: str,
        pack_version: str,
        phrase_count: int,
        checksum: str = "",
    ) -> dict:
        return self.repo.upsert_offline_pack(
            user_id,
            language_code.strip().lower(),
            pack_version,
            phrase_count,
            checksum,
        )

    def remove_offline_pack(self, user_id: str, language_code: str) -> None:
        deleted = self.repo.remove_offline_pack(user_id, language_code.strip().lower())
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Offline pack record not found for this user.",
            )


def get_phrasebook_service(settings: Settings = Depends(get_settings)) -> PhrasebookService:
    if not settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.",
        )
    client = get_supabase_client(settings)
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase client is unavailable. Ensure the 'supabase' package is installed.",
        )
    return PhrasebookService(SupabasePhrasebookRepository(client))
