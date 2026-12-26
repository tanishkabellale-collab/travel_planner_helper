from fastapi import APIRouter, Depends, Query, status

from app.core.auth import AuthenticatedUser, get_current_user
from app.schemas.phrasebook import (
    CollectionCreate,
    CollectionOut,
    CollectionPhraseAdd,
    CollectionsResponse,
    EmergencyType,
    FavoriteCreate,
    FavoriteOut,
    FavoritesResponse,
    LanguagesResponse,
    OfflinePackRecordCreate,
    OfflinePackRecordOut,
    OfflinePackRecordsResponse,
    PaginatedPhrasesResponse,
    PhraseCategory,
    PhraseOut,
    PhrasePackResponse,
    RecentPhraseCreate,
    RecentPhraseOut,
    RecentPhrasesResponse,
    SeverityLevel,
)
from app.services.phrasebook_service import PhrasebookService, get_phrasebook_service

router = APIRouter(tags=["phrasebook"])


@router.get("/languages", response_model=LanguagesResponse)
def list_languages(
    destination: str | None = Query(default=None, max_length=80),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.list_languages(destination=destination)


@router.get("/phrases/search", response_model=PaginatedPhrasesResponse)
def search_phrases(
    q: str = Query(..., min_length=1, max_length=120),
    language: str | None = Query(default=None, min_length=2, max_length=10),
    category: PhraseCategory | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.search_phrases(
        query=q,
        language_code=language,
        category=category,
        page=page,
        page_size=page_size,
    )


@router.get("/phrases", response_model=PaginatedPhrasesResponse)
def list_phrases(
    language: str | None = Query(default=None, min_length=2, max_length=10),
    category: PhraseCategory | None = Query(default=None),
    context: str | None = Query(default=None, max_length=40),
    emergency_type: EmergencyType | None = Query(default=None),
    allergy_only: bool = Query(default=False),
    severity: SeverityLevel | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.list_phrases(
        language_code=language,
        category=category,
        context=context,
        emergency_type=emergency_type,
        allergy_only=allergy_only,
        severity=severity,
        page=page,
        page_size=page_size,
    )


@router.get("/phrases/{phrase_id}", response_model=PhraseOut)
def get_phrase(
    phrase_id: str,
    language: str | None = Query(default=None, min_length=2, max_length=10),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.get_phrase(phrase_id=phrase_id, language_code=language)


@router.get("/phrase-packs/{language_code}", response_model=PhrasePackResponse)
def get_phrase_pack(
    language_code: str,
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.get_phrase_pack(language_code=language_code)


@router.get("/users/favorites", response_model=FavoritesResponse)
def list_favorites(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.list_favorites(current_user.id)


@router.post("/users/favorites", response_model=FavoriteOut, status_code=status.HTTP_201_CREATED)
def add_favorite(
    payload: FavoriteCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.add_favorite(current_user.id, payload.phrase_id, payload.language_code)


@router.delete("/users/favorites/{phrase_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_favorite(
    phrase_id: str,
    language: str | None = Query(default=None, min_length=2, max_length=10),
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    service.remove_favorite(current_user.id, phrase_id, language_code=language)


@router.get("/users/collections", response_model=CollectionsResponse)
def list_collections(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.list_collections(current_user.id)


@router.post("/users/collections", response_model=CollectionOut, status_code=status.HTTP_201_CREATED)
def create_collection(
    payload: CollectionCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.create_collection(
        current_user.id,
        payload.name,
        payload.description,
        payload.color_accent,
    )


@router.post("/users/collections/{collection_id}/phrases", status_code=status.HTTP_201_CREATED)
def add_phrase_to_collection(
    collection_id: str,
    payload: CollectionPhraseAdd,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.add_phrase_to_collection(
        current_user.id,
        collection_id,
        payload.phrase_id,
        payload.language_code,
    )


@router.delete(
    "/users/collections/{collection_id}/phrases/{phrase_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_phrase_from_collection(
    collection_id: str,
    phrase_id: str,
    language: str | None = Query(default=None, min_length=2, max_length=10),
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    service.remove_phrase_from_collection(
        current_user.id,
        collection_id,
        phrase_id,
        language_code=language,
    )


@router.delete("/users/collections/{collection_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_collection(
    collection_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    service.delete_collection(current_user.id, collection_id)


@router.get("/users/recent", response_model=RecentPhrasesResponse)
def list_recent(
    limit: int = Query(default=20, ge=1, le=50),
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.list_recent(current_user.id, limit=limit)


@router.post("/users/recent", response_model=RecentPhraseOut, status_code=status.HTTP_201_CREATED)
def record_recent(
    payload: RecentPhraseCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.record_recent(
        current_user.id,
        payload.phrase_id,
        payload.language_code,
        context=payload.context,
    )


@router.get("/users/offline-packs", response_model=OfflinePackRecordsResponse)
def list_offline_packs(
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.list_offline_packs(current_user.id)


@router.post(
    "/users/offline-packs",
    response_model=OfflinePackRecordOut,
    status_code=status.HTTP_201_CREATED,
)
def upsert_offline_pack(
    payload: OfflinePackRecordCreate,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    return service.upsert_offline_pack(
        current_user.id,
        payload.language_code,
        payload.pack_version,
        payload.phrase_count,
        payload.checksum,
    )


@router.delete("/users/offline-packs/{language_code}", status_code=status.HTTP_204_NO_CONTENT)
def remove_offline_pack(
    language_code: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    service: PhrasebookService = Depends(get_phrasebook_service),
):
    service.remove_offline_pack(current_user.id, language_code)
