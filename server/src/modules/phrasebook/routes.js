import { Router } from 'express';
import { AppError } from '../../middleware/errorHandler.js';
import { createPhrasebookRepository } from './repository.js';
import {
  createPhraseSchema,
  parsePhraseId,
  phraseQuerySchema,
  toggleBookmarkSchema,
  updatePhraseSchema,
} from './validators.js';

export function createPhrasebookRouter(db) {
  const router = Router();
  const repo = createPhrasebookRepository(db);

  router.get('/meta', (_req, res) => {
    res.json({
      languages: repo.listLanguages(),
      categories: repo.listCategories(),
      summary: repo.getSummary(),
    });
  });

  router.get('/phrases', (req, res, next) => {
    try {
      const filters = phraseQuerySchema.parse(req.query);
      const phrases = repo.listPhrases(filters);
      res.json({
        phrases,
        total: phrases.length,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/phrases/:id', (req, res, next) => {
    const id = parsePhraseId(req.params.id);
    if (!id) {
      return next(new AppError(400, 'Invalid phrase ID.'));
    }
    const phrase = repo.getPhraseById(id);
    if (!phrase) {
      return next(new AppError(404, 'Phrase not found.'));
    }
    return res.json({ phrase });
  });

  router.post('/phrases', (req, res, next) => {
    try {
      const data = createPhraseSchema.parse(req.body);
      if (!repo.languageExists(data.languageCode)) {
        throw new AppError(400, `Unknown language code: ${data.languageCode}`);
      }
      if (!repo.categoryExists(data.categorySlug)) {
        throw new AppError(400, `Unknown category slug: ${data.categorySlug}`);
      }
      const created = repo.createPhrase(data);
      return res.status(201).json({ phrase: created });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/phrases/:id', (req, res, next) => {
    try {
      const id = parsePhraseId(req.params.id);
      if (!id) {
        throw new AppError(400, 'Invalid phrase ID.');
      }
      const existing = repo.getPhraseById(id);
      if (!existing) {
        throw new AppError(404, 'Phrase not found.');
      }

      const data = updatePhraseSchema.parse(req.body);

      // Protect curated seed entries from destructive text edits (allow bookmark toggling via /bookmark).
      if (!existing.isCustom) {
        const editableKeys = Object.keys(data);
        const onlyBookmark = editableKeys.length === 1 && editableKeys[0] === 'isBookmarked';
        if (!onlyBookmark) {
          throw new AppError(
            403,
            'Built-in phrasebook entries cannot be edited directly. Create a custom phrase instead.'
          );
        }
      }

      if (data.languageCode && !repo.languageExists(data.languageCode)) {
        throw new AppError(400, `Unknown language code: ${data.languageCode}`);
      }
      if (data.categorySlug && !repo.categoryExists(data.categorySlug)) {
        throw new AppError(400, `Unknown category slug: ${data.categorySlug}`);
      }

      const updated = repo.updatePhrase(id, data);
      return res.json({ phrase: updated });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/phrases/:id/bookmark', (req, res, next) => {
    try {
      const id = parsePhraseId(req.params.id);
      if (!id) {
        throw new AppError(400, 'Invalid phrase ID.');
      }
      const existing = repo.getPhraseById(id);
      if (!existing) {
        throw new AppError(404, 'Phrase not found.');
      }
      const { isBookmarked } = toggleBookmarkSchema.parse(req.body);
      const updated = repo.setBookmark(id, isBookmarked);
      return res.json({ phrase: updated });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/phrases/:id', (req, res, next) => {
    try {
      const id = parsePhraseId(req.params.id);
      if (!id) {
        throw new AppError(400, 'Invalid phrase ID.');
      }
      const existing = repo.getPhraseById(id);
      if (!existing) {
        throw new AppError(404, 'Phrase not found.');
      }
      if (!existing.isCustom) {
        throw new AppError(403, 'Built-in phrasebook entries cannot be deleted.');
      }
      repo.deletePhrase(id);
      return res.status(204).send();
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
