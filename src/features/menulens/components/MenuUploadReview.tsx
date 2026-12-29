"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { matchMenuItemToDish, sanitizeMenuText } from "@/features/menulens/lib/menulens-matching";
import { runLocalTesseractOcr } from "@/features/menulens/lib/menulens-ocr";
import {
  candidateToMenuItemInput,
  parseOcrLinesToCandidates,
} from "@/features/menulens/lib/menulens-ocr-parser";
import { formatMenuPriceInr } from "@/features/menulens/lib/menulens-pricing";
import { evaluateMenuItem } from "@/features/menulens/lib/menulens-rules";
import type {
  DishEvaluationResult,
  EvaluationStatus,
  ExtractedMenuCandidate,
  JainExclusionGroup,
  MenuAllergenExclusion,
  MenuMatchStatus,
  OcrProgressState,
  RuleEvaluationContext,
  UserDietaryPreferences,
} from "@/features/menulens/types";

interface MenuUploadReviewProps {
  context: RuleEvaluationContext;
  isVisionConfigured: boolean;
  sharedPreferences?: UserDietaryPreferences;
}

const OUTCOME_BADGE_VARIANT: Record<EvaluationStatus, BadgeVariant> = {
  Warning: "danger",
  Confirm: "amber",
  Likely: "success",
  Unknown: "muted",
};

const MATCH_BADGE_VARIANT: Record<MenuMatchStatus, BadgeVariant> = {
  confirmed: "success",
  uncertain: "amber",
  unmatched: "muted",
};

const QUICK_ALLERGEN_OPTIONS: readonly { id: MenuAllergenExclusion; label: string }[] = [
  { id: "peanut", label: "Peanuts" },
  { id: "tree_nut", label: "Tree nuts" },
  { id: "milk", label: "Milk / Dairy" },
  { id: "gluten_cereals", label: "Gluten cereals" },
  { id: "mustard", label: "Mustard" },
  { id: "sesame", label: "Sesame" },
  { id: "sulphites", label: "Sulphites" },
];

export function MenuUploadReview({
  context,
  isVisionConfigured,
  sharedPreferences,
}: MenuUploadReviewProps) {
  const dishesList = useMemo(() => Array.from(context.dishesById.values()), [context]);

  // Ephemeral session-only image reference (revoked on clear/unmount; never persisted)
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [externalConsent, setExternalConsent] = useState(false);

  const [manualInputText, setManualInputText] = useState("");
  const [ocrProgress, setOcrProgress] = useState<OcrProgressState>({
    status: "idle",
    progressPercent: 0,
    message: "",
  });
  const [extractionError, setExtractionError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<ExtractedMenuCandidate[]>([]);

  // Ephemeral session-only dietary controls (never saved to DB or IndexedDB)
  const [preferences, setPreferences] = useState<UserDietaryPreferences>({
    vegetarian: true,
    vegan: false,
    jainExclusions: [],
    checkHalalStatement: false,
    allergenExclusions: ["peanut"],
  });

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileSelected(file: File | null) {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
    setExtractionError(null);
  }

  function clearSessionImage() {
    abortRef.current?.abort();
    handleFileSelected(null);
    setOcrProgress({ status: "idle", progressPercent: 0, message: "" });
  }

  async function handleRunLocalOcr() {
    if (!selectedFile) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setExtractionError(null);

    try {
      const text = await runLocalTesseractOcr(selectedFile, {
        languages: "eng+hin+mar",
        signal: controller.signal,
        onProgress: setOcrProgress,
      });
      const parsed = parseOcrLinesToCandidates(text, dishesList);
      setCandidates(parsed);
      if (parsed.length === 0) {
        setExtractionError(
          "No readable menu lines detected. Try cropping closer or paste dish lines manually below.",
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setOcrProgress({ status: "idle", progressPercent: 0, message: "OCR cancelled." });
        return;
      }
      setOcrProgress({ status: "error", progressPercent: 0, message: "" });
      setExtractionError(
        err instanceof Error
          ? err.message
          : "Local OCR failed. Please verify the image or enter text manually.",
      );
    }
  }

  async function handleRunServerVision() {
    if (!selectedFile || !externalConsent) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setExtractionError(null);
    setOcrProgress({
      status: "recognizing",
      progressPercent: 50,
      message: "Sending photo transiently to external vision endpoint (not stored)...",
    });

    try {
      const body = new FormData();
      body.append("image", selectedFile);
      body.append("consent", "true");

      const response = await fetch("/api/menulens/extract", {
        method: "POST",
        body,
        signal: controller.signal,
      });

      const payload = (await response.json()) as {
        ok: boolean;
        data?: { items: readonly ExtractedMenuCandidate[] };
        error?: { message: string };
      };

      if (!response.ok || !payload.ok || !payload.data) {
        throw new Error(payload.error?.message ?? "External vision extraction failed.");
      }

      setCandidates([...payload.data.items]);
      setOcrProgress({
        status: "done",
        progressPercent: 100,
        message: "External extraction complete. Review every dish before applying rules.",
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setOcrProgress({ status: "error", progressPercent: 0, message: "" });
      setExtractionError(
        err instanceof Error ? err.message : "Unable to run external vision extraction.",
      );
    }
  }

  function handleParseManualText() {
    setExtractionError(null);
    const parsed = parseOcrLinesToCandidates(manualInputText, dishesList);
    setCandidates(parsed);
    if (parsed.length === 0) {
      setExtractionError("Enter at least one dish line to extract and review.");
    }
  }

  function updateCandidate(
    id: string,
    patch: Partial<ExtractedMenuCandidate>,
    recomputeMatch = false,
  ) {
    setCandidates((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next: ExtractedMenuCandidate = { ...item, ...patch, reviewedByUser: true };
        if (recomputeMatch) {
          const match = matchMenuItemToDish(next.originalName, dishesList);
          next.matchedDishId = match.matchStatus === "confirmed" ? (match.dish?.id ?? null) : null;
          next.matchedDishName =
            match.matchStatus === "confirmed" ? (match.dish?.name ?? null) : null;
          next.matchStatus = match.matchStatus;
          next.confidence = match.confidence;
          next.candidateSuggestions = match.candidates ?? [];
        }
        return next;
      }),
    );
  }

  function toggleAllergen(code: MenuAllergenExclusion) {
    setPreferences((prev) => {
      const exists = prev.allergenExclusions.includes(code);
      return {
        ...prev,
        allergenExclusions: exists
          ? prev.allergenExclusions.filter((c) => c !== code)
          : [...prev.allergenExclusions, code],
      };
    });
  }

  function toggleJainGroup(group: JainExclusionGroup) {
    setPreferences((prev) => {
      const exists = prev.jainExclusions.includes(group);
      return {
        ...prev,
        jainExclusions: exists
          ? prev.jainExclusions.filter((g) => g !== group)
          : [...prev.jainExclusions, group],
      };
    });
  }

  const activePreferences = sharedPreferences ?? preferences;

  const evaluations: readonly DishEvaluationResult[] = useMemo(
    () =>
      candidates.map((cand, index) => {
        const menuInput = candidateToMenuItemInput(cand, 1000 + index, context);
        return evaluateMenuItem(menuInput, activePreferences, context);
      }),
    [candidates, context, activePreferences],
  );

  const isBusy = ocrProgress.status === "loading_worker" || ocrProgress.status === "recognizing";

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Upload Menu Photo or Paste Menu Text</CardTitle>
            <Badge variant="navy">In-Memory Only · Never Saved</Badge>
          </div>
          <CardDescription>
            Local OCR via Tesseract.js runs in a background browser worker (English, Hindi, Marathi)
            with zero external image transmission. Uploaded text is treated strictly as untrusted
            data and must be reviewed before deterministic checks run.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Upload menu image (in-memory only)"
              onChange={(e) => handleFileSelected(e.target.files?.[0] ?? null)}
              className="text-xs text-text-primary file:mr-3 file:rounded-lg file:border file:border-border-subtle file:bg-surface file:px-3 file:py-2 file:text-xs file:font-semibold file:text-navy-brand hover:file:bg-surface-muted"
            />
            {selectedFile ? (
              <Button variant="outline" size="sm" onClick={clearSessionImage}>
                Discard Photo from Memory
              </Button>
            ) : null}
          </div>

          {previewUrl ? (
            <div className="rounded-xl border border-border-subtle bg-surface p-3">
              <Image
                src={previewUrl}
                alt="Menu preview held transiently in browser memory"
                width={448}
                height={224}
                unoptimized
                className="max-h-56 w-auto rounded-lg object-contain"
              />
            </div>
          ) : null}

          <div className="rounded-xl border border-amber/40 bg-amber-soft/70 p-3.5 text-xs text-navy-brand">
            <label className="flex items-start gap-2.5">
              <input
                type="checkbox"
                checked={externalConsent}
                onChange={(e) => setExternalConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border-subtle accent-accent"
              />
              <span>
                <strong>Optional external vision disclosure:</strong> Check to allow sending this
                photo transiently to our server vision extractor. Photos are held in memory only and
                never persisted. Leave unchecked to process 100% locally via Tesseract.js.
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              size="sm"
              disabled={!selectedFile || isBusy}
              onClick={() => void handleRunLocalOcr()}
            >
              Run Local OCR (Tesseract.js)
            </Button>

            <Button
              variant="outline"
              size="sm"
              disabled={!selectedFile || !externalConsent || isBusy || !isVisionConfigured}
              onClick={() => void handleRunServerVision()}
            >
              {isVisionConfigured ? "Run Consented Vision API" : "Vision API Key Not Set"}
            </Button>

            {isBusy ? (
              <Button variant="outline" size="sm" onClick={() => abortRef.current?.abort()}>
                Cancel OCR
              </Button>
            ) : null}
          </div>

          {ocrProgress.message ? (
            <p className="font-mono text-xs text-text-muted">{ocrProgress.message}</p>
          ) : null}

          {extractionError ? (
            <p
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger-soft p-3 text-xs text-danger"
            >
              {extractionError}
            </p>
          ) : null}

          <div className="space-y-2 border-t border-border-subtle pt-4">
            <label
              htmlFor="manual-menu-lines"
              className="block text-xs font-semibold text-navy-brand"
            >
              Or paste menu lines directly (for offline testing without camera)
            </label>
            <textarea
              id="manual-menu-lines"
              rows={3}
              value={manualInputText}
              onChange={(e) => setManualInputText(e.target.value)}
              placeholder={"कांदे पोहे - पोहे, कांदा, शेंगदाणे ₹75\nMisal Pav ₹120"}
              className="w-full rounded-xl border border-border-subtle bg-surface p-3 text-xs text-text-primary placeholder:text-text-muted/70"
            />
            <Button variant="secondary" size="sm" onClick={handleParseManualText}>
              Parse &amp; Review Lines
            </Button>
          </div>
        </CardContent>
      </Card>

      {candidates.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Step 2: Review Extracted Lines &amp; Confirm Uncertain Matches</CardTitle>
            <CardDescription>
              OCR and auto-matching can be wrong. Edit names, descriptions, or INR prices (leave
              blank if unknown—never enter 0 for missing prices).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!sharedPreferences ? (
              <div className="space-y-2 rounded-xl border border-border-subtle bg-surface p-3 text-xs">
                <p className="font-semibold text-navy-brand">
                  Session Dietary &amp; Allergen Checks (Ephemeral — Not Stored)
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={preferences.vegetarian}
                    onClick={() => setPreferences((p) => ({ ...p, vegetarian: !p.vegetarian }))}
                    className={[
                      "rounded-full border px-3 py-1 font-semibold",
                      preferences.vegetarian
                        ? "border-navy-brand bg-navy-brand text-white"
                        : "border-border-subtle bg-surface-elevated text-text-primary",
                    ].join(" ")}
                  >
                    Vegetarian
                  </button>
                  <button
                    type="button"
                    aria-pressed={preferences.vegan}
                    onClick={() => setPreferences((p) => ({ ...p, vegan: !p.vegan }))}
                    className={[
                      "rounded-full border px-3 py-1 font-semibold",
                      preferences.vegan
                        ? "border-navy-brand bg-navy-brand text-white"
                        : "border-border-subtle bg-surface-elevated text-text-primary",
                    ].join(" ")}
                  >
                    Vegan
                  </button>
                  {(["onion", "garlic", "root_vegetable"] as const).map((g) => {
                    const active = preferences.jainExclusions.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleJainGroup(g)}
                        className={[
                          "rounded-full border px-3 py-1 font-medium",
                          active
                            ? "border-accent bg-accent text-white"
                            : "border-border-subtle bg-surface-elevated text-text-primary",
                        ].join(" ")}
                      >
                        Jain: no {g.replace("_", " ")}
                      </button>
                    );
                  })}
                  {QUICK_ALLERGEN_OPTIONS.map((opt) => {
                    const active = preferences.allergenExclusions.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleAllergen(opt.id)}
                        className={[
                          "rounded-full border px-3 py-1 font-medium",
                          active
                            ? "border-accent bg-accent text-white"
                            : "border-border-subtle bg-surface-elevated text-text-primary",
                        ].join(" ")}
                      >
                        Exclude {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {candidates.map((cand, index) => {
              const evalResult = evaluations[index];
              return (
                <div
                  key={cand.id}
                  className="space-y-3 rounded-2xl border border-border-subtle bg-surface-elevated p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={MATCH_BADGE_VARIANT[cand.matchStatus]}>
                        Match: {cand.matchStatus}
                      </Badge>
                      {evalResult ? (
                        <Badge variant={OUTCOME_BADGE_VARIANT[evalResult.overallStatus]}>
                          Rules Result: {evalResult.overallStatus}
                        </Badge>
                      ) : null}
                      {cand.reviewedByUser ? <Badge variant="navy">Edited</Badge> : null}
                    </div>
                    <span className="font-mono text-text-muted">
                      Original OCR: {sanitizeMenuText(cand.rawExtractedText)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <label className="block font-mono text-[11px] text-text-muted">
                        Dish Name
                        <input
                          type="text"
                          value={cand.originalName}
                          onChange={(e) =>
                            updateCandidate(cand.id, { originalName: e.target.value }, true)
                          }
                          className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-text-primary"
                        />
                      </label>
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block font-mono text-[11px] text-text-muted">
                        Stated Menu Description
                        <input
                          type="text"
                          value={cand.description}
                          placeholder="Leave blank if menu gave name only"
                          onChange={(e) =>
                            updateCandidate(cand.id, { description: e.target.value }, false)
                          }
                          className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-text-primary"
                        />
                      </label>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-mono text-[11px] text-text-muted">
                        Price (INR)
                        <input
                          type="number"
                          min={0}
                          value={cand.priceInr ?? ""}
                          placeholder="Unknown"
                          onChange={(e) => {
                            const v = e.target.value.trim();
                            updateCandidate(
                              cand.id,
                              { priceInr: v === "" ? null : Number(v) },
                              false,
                            );
                          }}
                          className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 font-mono text-xs text-text-primary"
                        />
                      </label>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-mono text-[11px] text-text-muted">
                        Match Action
                        <select
                          value={cand.matchedDishId ?? ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (!val) {
                              updateCandidate(cand.id, {
                                matchedDishId: null,
                                matchedDishName: null,
                                matchStatus: "unmatched",
                              });
                            } else {
                              const idNum = Number(val);
                              const d = context.dishesById.get(idNum);
                              updateCandidate(cand.id, {
                                matchedDishId: idNum,
                                matchedDishName: d?.name ?? null,
                                matchStatus: "confirmed",
                              });
                            }
                          }}
                          className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-2 py-1.5 text-xs text-text-primary"
                        >
                          <option value="">Unmatched</option>
                          {dishesList.map((dish) => (
                            <option key={dish.id} value={dish.id}>
                              {dish.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>

                  {cand.matchStatus === "uncertain" &&
                  cand.candidateSuggestions &&
                  cand.candidateSuggestions.length > 0 ? (
                    <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-50/70 p-3 text-xs">
                      <p className="font-semibold text-navy-brand">
                        Ambiguous match — confirm the exact dish (ingredients are not inferred until
                        you select one; text similarity is not probability or safety confidence):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {cand.candidateSuggestions.map((suggestion) => (
                          <button
                            key={suggestion.dishId}
                            type="button"
                            onClick={() =>
                              updateCandidate(cand.id, {
                                matchedDishId: suggestion.dishId,
                                matchedDishName: suggestion.name,
                                matchStatus: "confirmed",
                                confidence: suggestion.score,
                              })
                            }
                            className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-left font-medium text-text-primary transition hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                          >
                            {suggestion.name}{" "}
                            <span className="font-mono text-[11px] text-text-muted">
                              — {Math.round(suggestion.score * 100)}% text similarity
                            </span>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateCandidate(cand.id, {
                              matchedDishId: null,
                              matchedDishName: null,
                              matchStatus: "unmatched",
                              candidateSuggestions: [],
                            })
                          }
                          className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-text-muted transition hover:border-danger hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          None of these
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {evalResult ? (
                    <div className="rounded-xl border border-border-subtle bg-surface p-3 space-y-1.5">
                      <p className="font-medium text-navy-brand">
                        {evalResult.translatedName
                          ? `${evalResult.originalName} → ${evalResult.translatedName}`
                          : evalResult.originalName}{" "}
                        · {formatMenuPriceInr(evalResult.priceInr)}
                      </p>
                      <ul className="space-y-1 text-[11px] text-text-muted">
                        {evalResult.findings.map((finding) => (
                          <li key={finding.id}>
                            <strong className="text-text-primary">[{finding.status}]</strong>{" "}
                            <span className="font-mono">({finding.source})</span> {finding.summary}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
