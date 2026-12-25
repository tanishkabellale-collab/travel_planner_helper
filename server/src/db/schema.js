export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS languages (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  native_name TEXT NOT NULL,
  speech_lang TEXT NOT NULL,
  direction TEXT NOT NULL DEFAULT 'ltr' CHECK (direction IN ('ltr', 'rtl')),
  region_note TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS phrase_categories (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'message-square',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS phrases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  language_code TEXT NOT NULL REFERENCES languages(code) ON DELETE CASCADE,
  category_slug TEXT NOT NULL REFERENCES phrase_categories(slug) ON DELETE RESTRICT,
  english_text TEXT NOT NULL,
  translated_text TEXT NOT NULL,
  pronunciation TEXT NOT NULL DEFAULT '',
  usage_note TEXT NOT NULL DEFAULT '',
  formality TEXT NOT NULL DEFAULT 'neutral' CHECK (formality IN ('casual', 'neutral', 'polite')),
  is_emergency INTEGER NOT NULL DEFAULT 0 CHECK (is_emergency IN (0, 1)),
  is_bookmarked INTEGER NOT NULL DEFAULT 0 CHECK (is_bookmarked IN (0, 1)),
  is_custom INTEGER NOT NULL DEFAULT 0 CHECK (is_custom IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_phrases_language ON phrases(language_code);
CREATE INDEX IF NOT EXISTS idx_phrases_category ON phrases(category_slug);
CREATE INDEX IF NOT EXISTS idx_phrases_bookmarked ON phrases(is_bookmarked);
CREATE INDEX IF NOT EXISTS idx_phrases_emergency ON phrases(is_emergency);
CREATE UNIQUE INDEX IF NOT EXISTS idx_phrases_unique_seed
  ON phrases(language_code, category_slug, english_text)
  WHERE is_custom = 0;
`;
