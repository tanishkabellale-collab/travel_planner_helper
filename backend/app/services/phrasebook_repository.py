from datetime import datetime, timezone
from typing import Any, Protocol


class PhrasebookRepository(Protocol):
    def list_languages(self, destination: str | None = None) -> list[dict[str, Any]]: ...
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
    ) -> tuple[list[dict[str, Any]], int]: ...
    def search_phrases(
        self,
        *,
        query: str,
        language_code: str | None = None,
        category: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[dict[str, Any]], int]: ...
    def get_phrase(self, phrase_id: str, language_code: str | None = None) -> dict[str, Any] | None: ...
    def get_phrase_pack(self, language_code: str) -> dict[str, Any] | None: ...
    def list_favorites(self, user_id: str) -> list[dict[str, Any]]: ...
    def add_favorite(self, user_id: str, phrase_id: str, language_code: str) -> dict[str, Any]: ...
    def remove_favorite(self, user_id: str, phrase_id: str, language_code: str | None = None) -> bool: ...
    def list_collections(self, user_id: str) -> list[dict[str, Any]]: ...
    def create_collection(self, user_id: str, name: str, description: str, color_accent: str) -> dict[str, Any]: ...
    def add_phrase_to_collection(self, user_id: str, collection_id: str, phrase_id: str, language_code: str) -> dict[str, Any] | None: ...
    def remove_phrase_from_collection(self, user_id: str, collection_id: str, phrase_id: str, language_code: str | None = None) -> bool: ...
    def delete_collection(self, user_id: str, collection_id: str) -> bool: ...
    def list_recent(self, user_id: str, limit: int = 20) -> list[dict[str, Any]]: ...
    def record_recent(self, user_id: str, phrase_id: str, language_code: str, context: str | None = None) -> dict[str, Any]: ...
    def list_offline_packs(self, user_id: str) -> list[dict[str, Any]]: ...
    def upsert_offline_pack(self, user_id: str, language_code: str, pack_version: str, phrase_count: int, checksum: str = "") -> dict[str, Any]: ...
    def remove_offline_pack(self, user_id: str, language_code: str) -> bool: ...


class SupabasePhrasebookRepository:
    """Supabase PostgREST implementation of PhrasebookRepository."""

    def __init__(self, client: Any):
        self.client = client

    def _attach_translations(
        self,
        phrases: list[dict[str, Any]],
        language_code: str | None = None,
    ) -> list[dict[str, Any]]:
        if not phrases:
            return []

        phrase_ids = [p["id"] for p in phrases]
        query = (
            self.client.table("phrase_translations")
            .select("*")
            .in_("phrase_id", phrase_ids)
        )
        if language_code:
            query = query.eq("language_code", language_code)

        translations = query.execute().data or []
        by_phrase: dict[str, list[dict[str, Any]]] = {}
        for tr in translations:
            by_phrase.setdefault(tr["phrase_id"], []).append(tr)

        enriched = []
        for phrase in phrases:
            trs = by_phrase.get(phrase["id"], [])
            item = dict(phrase)
            item["translations"] = trs
            item["translation"] = trs[0] if trs else None
            enriched.append(item)
        return enriched

    def list_languages(self, destination: str | None = None) -> list[dict[str, Any]]:
        rows = (
            self.client.table("languages")
            .select("*")
            .eq("is_active", True)
            .order("sort_order")
            .execute()
            .data
            or []
        )
        if destination:
            needle = destination.strip().lower()
            rows = [
                row
                for row in rows
                if needle in row.get("name", "").lower()
                or any(needle in d.lower() for d in row.get("popular_destinations", []))
            ]
        return rows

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
    ) -> tuple[list[dict[str, Any]], int]:
        query = self.client.table("phrases").select("*", count="exact").eq("is_active", True)

        if category:
            query = query.eq("category", category)
        if emergency_type:
            query = query.eq("emergency_type", emergency_type)
        if allergy_only:
            query = query.eq("is_allergy_related", True)
        if severity:
            query = query.eq("severity", severity)
        if context:
            query = query.contains("context_tags", [context])

        start = (page - 1) * page_size
        end = start + page_size - 1
        res = query.order("severity", desc=True).range(start, end).execute()
        phrases = self._attach_translations(res.data or [], language_code=language_code)
        return phrases, res.count or len(phrases)

    def search_phrases(
        self,
        *,
        query: str,
        language_code: str | None = None,
        category: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[dict[str, Any]], int]:
        tr_query = (
            self.client.table("phrase_translations")
            .select("phrase_id")
            .or_(f"translated_text.ilike.%{query}%,transliteration.ilike.%{query}%")
        )
        if language_code:
            tr_query = tr_query.eq("language_code", language_code)
        tr_matches = {row["phrase_id"] for row in (tr_query.execute().data or [])}

        q = self.client.table("phrases").select("*", count="exact").eq("is_active", True)
        if category:
            q = q.eq("category", category)

        if tr_matches:
            ids_csv = ",".join(tr_matches)
            q = q.or_(f"english_text.ilike.%{query}%,id.in.({ids_csv})")
        else:
            q = q.ilike("english_text", f"%{query}%")

        start = (page - 1) * page_size
        end = start + page_size - 1
        res = q.range(start, end).execute()
        phrases = self._attach_translations(res.data or [], language_code=language_code)
        return phrases, res.count or len(phrases)

    def get_phrase(self, phrase_id: str, language_code: str | None = None) -> dict[str, Any] | None:
        res = self.client.table("phrases").select("*").eq("id", phrase_id).limit(1).execute()
        rows = res.data or []
        if not rows:
            return None
        return self._attach_translations(rows, language_code=language_code)[0]

    def get_phrase_pack(self, language_code: str) -> dict[str, Any] | None:
        lang_rows = (
            self.client.table("languages")
            .select("*")
            .eq("code", language_code)
            .eq("is_active", True)
            .limit(1)
            .execute()
            .data
            or []
        )
        if not lang_rows:
            return None

        phrases_rows = (
            self.client.table("phrases")
            .select("*")
            .eq("is_active", True)
            .execute()
            .data
            or []
        )
        phrases = self._attach_translations(phrases_rows, language_code=language_code)
        phrases = [p for p in phrases if p.get("translation") is not None]

        return {
            "language": lang_rows[0],
            "pack_version": "2026.12.25",
            "phrase_count": len(phrases),
            "generated_at": datetime.now(timezone.utc),
            "phrases": phrases,
        }

    def _hydrate_user_rows(self, rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
        if not rows:
            return []
        phrase_ids = list({r["phrase_id"] for r in rows if r.get("phrase_id")})
        if not phrase_ids:
            return rows
        phrases_rows = (
            self.client.table("phrases")
            .select("*")
            .in_("id", phrase_ids)
            .execute()
            .data
            or []
        )
        enriched_phrases = self._attach_translations(phrases_rows)
        by_id = {p["id"]: p for p in enriched_phrases}
        hydrated = []
        for row in rows:
            item = dict(row)
            phrase = by_id.get(row.get("phrase_id"))
            if phrase:
                lang = row.get("language_code")
                matching_trs = [
                    tr for tr in phrase.get("translations", []) if tr.get("language_code") == lang
                ]
                phrase_copy = dict(phrase)
                phrase_copy["translations"] = matching_trs or phrase.get("translations", [])
                phrase_copy["translation"] = matching_trs[0] if matching_trs else phrase.get("translation")
                item["phrase"] = phrase_copy
            else:
                item["phrase"] = None
            hydrated.append(item)
        return hydrated

    def list_favorites(self, user_id: str) -> list[dict[str, Any]]:
        rows = (
            self.client.table("user_favorites")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
            .data
            or []
        )
        return self._hydrate_user_rows(rows)

    def add_favorite(self, user_id: str, phrase_id: str, language_code: str) -> dict[str, Any]:
        res = (
            self.client.table("user_favorites")
            .upsert(
                {
                    "user_id": user_id,
                    "phrase_id": phrase_id,
                    "language_code": language_code,
                },
                on_conflict="user_id,phrase_id,language_code",
            )
            .execute()
        )
        return (res.data or [{}])[0]

    def list_offline_packs(self, user_id: str) -> list[dict[str, Any]]:
        return (
            self.client.table("offline_phrase_packs")
            .select("*")
            .eq("user_id", user_id)
            .order("downloaded_at", desc=True)
            .execute()
            .data
            or []
        )

    def upsert_offline_pack(
        self,
        user_id: str,
        language_code: str,
        pack_version: str,
        phrase_count: int,
        checksum: str = "",
    ) -> dict[str, Any]:
        res = (
            self.client.table("offline_phrase_packs")
            .upsert(
                {
                    "user_id": user_id,
                    "language_code": language_code,
                    "pack_version": pack_version,
                    "phrase_count": phrase_count,
                    "checksum": checksum,
                    "downloaded_at": datetime.now(timezone.utc).isoformat(),
                },
                on_conflict="user_id,language_code",
            )
            .execute()
        )
        return (res.data or [{}])[0]

    def remove_offline_pack(self, user_id: str, language_code: str) -> bool:
        res = (
            self.client.table("offline_phrase_packs")
            .delete()
            .eq("user_id", user_id)
            .eq("language_code", language_code)
            .execute()
        )
        return len(res.data or []) > 0

    def remove_favorite(self, user_id: str, phrase_id: str, language_code: str | None = None) -> bool:
        q = (
            self.client.table("user_favorites")
            .delete()
            .eq("user_id", user_id)
            .eq("phrase_id", phrase_id)
        )
        if language_code:
            q = q.eq("language_code", language_code)
        res = q.execute()
        return len(res.data or []) > 0

    def list_collections(self, user_id: str) -> list[dict[str, Any]]:
        cols = (
            self.client.table("user_phrase_collections")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
            .data
            or []
        )
        if not cols:
            return []

        col_ids = [c["id"] for c in cols]
        items = (
            self.client.table("collection_phrases")
            .select("collection_id,phrase_id")
            .in_("collection_id", col_ids)
            .execute()
            .data
            or []
        )
        by_col: dict[str, list[str]] = {}
        for item in items:
            by_col.setdefault(item["collection_id"], []).append(item["phrase_id"])

        for col in cols:
            pids = by_col.get(col["id"], [])
            col["phrase_ids"] = pids
            col["phrase_count"] = len(pids)
        return cols

    def create_collection(self, user_id: str, name: str, description: str, color_accent: str) -> dict[str, Any]:
        res = (
            self.client.table("user_phrase_collections")
            .insert(
                {
                    "user_id": user_id,
                    "name": name,
                    "description": description,
                    "color_accent": color_accent,
                }
            )
            .execute()
        )
        row = (res.data or [{}])[0]
        row["phrase_ids"] = []
        row["phrase_count"] = 0
        return row

    def add_phrase_to_collection(
        self, user_id: str, collection_id: str, phrase_id: str, language_code: str
    ) -> dict[str, Any] | None:
        owned = (
            self.client.table("user_phrase_collections")
            .select("id")
            .eq("id", collection_id)
            .eq("user_id", user_id)
            .limit(1)
            .execute()
            .data
            or []
        )
        if not owned:
            return None

        res = (
            self.client.table("collection_phrases")
            .upsert(
                {
                    "collection_id": collection_id,
                    "phrase_id": phrase_id,
                    "language_code": language_code,
                },
                on_conflict="collection_id,phrase_id,language_code",
            )
            .execute()
        )
        return (res.data or [{}])[0]

    def list_offline_packs(self, user_id: str) -> list[dict[str, Any]]:
        return (
            self.client.table("offline_phrase_packs")
            .select("*")
            .eq("user_id", user_id)
            .order("downloaded_at", desc=True)
            .execute()
            .data
            or []
        )

    def upsert_offline_pack(
        self,
        user_id: str,
        language_code: str,
        pack_version: str,
        phrase_count: int,
        checksum: str = "",
    ) -> dict[str, Any]:
        res = (
            self.client.table("offline_phrase_packs")
            .upsert(
                {
                    "user_id": user_id,
                    "language_code": language_code,
                    "pack_version": pack_version,
                    "phrase_count": phrase_count,
                    "checksum": checksum,
                    "downloaded_at": datetime.now(timezone.utc).isoformat(),
                },
                on_conflict="user_id,language_code",
            )
            .execute()
        )
        return (res.data or [{}])[0]

    def remove_offline_pack(self, user_id: str, language_code: str) -> bool:
        res = (
            self.client.table("offline_phrase_packs")
            .delete()
            .eq("user_id", user_id)
            .eq("language_code", language_code)
            .execute()
        )
        return len(res.data or []) > 0

    def remove_phrase_from_collection(
        self, user_id: str, collection_id: str, phrase_id: str, language_code: str | None = None
    ) -> bool:
        owned = (
            self.client.table("user_phrase_collections")
            .select("id")
            .eq("id", collection_id)
            .eq("user_id", user_id)
            .limit(1)
            .execute()
            .data
            or []
        )
        if not owned:
            return False

        q = (
            self.client.table("collection_phrases")
            .delete()
            .eq("collection_id", collection_id)
            .eq("phrase_id", phrase_id)
        )
        if language_code:
            q = q.eq("language_code", language_code)
        res = q.execute()
        return len(res.data or []) > 0

    def delete_collection(self, user_id: str, collection_id: str) -> bool:
        res = (
            self.client.table("user_phrase_collections")
            .delete()
            .eq("id", collection_id)
            .eq("user_id", user_id)
            .execute()
        )
        return len(res.data or []) > 0

    def list_recent(self, user_id: str, limit: int = 20) -> list[dict[str, Any]]:
        rows = (
            self.client.table("user_recent_phrases")
            .select("*")
            .eq("user_id", user_id)
            .order("used_at", desc=True)
            .limit(limit)
            .execute()
            .data
            or []
        )
        return self._hydrate_user_rows(rows)

    def record_recent(
        self, user_id: str, phrase_id: str, language_code: str, context: str | None = None
    ) -> dict[str, Any]:
        existing = (
            self.client.table("user_recent_phrases")
            .select("id,use_count")
            .eq("user_id", user_id)
            .eq("phrase_id", phrase_id)
            .eq("language_code", language_code)
            .limit(1)
            .execute()
            .data
            or []
        )
        now_iso = datetime.now(timezone.utc).isoformat()
        if existing:
            row = existing[0]
            res = (
                self.client.table("user_recent_phrases")
                .update(
                    {
                        "use_count": (row.get("use_count") or 1) + 1,
                        "used_at": now_iso,
                        "context": context,
                    }
                )
                .eq("id", row["id"])
                .execute()
            )
            return (res.data or [{}])[0]

    def list_offline_packs(self, user_id: str) -> list[dict[str, Any]]:
        return (
            self.client.table("offline_phrase_packs")
            .select("*")
            .eq("user_id", user_id)
            .order("downloaded_at", desc=True)
            .execute()
            .data
            or []
        )

    def upsert_offline_pack(
        self,
        user_id: str,
        language_code: str,
        pack_version: str,
        phrase_count: int,
        checksum: str = "",
    ) -> dict[str, Any]:
        res = (
            self.client.table("offline_phrase_packs")
            .upsert(
                {
                    "user_id": user_id,
                    "language_code": language_code,
                    "pack_version": pack_version,
                    "phrase_count": phrase_count,
                    "checksum": checksum,
                    "downloaded_at": datetime.now(timezone.utc).isoformat(),
                },
                on_conflict="user_id,language_code",
            )
            .execute()
        )
        return (res.data or [{}])[0]

    def remove_offline_pack(self, user_id: str, language_code: str) -> bool:
        res = (
            self.client.table("offline_phrase_packs")
            .delete()
            .eq("user_id", user_id)
            .eq("language_code", language_code)
            .execute()
        )
        return len(res.data or []) > 0

        res = (
            self.client.table("user_recent_phrases")
            .insert(
                {
                    "user_id": user_id,
                    "phrase_id": phrase_id,
                    "language_code": language_code,
                    "context": context,
                    "use_count": 1,
                    "used_at": now_iso,
                }
            )
            .execute()
        )
        return (res.data or [{}])[0]

    def list_offline_packs(self, user_id: str) -> list[dict[str, Any]]:
        return (
            self.client.table("offline_phrase_packs")
            .select("*")
            .eq("user_id", user_id)
            .order("downloaded_at", desc=True)
            .execute()
            .data
            or []
        )

    def upsert_offline_pack(
        self,
        user_id: str,
        language_code: str,
        pack_version: str,
        phrase_count: int,
        checksum: str = "",
    ) -> dict[str, Any]:
        res = (
            self.client.table("offline_phrase_packs")
            .upsert(
                {
                    "user_id": user_id,
                    "language_code": language_code,
                    "pack_version": pack_version,
                    "phrase_count": phrase_count,
                    "checksum": checksum,
                    "downloaded_at": datetime.now(timezone.utc).isoformat(),
                },
                on_conflict="user_id,language_code",
            )
            .execute()
        )
        return (res.data or [{}])[0]

    def remove_offline_pack(self, user_id: str, language_code: str) -> bool:
        res = (
            self.client.table("offline_phrase_packs")
            .delete()
            .eq("user_id", user_id)
            .eq("language_code", language_code)
            .execute()
        )
        return len(res.data or []) > 0
