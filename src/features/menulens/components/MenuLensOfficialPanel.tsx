"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import {
  MENULENS_OFFICIAL_STATES,
  type MenuLensOfficialSource,
  type MenuLensStateFilter,
} from "@/features/menulens/lib/menulens-official-constants";
import type { ApiResponse } from "@/types";

const VALID_STATE_IDS = new Set<MenuLensStateFilter>(MENULENS_OFFICIAL_STATES.map((s) => s.id));

function parseUrlState(raw: string | null): MenuLensStateFilter {
  const normalized = (raw ?? "all").trim().toLowerCase() as MenuLensStateFilter;
  return VALID_STATE_IDS.has(normalized) ? normalized : "all";
}

const KIND_LABEL: Record<MenuLensOfficialSource["directoryKind"], string> = {
  food_safety_regulator: "Food-Safety Regulator",
  national_tourism_portal: "National Tourism Portal",
  state_cuisine_portal: "State Tourism Cuisine",
};

export function MenuLensOfficialPanel() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedState = parseUrlState(searchParams.get("state"));
  const [sources, setSources] = useState<MenuLensOfficialSource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const updateStateParam = useCallback(
    (nextState: MenuLensStateFilter) => {
      const params = new URLSearchParams(searchParams.toString());
      if (nextState === "all") {
        params.delete("state");
      } else {
        params.set("state", nextState);
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const loadSources = useCallback(async (state: MenuLensStateFilter, signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/menulens/official?state=${state}`, {
        signal,
        cache: "no-store",
      });
      const body = (await res.json()) as ApiResponse<{
        sources: MenuLensOfficialSource[];
      }>;
      if (!res.ok || !body.ok) {
        throw new Error(body.ok ? "Unable to load official cuisine sources." : body.error.message);
      }
      setSources(body.data.sources);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Unable to load official cuisine sources.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadSources(selectedState, controller.signal);
    return () => controller.abort();
  }, [selectedState, loadSources]);

  return (
    <section
      aria-label="Official cuisine and food-safety directories"
      className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Official Tourism &amp; FSSAI Sources</Badge>
            <Badge variant="muted">Not verified restaurant menus</Badge>
          </div>
          <h2 className="text-lg font-bold text-text-primary">
            Official Regional Cuisine &amp; Food-Safety Portals
          </h2>
          <p className="text-xs leading-relaxed text-text-muted">
            Traditional regional cuisine references and national food-safety portals only. Safar Go
            does not fabricate restaurant prices, ingredients, allergens, or nutritional values —
            always confirm directly with restaurant staff.
          </p>
        </div>

        <fieldset className="m-0 flex flex-wrap gap-1.5 border-0 p-0">
          <legend className="sr-only">Filter official cuisine sources by state</legend>
          {MENULENS_OFFICIAL_STATES.map((st) => {
            const active = selectedState === st.id;
            return (
              <button
                key={st.id}
                type="button"
                aria-pressed={active}
                onClick={() => updateStateParam(st.id)}
                className={[
                  "min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                  active
                    ? "border-navy-brand bg-navy-brand text-white"
                    : "border-border-subtle bg-surface text-text-primary hover:border-accent",
                ].join(" ")}
              >
                {st.label}
              </button>
            );
          })}
        </fieldset>
      </div>

      {error ? (
        <ErrorState
          title="Official cuisine sources unavailable"
          message={error}
          onRetry={() => void loadSources(selectedState)}
        />
      ) : isLoading ? (
        <LoadingState label="Loading official cuisine and food-safety portals" rows={3} />
      ) : sources.length === 0 ? (
        <EmptyState
          title="No verified cuisine sources found"
          description={
            selectedState === "all"
              ? "No verified official cuisine or food-safety portals are currently published."
              : "No verified official cuisine sources matched the selected state. Try switching to All States."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sources.map((src) => (
            <article
              key={src.id}
              className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="navy">{KIND_LABEL[src.directoryKind]}</Badge>
                  <Badge variant="muted">
                    {src.sourceSpecificity === "cuisine_page"
                      ? "Cuisine Page"
                      : "Official Root Portal"}
                  </Badge>
                </div>

                <h3 className="text-sm font-bold text-text-primary">{src.name}</h3>
                <p className="text-xs leading-relaxed text-text-muted">{src.cuisineNotes}</p>

                {src.traditionalDishes.length > 0 ? (
                  <div className="space-y-1 pt-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                      Traditional Dishes (Unverified Ingredients)
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {src.traditionalDishes.map((dish) => (
                        <span
                          key={dish}
                          className="rounded-md border border-border-subtle bg-surface-elevated px-2 py-0.5 text-[11px] text-text-primary"
                        >
                          {dish}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3 text-[11px]">
                <span className="font-mono text-text-muted">
                  Verified: {src.verifiedAt ? src.verifiedAt.slice(0, 10) : "Pending"}
                </span>
                <a
                  href={src.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span>Visit official source</span>
                  <ExternalLinkIcon className="h-3 w-3" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
