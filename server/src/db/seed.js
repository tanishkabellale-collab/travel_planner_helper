import { pathToFileURL } from 'node:url';
import { getDatabase, closeDatabase } from './connection.js';
import { SEED_CATEGORIES, SEED_LANGUAGES, SEED_PHRASES } from './seedData.js';

export function seedPhrasebook(db) {
  const upsertLanguage = db.prepare(`
    INSERT INTO languages (code, name, native_name, speech_lang, direction, region_note, sort_order)
    VALUES (@code, @name, @native_name, @speech_lang, @direction, @region_note, @sort_order)
    ON CONFLICT(code) DO UPDATE SET
      name = excluded.name,
      native_name = excluded.native_name,
      speech_lang = excluded.speech_lang,
      direction = excluded.direction,
      region_note = excluded.region_note,
      sort_order = excluded.sort_order
  `);

  const upsertCategory = db.prepare(`
    INSERT INTO phrase_categories (slug, name, description, icon, sort_order)
    VALUES (@slug, @name, @description, @icon, @sort_order)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      description = excluded.description,
      icon = excluded.icon,
      sort_order = excluded.sort_order
  `);

  const insertSeedPhrase = db.prepare(`
    INSERT OR IGNORE INTO phrases (
      language_code,
      category_slug,
      english_text,
      translated_text,
      pronunciation,
      usage_note,
      formality,
      is_emergency,
      is_custom
    ) VALUES (
      @language_code,
      @category_slug,
      @english_text,
      @translated_text,
      @pronunciation,
      @usage_note,
      @formality,
      @is_emergency,
      0
    )
  `);

  const runSeed = db.transaction(() => {
    for (const lang of SEED_LANGUAGES) upsertLanguage.run(lang);
    for (const category of SEED_CATEGORIES) upsertCategory.run(category);
    let inserted = 0;
    for (const phrase of SEED_PHRASES) {
      const result = insertSeedPhrase.run(phrase);
      inserted += result.changes;
    }
    return {
      languages: SEED_LANGUAGES.length,
      categories: SEED_CATEGORIES.length,
      phrasesInserted: inserted,
      totalSeedPhrases: SEED_PHRASES.length,
    };
  });

  return runSeed();
}

// Run standalone when invoked directly (`npm run seed`).
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const db = getDatabase();
  const summary = seedPhrasebook(db);
  console.log('Seed complete:', summary);
  closeDatabase();
}
