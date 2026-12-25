import { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Switch } from '../../../components/ui/Switch';
import { Button } from '../../../components/ui/Button';
import { Alert } from '../../../components/ui/Alert';

const INITIAL_FORM = {
  languageCode: 'ja',
  categorySlug: 'essentials',
  englishText: '',
  translatedText: '',
  pronunciation: '',
  usageNote: '',
  formality: 'polite',
  isEmergency: false,
  isBookmarked: true,
};

export function PhraseFormModal({
  isOpen,
  initialPhrase,
  languages,
  categories,
  defaultLanguage,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  const isEditing = Boolean(initialPhrase);

  useEffect(() => {
    if (!isOpen) return;
    if (initialPhrase) {
      setForm({
        languageCode: initialPhrase.languageCode,
        categorySlug: initialPhrase.categorySlug,
        englishText: initialPhrase.englishText,
        translatedText: initialPhrase.translatedText,
        pronunciation: initialPhrase.pronunciation || '',
        usageNote: initialPhrase.usageNote || '',
        formality: initialPhrase.formality || 'polite',
        isEmergency: Boolean(initialPhrase.isEmergency),
        isBookmarked: Boolean(initialPhrase.isBookmarked),
      });
    } else {
      setForm({
        ...INITIAL_FORM,
        languageCode: defaultLanguage || languages[0]?.code || 'ja',
        categorySlug: categories[0]?.slug || 'essentials',
      });
    }
    setErrors({});
  }, [isOpen, initialPhrase, defaultLanguage, languages, categories]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};

    if (!form.languageCode) nextErrors.languageCode = 'Select a language.';
    if (!form.categorySlug) nextErrors.categorySlug = 'Select a category.';
    if (form.englishText.trim().length < 2) {
      nextErrors.englishText = 'Enter at least 2 characters for the English phrase.';
    }
    if (!form.translatedText.trim()) {
      nextErrors.translatedText = 'Translated phrase is required.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      languageCode: form.languageCode,
      categorySlug: form.categorySlug,
      englishText: form.englishText.trim(),
      translatedText: form.translatedText.trim(),
      pronunciation: form.pronunciation.trim(),
      usageNote: form.usageNote.trim(),
      formality: form.formality,
      isEmergency: form.isEmergency,
      isBookmarked: form.isBookmarked,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit custom phrase' : 'Add custom phrase'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {isEditing ? 'Edit custom phrase' : 'Add custom phrase'}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Save personal phrases (like allergies, hotel addresses, or local notes) directly to your phrasebook database.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
          {serverError && (
            <Alert variant="error" title="Could not save phrase">
              {serverError}
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Language"
              value={form.languageCode}
              onChange={(e) => setField('languageCode', e.target.value)}
              error={errors.languageCode}
              required
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.nativeName})
                </option>
              ))}
            </Select>

            <Select
              label="Category"
              value={form.categorySlug}
              onChange={(e) => setField('categorySlug', e.target.value)}
              error={errors.categorySlug}
              required
            >
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </Select>
          </div>

          <Input
            label="English phrase"
            placeholder="e.g., I am allergic to peanuts"
            value={form.englishText}
            onChange={(e) => setField('englishText', e.target.value)}
            error={errors.englishText}
            required
          />

          <Input
            label="Translated phrase (local script)"
            placeholder="e.g., ピーナッツアレルギーがあります"
            value={form.translatedText}
            onChange={(e) => setField('translatedText', e.target.value)}
            error={errors.translatedText}
            required
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Pronunciation guide"
              placeholder="e.g., pī-nat-tsu a-re-ru-gī"
              value={form.pronunciation}
              onChange={(e) => setField('pronunciation', e.target.value)}
            />

            <Select
              label="Formality"
              value={form.formality}
              onChange={(e) => setField('formality', e.target.value)}
            >
              <option value="polite">Polite</option>
              <option value="neutral">Neutral</option>
              <option value="casual">Casual</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="phrase-usage-note"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Usage or cultural note
            </label>
            <textarea
              id="phrase-usage-note"
              rows={2}
              maxLength={400}
              placeholder="Optional tip about when or how to use this phrase..."
              value={form.usageNote}
              onChange={(e) => setField('usageNote', e.target.value)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-brand-700 focus:ring-2 focus:ring-brand-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-brand-400"
            />
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-4 dark:divide-slate-800 dark:border-slate-700">
            <Switch
              label="Mark as urgent / emergency"
              description="Pins this phrase near the top when Emergency Only is enabled."
              checked={form.isEmergency}
              onChange={(val) => setField('isEmergency', val)}
            />
            <Switch
              label="Bookmark immediately"
              description="Add to your saved phrases list for quick access."
              checked={form.isBookmarked}
              onChange={(val) => setField('isBookmarked', val)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              <Save className="h-4 w-4" aria-hidden="true" />
              {isEditing ? 'Save changes' : 'Add phrase'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
