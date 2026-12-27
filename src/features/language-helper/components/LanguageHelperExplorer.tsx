"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CloseIcon, SearchIcon } from "@/components/ui/Icons";
import { EmptyState } from "@/components/ui/StateViews";
import {
  PHRASEBOOK_CATEGORIES,
  PHRASEBOOK_LANGUAGES,
  PHRASEBOOK_SUGGESTIONS,
} from "@/features/language-helper/data/phrasebook-seed";
import {
  getReviewBadgeMeta,
  queryPhraseEntries,
} from "@/features/language-helper/lib/phrasebook-utils";
import type {
  CombinedPhraseEntry,
  PhraseCategorySlug,
  PhraseLanguageCode,
} from "@/features/language-helper/types";

const FAVORITES_STORAGE_KEY = "safargo_phrasebook_favorites_v1";

export function LanguageHelperExplorer() {
  const [language, setLanguage] = useState<PhraseLanguageCode>("hi");
  const [category, setCategory] = useState<"all" | PhraseCategorySlug>("all");
  const [query, setQuery] = useState("");
  const [emergencyOnly, setEmergencyOnly] = useState(false);
  const [allergyOnly, setAllergyOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [activeCard, setActiveCard] = useState<CombinedPhraseEntry | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setFavoriteIds(
            new Set(parsed.filter((item): item is string => typeof item === "string")),
          );
        }
      }
    } catch {
      // Ignore storage access errors in private browsing.
    }
  }, []);

  useEffect(() => {
    if (!activeCard) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveCard(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeCard]);

  const activeLanguage = useMemo(
    () => PHRASEBOOK_LANGUAGES.find((l) => l.code === language) ?? PHRASEBOOK_LANGUAGES[0],
    [language],
  );

  const entries = useMemo(
    () =>
      queryPhraseEntries({
        language,
        category,
        query,
        emergencyOnly,
        allergyOnly,
        favoritesOnly,
        favoriteIds,
      }),
    [language, category, query, emergencyOnly, allergyOnly, favoritesOnly, favoriteIds],
  );

  function toggleFavorite(phraseId: string) {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(phraseId)) next.delete(phraseId);
      else next.add(phraseId);
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // Ignore storage write errors.
      }
      return next;
    });
  }

  function speakPhrase(text: string, speechLang: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeechNotice("Audio pronunciation is not supported by this browser.");
      return;
    }
    setSpeechNotice(null);
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = speechLang;
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeechNotice("Unable to play audio pronunciation on this device.");
    }
  }

  function resetFilters() {
    setCategory("all");
    setQuery("");
    setEmergencyOnly(false);
    setAllergyOnly(false);
    setFavoritesOnly(false);
  }

  return (
    <div className="space-y-6">
      {/* Honesty / Native Review Banner */}
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/40 bg-amber-soft px-4 py-3 text-xs sm:text-sm"
      >
        <p className="text-navy-brand">
          <span className="font-semibold">Starter Phrasebook (Unverified):</span> All 108 starter
          translations are ported as curated seeds and are marked{" "}
          <span className="font-semibold">Needs verification</span>. Critical medical, allergy, and
          emergency phrases require native-speaker review before relying on them.
        </p>
        <Badge variant="amber">Needs verification</Badge>
      </div>

      {/* Controls */}
      <section
        aria-label="Phrasebook controls"
        className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <fieldset className="m-0 space-y-2 border-0 p-0">
            <legend className="text-xs font-semibold uppercase tracking-wide text-text-muted">
              Target Language
            </legend>
            <div className="flex flex-wrap gap-2">
              {PHRASEBOOK_LANGUAGES.map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLanguage(lang.code)}
                    className={[
                      "min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      active
                        ? "border-navy-brand bg-navy-brand text-white"
                        : "border-border-subtle bg-surface text-text-primary hover:border-accent",
                    ].join(" ")}
                  >
                    {lang.name} · {lang.nativeName}
                  </button>
                );
              })}
            </div>
            {activeLanguage ? (
              <p className="text-xs text-text-muted">{activeLanguage.regionNote}</p>
            ) : null}
          </fieldset>

          <div className="w-full max-w-md space-y-2">
            <label
              htmlFor="phrasebook-search"
              className="block text-xs font-semibold uppercase tracking-wide text-text-muted"
            >
              Search phrases
            </label>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                id="phrasebook-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search allergy, passport, doctor, meter..."
                className="w-full rounded-xl border border-border-subtle bg-surface py-2 pl-9 pr-9 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-text-muted hover:text-text-primary"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PHRASEBOOK_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="rounded-md border border-border-subtle bg-surface px-2 py-0.5 text-[11px] text-text-muted hover:border-accent hover:text-text-primary"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5 border-t border-border-subtle pt-4">
          <button
            type="button"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
            className={[
              "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
              category === "all"
                ? "border-navy-brand bg-navy-brand text-white"
                : "border-border-subtle bg-surface text-text-primary hover:border-accent",
            ].join(" ")}
          >
            All Categories
          </button>
          {PHRASEBOOK_CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              aria-pressed={category === cat.slug}
              onClick={() => setCategory(cat.slug)}
              className={[
                "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                category === cat.slug
                  ? "border-navy-brand bg-navy-brand text-white"
                  : "border-border-subtle bg-surface text-text-primary hover:border-accent",
              ].join(" ")}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Quick Modes */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={emergencyOnly}
              onClick={() => setEmergencyOnly((v) => !v)}
              className={[
                "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                emergencyOnly
                  ? "border-red-600 bg-red-600 text-white"
                  : "border-border-subtle bg-surface text-text-primary hover:border-red-500",
              ].join(" ")}
            >
              Emergency Mode
            </button>
            <button
              type="button"
              aria-pressed={allergyOnly}
              onClick={() => setAllergyOnly((v) => !v)}
              className={[
                "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                allergyOnly
                  ? "border-amber-600 bg-amber-600 text-white"
                  : "border-border-subtle bg-surface text-text-primary hover:border-amber-500",
              ].join(" ")}
            >
              Allergy &amp; Diet
            </button>
            <button
              type="button"
              aria-pressed={favoritesOnly}
              onClick={() => setFavoritesOnly((v) => !v)}
              className={[
                "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                favoritesOnly
                  ? "border-navy-brand bg-navy-brand text-white"
                  : "border-border-subtle bg-surface text-text-primary hover:border-accent",
              ].join(" ")}
            >
              Favorites ({favoriteIds.size})
            </button>
          </div>
          <span className="text-xs text-text-muted">Showing {entries.length} phrases</span>
        </div>

        {speechNotice ? (
          <p className="text-xs text-amber-700" role="status">
            {speechNotice}
          </p>
        ) : null}
      </section>

      {/* Results */}
      {entries.length === 0 ? (
        <EmptyState
          title="No matching phrases found"
          description="Try clearing your search term, switching categories, or disabling the current mode filters."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {entries.map(({ phrase, translation }) => {
            const badge = getReviewBadgeMeta(translation.reviewStatus);
            const isFav = favoriteIds.has(phrase.id);
            return (
              <article
                key={`${phrase.id}-${translation.languageCode}`}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-5"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="navy">{phrase.category}</Badge>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    {phrase.severity === "critical" ? (
                      <Badge variant="danger">Critical</Badge>
                    ) : null}
                    {phrase.isAllergyRelated ? (
                      <Badge variant="muted">Dietary/Allergy</Badge>
                    ) : null}
                  </div>

                  <p className="text-xs font-medium text-text-muted">{phrase.englishText}</p>
                  <p className="text-lg font-bold leading-snug text-text-primary">
                    {translation.translatedText}
                  </p>
                  {translation.transliteration ? (
                    <p className="font-mono text-xs text-accent">{translation.transliteration}</p>
                  ) : null}
                  {translation.usageNote ? (
                    <p className="text-xs leading-relaxed text-text-muted">
                      {translation.usageNote}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      speakPhrase(translation.translatedText, activeLanguage?.speechLang ?? "hi-IN")
                    }
                  >
                    Speak
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => setActiveCard({ phrase, translation })}
                  >
                    Show Local
                  </Button>
                  <button
                    type="button"
                    aria-pressed={isFav}
                    onClick={() => toggleFavorite(phrase.id)}
                    className="ml-auto rounded-lg border border-border-subtle px-2.5 py-1 text-xs font-semibold text-text-primary hover:border-accent"
                  >
                    {isFav ? "Saved" : "Save"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Fullscreen Show-Local Modal */}
      {activeCard ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close Show-Local modal"
            onClick={() => setActiveCard(null)}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Show phrase to a local"
            className="relative z-10 w-full max-w-2xl space-y-6 rounded-3xl border border-border-subtle bg-surface-elevated p-6 sm:p-10"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                <Badge variant="navy">{activeLanguage?.name}</Badge>
                <Badge variant="amber">Needs verification</Badge>
                {activeCard.phrase.severity === "critical" ? (
                  <Badge variant="danger">Critical</Badge>
                ) : null}
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveCard(null)}>
                Close (Esc)
              </Button>
            </div>

            <div className="space-y-4 text-center">
              <p className="text-3xl font-extrabold leading-tight text-text-primary sm:text-5xl">
                {activeCard.translation.translatedText}
              </p>
              {activeCard.translation.transliteration ? (
                <p className="font-mono text-sm text-accent sm:text-base">
                  {activeCard.translation.transliteration}
                </p>
              ) : null}
              <p className="text-sm text-text-muted sm:text-base">
                {activeCard.phrase.englishText}
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <Button
                variant="outline"
                onClick={() =>
                  speakPhrase(
                    activeCard.translation.translatedText,
                    activeLanguage?.speechLang ?? "hi-IN",
                  )
                }
              >
                Play Audio
              </Button>
              <Button variant="primary" onClick={() => setActiveCard(null)}>
                Done
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
