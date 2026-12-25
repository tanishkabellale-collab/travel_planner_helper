import { z } from 'zod';

const FORMALITY_VALUES = ['casual', 'neutral', 'polite'];

export const phraseQuerySchema = z.object({
  language: z.string().trim().min(2).max(10).optional(),
  category: z.string().trim().min(2).max(40).optional(),
  search: z.string().trim().max(120).optional(),
  formality: z.enum(FORMALITY_VALUES).optional(),
  emergencyOnly: z.enum(['true', 'false']).optional(),
  bookmarkedOnly: z.enum(['true', 'false']).optional(),
  customOnly: z.enum(['true', 'false']).optional(),
});

export const createPhraseSchema = z.object({
  languageCode: z.string().trim().min(2, 'Select a language.').max(10),
  categorySlug: z.string().trim().min(2, 'Select a category.').max(40),
  englishText: z.string().trim().min(2, 'English phrase is required.').max(220),
  translatedText: z.string().trim().min(1, 'Translated phrase is required.').max(300),
  pronunciation: z.string().trim().max(300).optional().default(''),
  usageNote: z.string().trim().max(400).optional().default(''),
  formality: z.enum(FORMALITY_VALUES).optional().default('polite'),
  isEmergency: z.boolean().optional().default(false),
  isBookmarked: z.boolean().optional().default(false),
});

export const updatePhraseSchema = z
  .object({
    languageCode: z.string().trim().min(2).max(10).optional(),
    categorySlug: z.string().trim().min(2).max(40).optional(),
    englishText: z.string().trim().min(2).max(220).optional(),
    translatedText: z.string().trim().min(1).max(300).optional(),
    pronunciation: z.string().trim().max(300).optional(),
    usageNote: z.string().trim().max(400).optional(),
    formality: z.enum(FORMALITY_VALUES).optional(),
    isEmergency: z.boolean().optional(),
    isBookmarked: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const toggleBookmarkSchema = z.object({
  isBookmarked: z.boolean(),
});

export function parsePhraseId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}
