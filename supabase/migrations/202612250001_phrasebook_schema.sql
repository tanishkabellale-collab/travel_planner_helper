-- ============================================================================
-- Feature 9: Smart Travel Phrasebook Schema & Row Level Security (PostgreSQL)
-- Target: Supabase PostgreSQL (uses auth.users and auth.uid())
-- Safe to re-run in Supabase SQL Editor (idempotent triggers & policies).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. languages (public read-only reference table)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.languages (
  code TEXT PRIMARY KEY CHECK (char_length(code) BETWEEN 2 AND 10),
  name TEXT NOT NULL UNIQUE,
  native_name TEXT NOT NULL,
  speech_lang TEXT NOT NULL,
  direction TEXT NOT NULL DEFAULT 'ltr' CHECK (direction IN ('ltr', 'rtl')),
  region_note TEXT NOT NULL DEFAULT '',
  popular_destinations TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_languages_updated_at ON public.languages;
CREATE TRIGGER trg_languages_updated_at
  BEFORE UPDATE ON public.languages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. phrases (canonical English phrases — public read-only)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.phrases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (
    category IN (
      'greetings',
      'food',
      'transport',
      'accommodation',
      'shopping',
      'directions',
      'medical',
      'emergency',
      'general'
    )
  ),
  english_text TEXT NOT NULL CHECK (char_length(trim(english_text)) >= 2),
  context_tags TEXT[] NOT NULL DEFAULT '{}',
  severity TEXT NOT NULL DEFAULT 'normal' CHECK (severity IN ('normal', 'important', 'critical')),
  emergency_type TEXT CHECK (
    emergency_type IS NULL OR emergency_type IN (
      'medical',
      'accident',
      'lost_passport',
      'police',
      'lost_belongings',
      'emergency_accommodation'
    )
  ),
  is_allergy_related BOOLEAN NOT NULL DEFAULT FALSE,
  formality TEXT NOT NULL DEFAULT 'polite' CHECK (formality IN ('casual', 'neutral', 'polite')),
  notes TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (category, english_text)
);

CREATE INDEX IF NOT EXISTS idx_phrases_category ON public.phrases (category);
CREATE INDEX IF NOT EXISTS idx_phrases_emergency_type ON public.phrases (emergency_type) WHERE emergency_type IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_phrases_allergy ON public.phrases (is_allergy_related) WHERE is_allergy_related = TRUE;
CREATE INDEX IF NOT EXISTS idx_phrases_severity ON public.phrases (severity);
CREATE INDEX IF NOT EXISTS idx_phrases_context_tags ON public.phrases USING GIN (context_tags);
CREATE INDEX IF NOT EXISTS idx_phrases_english_fts ON public.phrases USING GIN (to_tsvector('english', english_text));

DROP TRIGGER IF EXISTS trg_phrases_updated_at ON public.phrases;
CREATE TRIGGER trg_phrases_updated_at
  BEFORE UPDATE ON public.phrases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. phrase_translations (language-specific text + honest review metadata)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.phrase_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phrase_id UUID NOT NULL REFERENCES public.phrases (id) ON DELETE CASCADE,
  language_code TEXT NOT NULL REFERENCES public.languages (code) ON DELETE CASCADE,
  translated_text TEXT NOT NULL CHECK (char_length(trim(translated_text)) >= 1),
  transliteration TEXT NOT NULL DEFAULT '',
  usage_note TEXT NOT NULL DEFAULT '',
  translation_source TEXT NOT NULL DEFAULT 'curated_seed' CHECK (
    translation_source IN ('curated_seed', 'human_translator', 'machine_draft', 'community')
  ),
  review_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
    review_status IN ('unverified', 'pending_review', 'reviewed', 'needs_revision')
  ),
  reviewed_by TEXT,
  last_reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (phrase_id, language_code),
  -- Prevent marking a translation as reviewed without a recorded review timestamp.
  CHECK (review_status <> 'reviewed' OR last_reviewed_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_phrase_translations_phrase ON public.phrase_translations (phrase_id);
CREATE INDEX IF NOT EXISTS idx_phrase_translations_lang ON public.phrase_translations (language_code);
CREATE INDEX IF NOT EXISTS idx_phrase_translations_review_status ON public.phrase_translations (review_status);

DROP TRIGGER IF EXISTS trg_phrase_translations_updated_at ON public.phrase_translations;
CREATE TRIGGER trg_phrase_translations_updated_at
  BEFORE UPDATE ON public.phrase_translations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. user_favorites (user-scoped favorites)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  phrase_id UUID NOT NULL REFERENCES public.phrases (id) ON DELETE CASCADE,
  language_code TEXT NOT NULL REFERENCES public.languages (code) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, phrase_id, language_code)
);

CREATE INDEX IF NOT EXISTS idx_user_favorites_user ON public.user_favorites (user_id);
CREATE INDEX IF NOT EXISTS idx_user_favorites_phrase ON public.user_favorites (phrase_id);

DROP TRIGGER IF EXISTS trg_user_favorites_updated_at ON public.user_favorites;
CREATE TRIGGER trg_user_favorites_updated_at
  BEFORE UPDATE ON public.user_favorites
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. user_phrase_collections (user-scoped custom collections)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_phrase_collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  description TEXT NOT NULL DEFAULT '',
  color_accent TEXT NOT NULL DEFAULT 'teal',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

CREATE INDEX IF NOT EXISTS idx_user_collections_user ON public.user_phrase_collections (user_id);

DROP TRIGGER IF EXISTS trg_user_collections_updated_at ON public.user_phrase_collections;
CREATE TRIGGER trg_user_collections_updated_at
  BEFORE UPDATE ON public.user_phrase_collections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. collection_phrases (join table scoped by owning collection)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.collection_phrases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id UUID NOT NULL REFERENCES public.user_phrase_collections (id) ON DELETE CASCADE,
  phrase_id UUID NOT NULL REFERENCES public.phrases (id) ON DELETE CASCADE,
  language_code TEXT NOT NULL REFERENCES public.languages (code) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (collection_id, phrase_id, language_code)
);

CREATE INDEX IF NOT EXISTS idx_collection_phrases_collection ON public.collection_phrases (collection_id);
CREATE INDEX IF NOT EXISTS idx_collection_phrases_phrase ON public.collection_phrases (phrase_id);

DROP TRIGGER IF EXISTS trg_collection_phrases_updated_at ON public.collection_phrases;
CREATE TRIGGER trg_collection_phrases_updated_at
  BEFORE UPDATE ON public.collection_phrases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. offline_phrase_packs (user-scoped downloaded pack tracking metadata)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.offline_phrase_packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  language_code TEXT NOT NULL REFERENCES public.languages (code) ON DELETE CASCADE,
  pack_version TEXT NOT NULL,
  phrase_count INTEGER NOT NULL CHECK (phrase_count >= 0),
  checksum TEXT NOT NULL DEFAULT '',
  downloaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, language_code)
);

CREATE INDEX IF NOT EXISTS idx_offline_packs_user ON public.offline_phrase_packs (user_id);

DROP TRIGGER IF EXISTS trg_offline_packs_updated_at ON public.offline_phrase_packs;
CREATE TRIGGER trg_offline_packs_updated_at
  BEFORE UPDATE ON public.offline_phrase_packs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. user_recent_phrases (user-scoped recently used phrase history)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_recent_phrases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  phrase_id UUID NOT NULL REFERENCES public.phrases (id) ON DELETE CASCADE,
  language_code TEXT NOT NULL REFERENCES public.languages (code) ON DELETE CASCADE,
  context TEXT,
  use_count INTEGER NOT NULL DEFAULT 1 CHECK (use_count >= 1),
  used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, phrase_id, language_code)
);

CREATE INDEX IF NOT EXISTS idx_user_recent_user_used ON public.user_recent_phrases (user_id, used_at DESC);

DROP TRIGGER IF EXISTS trg_user_recent_updated_at ON public.user_recent_phrases;
CREATE TRIGGER trg_user_recent_updated_at
  BEFORE UPDATE ON public.user_recent_phrases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE public.languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phrases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phrase_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_phrase_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_phrases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offline_phrase_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_recent_phrases ENABLE ROW LEVEL SECURITY;

-- Public read-only access for reference/catalog tables (writes require service role / admin).
DROP POLICY IF EXISTS "Public read languages" ON public.languages;
CREATE POLICY "Public read languages"
  ON public.languages FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read phrases" ON public.phrases;
CREATE POLICY "Public read phrases"
  ON public.phrases FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read phrase translations" ON public.phrase_translations;
CREATE POLICY "Public read phrase translations"
  ON public.phrase_translations FOR SELECT
  TO anon, authenticated
  USING (TRUE);

-- Strict per-user isolation on user_favorites
DROP POLICY IF EXISTS "Users select own favorites" ON public.user_favorites;
CREATE POLICY "Users select own favorites"
  ON public.user_favorites FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own favorites" ON public.user_favorites;
CREATE POLICY "Users insert own favorites"
  ON public.user_favorites FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own favorites" ON public.user_favorites;
CREATE POLICY "Users update own favorites"
  ON public.user_favorites FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own favorites" ON public.user_favorites;
CREATE POLICY "Users delete own favorites"
  ON public.user_favorites FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Strict per-user isolation on user_phrase_collections
DROP POLICY IF EXISTS "Users select own collections" ON public.user_phrase_collections;
CREATE POLICY "Users select own collections"
  ON public.user_phrase_collections FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own collections" ON public.user_phrase_collections;
CREATE POLICY "Users insert own collections"
  ON public.user_phrase_collections FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own collections" ON public.user_phrase_collections;
CREATE POLICY "Users update own collections"
  ON public.user_phrase_collections FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own collections" ON public.user_phrase_collections;
CREATE POLICY "Users delete own collections"
  ON public.user_phrase_collections FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Strict per-user isolation on collection_phrases via parent collection ownership
DROP POLICY IF EXISTS "Users select own collection phrases" ON public.collection_phrases;
CREATE POLICY "Users select own collection phrases"
  ON public.collection_phrases FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_phrase_collections c
      WHERE c.id = collection_id AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users insert own collection phrases" ON public.collection_phrases;
CREATE POLICY "Users insert own collection phrases"
  ON public.collection_phrases FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_phrase_collections c
      WHERE c.id = collection_id AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users update own collection phrases" ON public.collection_phrases;
CREATE POLICY "Users update own collection phrases"
  ON public.collection_phrases FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_phrase_collections c
      WHERE c.id = collection_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_phrase_collections c
      WHERE c.id = collection_id AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users delete own collection phrases" ON public.collection_phrases;
CREATE POLICY "Users delete own collection phrases"
  ON public.collection_phrases FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_phrase_collections c
      WHERE c.id = collection_id AND c.user_id = auth.uid()
    )
  );

-- Strict per-user isolation on offline_phrase_packs
DROP POLICY IF EXISTS "Users select own offline packs" ON public.offline_phrase_packs;
CREATE POLICY "Users select own offline packs"
  ON public.offline_phrase_packs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own offline packs" ON public.offline_phrase_packs;
CREATE POLICY "Users insert own offline packs"
  ON public.offline_phrase_packs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own offline packs" ON public.offline_phrase_packs;
CREATE POLICY "Users update own offline packs"
  ON public.offline_phrase_packs FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own offline packs" ON public.offline_phrase_packs;
CREATE POLICY "Users delete own offline packs"
  ON public.offline_phrase_packs FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Strict per-user isolation on user_recent_phrases
DROP POLICY IF EXISTS "Users select own recent phrases" ON public.user_recent_phrases;
CREATE POLICY "Users select own recent phrases"
  ON public.user_recent_phrases FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users insert own recent phrases" ON public.user_recent_phrases;
CREATE POLICY "Users insert own recent phrases"
  ON public.user_recent_phrases FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own recent phrases" ON public.user_recent_phrases;
CREATE POLICY "Users update own recent phrases"
  ON public.user_recent_phrases FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own recent phrases" ON public.user_recent_phrases;
CREATE POLICY "Users delete own recent phrases"
  ON public.user_recent_phrases FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
