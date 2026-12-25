function formatPhraseRow(row) {
  return {
    id: row.id,
    languageCode: row.language_code,
    languageName: row.language_name,
    languageNativeName: row.language_native_name,
    speechLang: row.speech_lang,
    direction: row.direction,
    categorySlug: row.category_slug,
    categoryName: row.category_name,
    englishText: row.english_text,
    translatedText: row.translated_text,
    pronunciation: row.pronunciation,
    usageNote: row.usage_note,
    formality: row.formality,
    isEmergency: Boolean(row.is_emergency),
    isBookmarked: Boolean(row.is_bookmarked),
    isCustom: Boolean(row.is_custom),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const BASE_SELECT = `
  SELECT
    p.id,
    p.language_code,
    l.name AS language_name,
    l.native_name AS language_native_name,
    l.speech_lang,
    l.direction,
    p.category_slug,
    c.name AS category_name,
    p.english_text,
    p.translated_text,
    p.pronunciation,
    p.usage_note,
    p.formality,
    p.is_emergency,
    p.is_bookmarked,
    p.is_custom,
    p.created_at,
    p.updated_at
  FROM phrases p
  JOIN languages l ON l.code = p.language_code
  JOIN phrase_categories c ON c.slug = p.category_slug
`;

export function createPhrasebookRepository(db) {
  return {
    listLanguages() {
      return db
        .prepare(`
          SELECT
            l.code,
            l.name,
            l.native_name AS nativeName,
            l.speech_lang AS speechLang,
            l.direction,
            l.region_note AS regionNote,
            COUNT(p.id) AS phraseCount
          FROM languages l
          LEFT JOIN phrases p ON p.language_code = l.code
          GROUP BY l.code
          ORDER BY l.sort_order ASC, l.name ASC
        `)
        .all();
    },

    listCategories() {
      return db
        .prepare(`
          SELECT
            c.slug,
            c.name,
            c.description,
            c.icon,
            COUNT(p.id) AS phraseCount
          FROM phrase_categories c
          LEFT JOIN phrases p ON p.category_slug = c.slug
          GROUP BY c.slug
          ORDER BY c.sort_order ASC, c.name ASC
        `)
        .all();
    },

    getSummary() {
      const counts = db
        .prepare(`
          SELECT
            COUNT(*) AS totalPhrases,
            SUM(CASE WHEN is_emergency = 1 THEN 1 ELSE 0 END) AS emergencyPhrases,
            SUM(CASE WHEN is_bookmarked = 1 THEN 1 ELSE 0 END) AS bookmarkedPhrases,
            SUM(CASE WHEN is_custom = 1 THEN 1 ELSE 0 END) AS customPhrases
          FROM phrases
        `)
        .get();
      const languageCount = db.prepare('SELECT COUNT(*) AS count FROM languages').get().count;
      const categoryCount = db.prepare('SELECT COUNT(*) AS count FROM phrase_categories').get().count;

      return {
        totalPhrases: counts.totalPhrases || 0,
        emergencyPhrases: counts.emergencyPhrases || 0,
        bookmarkedPhrases: counts.bookmarkedPhrases || 0,
        customPhrases: counts.customPhrases || 0,
        languageCount,
        categoryCount,
      };
    },

    listPhrases(filters = {}) {
      const conditions = [];
      const params = {};

      if (filters.language) {
        conditions.push('p.language_code = @language');
        params.language = filters.language;
      }
      if (filters.category) {
        conditions.push('p.category_slug = @category');
        params.category = filters.category;
      }
      if (filters.formality) {
        conditions.push('p.formality = @formality');
        params.formality = filters.formality;
      }
      if (filters.emergencyOnly === 'true') {
        conditions.push('p.is_emergency = 1');
      }
      if (filters.bookmarkedOnly === 'true') {
        conditions.push('p.is_bookmarked = 1');
      }
      if (filters.customOnly === 'true') {
        conditions.push('p.is_custom = 1');
      }
      if (filters.search) {
        conditions.push(`(
          LOWER(p.english_text) LIKE @search
          OR LOWER(p.translated_text) LIKE @search
          OR LOWER(p.pronunciation) LIKE @search
          OR LOWER(p.usage_note) LIKE @search
        )`);
        params.search = `%${filters.search.toLowerCase()}%`;
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const rows = db
        .prepare(`
          ${BASE_SELECT}
          ${whereClause}
          ORDER BY p.is_emergency DESC, p.is_bookmarked DESC, l.sort_order ASC, c.sort_order ASC, p.id DESC
        `)
        .all(params);

      return rows.map(formatPhraseRow);
    },

    getPhraseById(id) {
      const row = db.prepare(`${BASE_SELECT} WHERE p.id = ?`).get(id);
      return row ? formatPhraseRow(row) : null;
    },

    languageExists(code) {
      return Boolean(db.prepare('SELECT 1 FROM languages WHERE code = ?').get(code));
    },

    categoryExists(slug) {
      return Boolean(db.prepare('SELECT 1 FROM phrase_categories WHERE slug = ?').get(slug));
    },

    createPhrase(input) {
      const info = db
        .prepare(`
          INSERT INTO phrases (
            language_code,
            category_slug,
            english_text,
            translated_text,
            pronunciation,
            usage_note,
            formality,
            is_emergency,
            is_bookmarked,
            is_custom
          ) VALUES (
            @languageCode,
            @categorySlug,
            @englishText,
            @translatedText,
            @pronunciation,
            @usageNote,
            @formality,
            @isEmergency,
            @isBookmarked,
            1
          )
        `)
        .run({
          languageCode: input.languageCode,
          categorySlug: input.categorySlug,
          englishText: input.englishText,
          translatedText: input.translatedText,
          pronunciation: input.pronunciation || '',
          usageNote: input.usageNote || '',
          formality: input.formality || 'polite',
          isEmergency: input.isEmergency ? 1 : 0,
          isBookmarked: input.isBookmarked ? 1 : 0,
        });

      return this.getPhraseById(Number(info.lastInsertRowid));
    },

    updatePhrase(id, updates) {
      const fieldMap = {
        languageCode: 'language_code',
        categorySlug: 'category_slug',
        englishText: 'english_text',
        translatedText: 'translated_text',
        pronunciation: 'pronunciation',
        usageNote: 'usage_note',
        formality: 'formality',
        isEmergency: 'is_emergency',
        isBookmarked: 'is_bookmarked',
      };

      const assignments = [];
      const params = { id };

      for (const [key, column] of Object.entries(fieldMap)) {
        if (updates[key] !== undefined) {
          assignments.push(`${column} = @${key}`);
          params[key] =
            key === 'isEmergency' || key === 'isBookmarked'
              ? updates[key]
                ? 1
                : 0
              : updates[key];
        }
      }

      if (assignments.length === 0) {
        return this.getPhraseById(id);
      }

      assignments.push("updated_at = datetime('now')");
      db.prepare(`UPDATE phrases SET ${assignments.join(', ')} WHERE id = @id`).run(params);
      return this.getPhraseById(id);
    },

    setBookmark(id, isBookmarked) {
      db.prepare(
        "UPDATE phrases SET is_bookmarked = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(isBookmarked ? 1 : 0, id);
      return this.getPhraseById(id);
    },

    deletePhrase(id) {
      const result = db.prepare('DELETE FROM phrases WHERE id = ?').run(id);
      return result.changes > 0;
    },
  };
}
