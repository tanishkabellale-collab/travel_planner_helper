from datetime import datetime, timezone
from uuid import uuid4

from fastapi.testclient import TestClient

from app.core.auth import AuthenticatedUser, get_current_user
from app.main import create_app
from app.services.phrasebook_service import PhrasebookService, get_phrasebook_service


class InMemoryPhrasebookRepository:
    """In-memory repository for deterministic FastAPI unit & isolation tests."""

    def __init__(self):
        now = datetime.now(timezone.utc)
        self.languages = [
            {
                "code": "ja",
                "name": "Japanese",
                "native_name": "日本語",
                "speech_lang": "ja-JP",
                "direction": "ltr",
                "region_note": "Polite form is safest.",
                "popular_destinations": ["Japan", "Tokyo", "Kyoto"],
                "sort_order": 1,
            },
            {
                "code": "es",
                "name": "Spanish",
                "native_name": "Español",
                "speech_lang": "es-ES",
                "direction": "ltr",
                "region_note": "Widely understood.",
                "popular_destinations": ["Spain", "Madrid", "Mexico"],
                "sort_order": 2,
            },
        ]
        self.phrases = [
            {
                "id": "p-1",
                "category": "food",
                "english_text": "I have a severe food allergy",
                "context_tags": ["restaurant", "hospital"],
                "severity": "critical",
                "emergency_type": "medical",
                "is_allergy_related": True,
                "formality": "polite",
                "notes": "Show allergen card.",
            },
            {
                "id": "p-2",
                "category": "emergency",
                "english_text": "I lost my passport and need to report it",
                "context_tags": ["airport", "hotel"],
                "severity": "critical",
                "emergency_type": "lost_passport",
                "is_allergy_related": False,
                "formality": "polite",
                "notes": "Visit nearest police station.",
            },
            {
                "id": "p-3",
                "category": "transport",
                "english_text": "Please use the meter",
                "context_tags": ["airport", "public_transport"],
                "severity": "important",
                "emergency_type": None,
                "is_allergy_related": False,
                "formality": "polite",
                "notes": "Confirm before ride.",
            },
        ]
        self.translations = [
            {
                "id": "t-1",
                "phrase_id": "p-1",
                "language_code": "ja",
                "translated_text": "重い食物アレルギーがあります",
                "transliteration": "o-moi sho-ku-mo-tsu a-re-ru-gī ga a-ri-ma-su",
                "usage_note": "Unverified starter phrase.",
                "translation_source": "curated_seed",
                "review_status": "unverified",
                "reviewed_by": None,
                "last_reviewed_at": None,
            },
            {
                "id": "t-2",
                "phrase_id": "p-1",
                "language_code": "es",
                "translated_text": "Tengo una alergia alimentaria grave",
                "transliteration": "ten-go u-na a-ler-hya a-li-men-ta-rya gra-ve",
                "usage_note": "Reviewed by medical linguist.",
                "translation_source": "human_translator",
                "review_status": "reviewed",
                "reviewed_by": "Dr. M. Vega",
                "last_reviewed_at": now,
            },
            {
                "id": "t-3",
                "phrase_id": "p-2",
                "language_code": "ja",
                "translated_text": "パスポートをなくしました",
                "transliteration": "pa-su-pō-to o na-ku-shi-ma-shi-ta",
                "usage_note": "",
                "translation_source": "curated_seed",
                "review_status": "unverified",
                "reviewed_by": None,
                "last_reviewed_at": None,
            },
        ]
        self.favorites: list[dict] = []
        self.collections: list[dict] = []
        self.collection_phrases: list[dict] = []
        self.recent: list[dict] = []
        self.offline_packs: list[dict] = []

    def _attach(self, phrases, language_code=None):
        result = []
        for p in phrases:
            trs = [
                t
                for t in self.translations
                if t["phrase_id"] == p["id"] and (not language_code or t["language_code"] == language_code)
            ]
            item = dict(p)
            item["translations"] = trs
            item["translation"] = trs[0] if trs else None
            result.append(item)
        return result

    def list_languages(self, destination=None):
        if not destination:
            return self.languages
        needle = destination.lower()
        return [
            l
            for l in self.languages
            if needle in l["name"].lower() or any(needle in d.lower() for d in l["popular_destinations"])
        ]

    def list_phrases(
        self,
        *,
        language_code=None,
        category=None,
        context=None,
        emergency_type=None,
        allergy_only=False,
        severity=None,
        page=1,
        page_size=20,
    ):
        items = self.phrases
        if category:
            items = [p for p in items if p["category"] == category]
        if context:
            items = [p for p in items if context in p["context_tags"]]
        if emergency_type:
            items = [p for p in items if p["emergency_type"] == emergency_type]
        if allergy_only:
            items = [p for p in items if p["is_allergy_related"]]
        if severity:
            items = [p for p in items if p["severity"] == severity]
        total = len(items)
        start = (page - 1) * page_size
        paged = items[start : start + page_size]
        return self._attach(paged, language_code), total

    def search_phrases(self, *, query, language_code=None, category=None, page=1, page_size=20):
        needle = query.lower()
        matching_tr_ids = {
            t["phrase_id"]
            for t in self.translations
            if (not language_code or t["language_code"] == language_code)
            and (needle in t["translated_text"].lower() or needle in t["transliteration"].lower())
        }
        items = [
            p
            for p in self.phrases
            if needle in p["english_text"].lower() or p["id"] in matching_tr_ids
        ]
        if category:
            items = [p for p in items if p["category"] == category]
        total = len(items)
        start = (page - 1) * page_size
        return self._attach(items[start : start + page_size], language_code), total

    def get_phrase(self, phrase_id, language_code=None):
        for p in self.phrases:
            if p["id"] == phrase_id:
                return self._attach([p], language_code)[0]
        return None

    def get_phrase_pack(self, language_code):
        lang = next((l for l in self.languages if l["code"] == language_code), None)
        if not lang:
            return None
        attached = [p for p in self._attach(self.phrases, language_code) if p["translation"] is not None]
        return {
            "language": lang,
            "pack_version": "2026.12.25",
            "phrase_count": len(attached),
            "generated_at": datetime.now(timezone.utc),
            "phrases": attached,
        }

    def list_favorites(self, user_id):
        return [f for f in self.favorites if f["user_id"] == user_id]

    def add_favorite(self, user_id, phrase_id, language_code):
        for f in self.favorites:
            if f["user_id"] == user_id and f["phrase_id"] == phrase_id and f["language_code"] == language_code:
                return f
        row = {
            "id": str(uuid4()),
            "user_id": user_id,
            "phrase_id": phrase_id,
            "language_code": language_code,
            "created_at": datetime.now(timezone.utc),
        }
        self.favorites.append(row)
        return row

    def remove_favorite(self, user_id, phrase_id, language_code=None):
        before = len(self.favorites)
        self.favorites = [
            f
            for f in self.favorites
            if not (
                f["user_id"] == user_id
                and f["phrase_id"] == phrase_id
                and (language_code is None or f["language_code"] == language_code)
            )
        ]
        return len(self.favorites) < before

    def list_collections(self, user_id):
        cols = [dict(c) for c in self.collections if c["user_id"] == user_id]
        for c in cols:
            pids = [cp["phrase_id"] for cp in self.collection_phrases if cp["collection_id"] == c["id"]]
            c["phrase_ids"] = pids
            c["phrase_count"] = len(pids)
        return cols

    def create_collection(self, user_id, name, description, color_accent):
        now = datetime.now(timezone.utc)
        row = {
            "id": str(uuid4()),
            "user_id": user_id,
            "name": name,
            "description": description,
            "color_accent": color_accent,
            "phrase_ids": [],
            "phrase_count": 0,
            "created_at": now,
            "updated_at": now,
        }
        self.collections.append(row)
        return row

    def add_phrase_to_collection(self, user_id, collection_id, phrase_id, language_code):
        owned = any(c["id"] == collection_id and c["user_id"] == user_id for c in self.collections)
        if not owned:
            return None
        row = {
            "id": str(uuid4()),
            "collection_id": collection_id,
            "phrase_id": phrase_id,
            "language_code": language_code,
        }
        self.collection_phrases.append(row)
        return row

    def remove_phrase_from_collection(self, user_id, collection_id, phrase_id, language_code=None):
        owned = any(c["id"] == collection_id and c["user_id"] == user_id for c in self.collections)
        if not owned:
            return False
        before = len(self.collection_phrases)
        self.collection_phrases = [
            cp
            for cp in self.collection_phrases
            if not (
                cp["collection_id"] == collection_id
                and cp["phrase_id"] == phrase_id
                and (language_code is None or cp["language_code"] == language_code)
            )
        ]
        return len(self.collection_phrases) < before

    def delete_collection(self, user_id, collection_id):
        before = len(self.collections)
        self.collections = [
            c for c in self.collections if not (c["id"] == collection_id and c["user_id"] == user_id)
        ]
        if len(self.collections) < before:
            self.collection_phrases = [
                cp for cp in self.collection_phrases if cp["collection_id"] != collection_id
            ]
            return True
        return False

    def list_recent(self, user_id, limit=20):
        return [r for r in self.recent if r["user_id"] == user_id][:limit]

    def record_recent(self, user_id, phrase_id, language_code, context=None):
        for r in self.recent:
            if r["user_id"] == user_id and r["phrase_id"] == phrase_id and r["language_code"] == language_code:
                r["use_count"] += 1
                r["used_at"] = datetime.now(timezone.utc)
                r["context"] = context
                return r
        row = {
            "id": str(uuid4()),
            "user_id": user_id,
            "phrase_id": phrase_id,
            "language_code": language_code,
            "context": context,
            "use_count": 1,
            "used_at": datetime.now(timezone.utc),
        }
        self.recent.append(row)
        return row

    def list_offline_packs(self, user_id):
        return [p for p in self.offline_packs if p["user_id"] == user_id]

    def upsert_offline_pack(self, user_id, language_code, pack_version, phrase_count, checksum=""):
        for p in self.offline_packs:
            if p["user_id"] == user_id and p["language_code"] == language_code:
                p["pack_version"] = pack_version
                p["phrase_count"] = phrase_count
                p["checksum"] = checksum
                p["downloaded_at"] = datetime.now(timezone.utc)
                return p
        row = {
            "id": str(uuid4()),
            "user_id": user_id,
            "language_code": language_code,
            "pack_version": pack_version,
            "phrase_count": phrase_count,
            "checksum": checksum,
            "downloaded_at": datetime.now(timezone.utc),
        }
        self.offline_packs.append(row)
        return row

    def remove_offline_pack(self, user_id, language_code):
        before = len(self.offline_packs)
        self.offline_packs = [
            p
            for p in self.offline_packs
            if not (p["user_id"] == user_id and p["language_code"] == language_code)
        ]
        return len(self.offline_packs) < before


def _build_client(user_id="user-a"):
    repo = InMemoryPhrasebookRepository()
    app = create_app()
    app.dependency_overrides[get_phrasebook_service] = lambda: PhrasebookService(repo)
    if user_id is not None:
        app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
            id=user_id, email=f"{user_id}@example.com"
        )
    return TestClient(app), repo, app


def test_languages_and_destination_filtering():
    client, _, _ = _build_client()
    all_res = client.get("/api/v1/languages")
    assert all_res.status_code == 200
    assert all_res.json()["total"] == 2

    tokyo_res = client.get("/api/v1/languages?destination=Tokyo")
    assert tokyo_res.status_code == 200
    assert tokyo_res.json()["total"] == 1
    assert tokyo_res.json()["languages"][0]["code"] == "ja"


def test_phrase_filtering_search_and_translation_quality_metadata():
    client, _, _ = _build_client()

    allergy_res = client.get("/api/v1/phrases?language=es&allergy_only=true")
    assert allergy_res.status_code == 200
    phrases = allergy_res.json()["phrases"]
    assert len(phrases) == 1
    assert phrases[0]["translation"]["review_status"] == "reviewed"
    assert phrases[0]["translation"]["reviewed_by"] == "Dr. M. Vega"

    search_res = client.get("/api/v1/phrases/search?q=passport&language=ja")
    assert search_res.status_code == 200
    assert search_res.json()["total"] == 1
    assert search_res.json()["phrases"][0]["emergency_type"] == "lost_passport"
    assert search_res.json()["phrases"][0]["translation"]["review_status"] == "unverified"


def test_phrase_detail_and_404():
    client, _, _ = _build_client()
    ok = client.get("/api/v1/phrases/p-1?language=ja")
    assert ok.status_code == 200
    assert ok.json()["translation"]["language_code"] == "ja"

    missing = client.get("/api/v1/phrases/nonexistent")
    assert missing.status_code == 404


def test_offline_phrase_pack_download_and_404():
    client, _, _ = _build_client()
    pack = client.get("/api/v1/phrase-packs/ja")
    assert pack.status_code == 200
    body = pack.json()
    assert body["language"]["code"] == "ja"
    assert body["phrase_count"] == 2
    assert len(body["phrases"]) == 2

    missing = client.get("/api/v1/phrase-packs/zz")
    assert missing.status_code == 404


def test_unauthenticated_requests_are_rejected_with_401():
    client, _, _ = _build_client(user_id=None)
    assert client.get("/api/v1/users/favorites").status_code == 401
    assert client.post("/api/v1/users/favorites", json={"phrase_id": "p-1", "language_code": "ja"}).status_code == 401
    assert client.get("/api/v1/users/collections").status_code == 401
    assert client.get("/api/v1/users/recent").status_code == 401


def test_favorites_collections_recent_and_user_isolation():
    client, _, app = _build_client(user_id="user-a")

    # User A adds favorite
    fav = client.post("/api/v1/users/favorites", json={"phrase_id": "p-1", "language_code": "ja"})
    assert fav.status_code == 201
    assert len(client.get("/api/v1/users/favorites").json()["favorites"]) == 1

    # User A creates collection & adds phrase
    col = client.post("/api/v1/users/collections", json={"name": "Tokyo Trip", "description": "Must-haves"})
    assert col.status_code == 201
    col_id = col.json()["id"]
    added = client.post(
        f"/api/v1/users/collections/{col_id}/phrases",
        json={"phrase_id": "p-1", "language_code": "ja"},
    )
    assert added.status_code == 201

    # User A records recent phrase
    rec = client.post(
        "/api/v1/users/recent",
        json={"phrase_id": "p-2", "language_code": "ja", "context": "airport"},
    )
    assert rec.status_code == 201
    assert client.get("/api/v1/users/recent").json()["total"] == 1

    # Switch to User B -> must see 0 of User A's data and cannot mutate User A's collection
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(id="user-b", email="b@example.com")
    assert client.get("/api/v1/users/favorites").json()["total"] == 0
    assert client.get("/api/v1/users/collections").json()["total"] == 0
    assert client.get("/api/v1/users/recent").json()["total"] == 0
    assert client.delete("/api/v1/users/favorites/p-1").status_code == 404
    assert (
        client.post(
            f"/api/v1/users/collections/{col_id}/phrases",
            json={"phrase_id": "p-1", "language_code": "ja"},
        ).status_code
        == 404
    )

    # Switch back to User A and delete favorite + collection phrase + collection
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(id="user-a", email="a@example.com")
    assert client.delete("/api/v1/users/favorites/p-1?language=ja").status_code == 204
    assert client.delete(f"/api/v1/users/collections/{col_id}/phrases/p-1?language=ja").status_code == 204
    assert client.delete(f"/api/v1/users/collections/{col_id}").status_code == 204
    assert client.get("/api/v1/users/collections").json()["total"] == 0


def test_pagination_and_transliteration_search():
    client, _, _ = _build_client()
    p1 = client.get("/api/v1/phrases?page=1&page_size=2").json()
    p2 = client.get("/api/v1/phrases?page=2&page_size=2").json()
    assert p1["total"] == 3
    assert len(p1["phrases"]) == 2
    assert len(p2["phrases"]) == 1

    # Search by transliteration substring
    tr_search = client.get("/api/v1/phrases/search?q=alergia&language=es").json()
    assert tr_search["total"] == 1
    assert tr_search["phrases"][0]["id"] == "p-1"


def test_offline_pack_sync_and_user_isolation():
    client, _, app = _build_client(user_id="user-a")

    up = client.post(
        "/api/v1/users/offline-packs",
        json={"language_code": "ja", "pack_version": "2026.12.25", "phrase_count": 27},
    )
    assert up.status_code == 201
    assert up.json()["language_code"] == "ja"
    assert client.get("/api/v1/users/offline-packs").json()["total"] == 1

    # User B cannot see or delete User A's offline pack records
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(id="user-b")
    assert client.get("/api/v1/users/offline-packs").json()["total"] == 0
    assert client.delete("/api/v1/users/offline-packs/ja").status_code == 404

    # User A deletes own offline pack record
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(id="user-a")
    assert client.delete("/api/v1/users/offline-packs/ja").status_code == 204
    assert client.get("/api/v1/users/offline-packs").json()["total"] == 0


def test_invalid_inputs_and_unconfigured_supabase_503():
    client, _, _ = _build_client()
    assert client.get("/api/v1/phrases/search?q=").status_code == 422
    assert client.get("/api/v1/phrases?page=0").status_code == 422
    assert client.post("/api/v1/users/collections", json={"name": "A"}).status_code == 422

    # Without dependency overrides, unconfigured Supabase returns 503 cleanly
    raw_client = TestClient(create_app())
    res = raw_client.get("/api/v1/languages")
    assert res.status_code == 503
