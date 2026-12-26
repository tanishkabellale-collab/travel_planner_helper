from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

PhraseCategory = Literal[
    "greetings",
    "food",
    "transport",
    "accommodation",
    "shopping",
    "directions",
    "medical",
    "emergency",
    "general",
]

SeverityLevel = Literal["normal", "important", "critical"]

EmergencyType = Literal[
    "medical",
    "accident",
    "lost_passport",
    "police",
    "lost_belongings",
    "emergency_accommodation",
]

ReviewStatus = Literal["unverified", "pending_review", "reviewed", "needs_revision"]
TranslationSource = Literal["curated_seed", "human_translator", "machine_draft", "community"]


class LanguageOut(BaseModel):
    code: str
    name: str
    native_name: str
    speech_lang: str
    direction: Literal["ltr", "rtl"] = "ltr"
    region_note: str = ""
    popular_destinations: list[str] = Field(default_factory=list)
    sort_order: int = 0


class LanguagesResponse(BaseModel):
    languages: list[LanguageOut]
    total: int


class PhraseTranslationOut(BaseModel):
    id: str
    phrase_id: str
    language_code: str
    translated_text: str
    transliteration: str = ""
    usage_note: str = ""
    translation_source: TranslationSource = "curated_seed"
    review_status: ReviewStatus = "unverified"
    reviewed_by: str | None = None
    last_reviewed_at: datetime | None = None


class PhraseOut(BaseModel):
    id: str
    category: PhraseCategory
    english_text: str
    context_tags: list[str] = Field(default_factory=list)
    severity: SeverityLevel = "normal"
    emergency_type: EmergencyType | None = None
    is_allergy_related: bool = False
    formality: Literal["casual", "neutral", "polite"] = "polite"
    notes: str = ""
    translation: PhraseTranslationOut | None = None
    translations: list[PhraseTranslationOut] = Field(default_factory=list)


class PaginatedPhrasesResponse(BaseModel):
    phrases: list[PhraseOut]
    total: int
    page: int
    page_size: int


class PhrasePackResponse(BaseModel):
    language: LanguageOut
    pack_version: str
    phrase_count: int
    generated_at: datetime
    phrases: list[PhraseOut]


class FavoriteCreate(BaseModel):
    phrase_id: str = Field(..., min_length=1)
    language_code: str = Field(..., min_length=2, max_length=10)


class FavoriteOut(BaseModel):
    id: str
    phrase_id: str
    language_code: str
    created_at: datetime
    phrase: PhraseOut | None = None


class FavoritesResponse(BaseModel):
    favorites: list[FavoriteOut]
    total: int


class CollectionCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    description: str = Field(default="", max_length=300)
    color_accent: str = Field(default="teal", max_length=24)


class CollectionPhraseAdd(BaseModel):
    phrase_id: str = Field(..., min_length=1)
    language_code: str = Field(..., min_length=2, max_length=10)


class CollectionOut(BaseModel):
    id: str
    name: str
    description: str = ""
    color_accent: str = "teal"
    phrase_count: int = 0
    phrase_ids: list[str] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class CollectionsResponse(BaseModel):
    collections: list[CollectionOut]
    total: int


class RecentPhraseCreate(BaseModel):
    phrase_id: str = Field(..., min_length=1)
    language_code: str = Field(..., min_length=2, max_length=10)
    context: str | None = Field(default=None, max_length=40)


class RecentPhraseOut(BaseModel):
    id: str
    phrase_id: str
    language_code: str
    context: str | None = None
    use_count: int = 1
    used_at: datetime
    phrase: PhraseOut | None = None


class RecentPhrasesResponse(BaseModel):
    recent: list[RecentPhraseOut]
    total: int


class OfflinePackRecordCreate(BaseModel):
    language_code: str = Field(..., min_length=2, max_length=10)
    pack_version: str = Field(..., min_length=1, max_length=40)
    phrase_count: int = Field(..., ge=0)
    checksum: str = Field(default="", max_length=128)


class OfflinePackRecordOut(BaseModel):
    id: str
    language_code: str
    pack_version: str
    phrase_count: int
    checksum: str = ""
    downloaded_at: datetime


class OfflinePackRecordsResponse(BaseModel):
    packs: list[OfflinePackRecordOut]
    total: int

