"use client";

import { Badge } from "@/components/ui/Badge";
import type {
  JainExclusionGroup,
  MenuAllergenExclusion,
  UserDietaryPreferences,
} from "@/features/menulens/types";

const ALLERGEN_CONTROLS: readonly {
  id: MenuAllergenExclusion;
  label: string;
  tag: string;
}[] = [
  { id: "peanut", label: "Peanuts", tag: "Specific" },
  { id: "tree_nut", label: "Tree nuts", tag: "Specific" },
  { id: "peanut_tree_nut", label: "Peanut + Tree nut (FSSAI combined)", tag: "FSSAI ref" },
  { id: "milk", label: "Milk / Dairy", tag: "FSSAI ref" },
  { id: "gluten_cereals", label: "Gluten cereals", tag: "FSSAI ref" },
  { id: "egg", label: "Eggs", tag: "FSSAI ref" },
  { id: "fish", label: "Fish", tag: "FSSAI ref" },
  { id: "crustaceans", label: "Crustaceans / Shellfish", tag: "FSSAI ref" },
  { id: "soy", label: "Soy", tag: "FSSAI ref" },
  { id: "sulphites", label: "Sulphites (>= 10 mg/kg ref)", tag: "FSSAI ref" },
  { id: "sesame", label: "Sesame", tag: "App addition" },
  { id: "mustard", label: "Mustard", tag: "App addition" },
];

const JAIN_CONTROLS: readonly { id: JainExclusionGroup; label: string }[] = [
  { id: "onion", label: "Exclude onion" },
  { id: "garlic", label: "Exclude garlic" },
  { id: "root_vegetable", label: "Exclude root vegetables (potato / colocasia)" },
];

interface DietaryFilterBarProps {
  preferences: UserDietaryPreferences;
  onChange: (next: UserDietaryPreferences) => void;
  onReset: () => void;
}

export function DietaryFilterBar({ preferences, onChange, onReset }: DietaryFilterBarProps) {
  function toggleAllergen(code: MenuAllergenExclusion) {
    const exists = preferences.allergenExclusions.includes(code);
    onChange({
      ...preferences,
      allergenExclusions: exists
        ? preferences.allergenExclusions.filter((c) => c !== code)
        : [...preferences.allergenExclusions, code],
    });
  }

  function toggleJain(group: JainExclusionGroup) {
    const exists = preferences.jainExclusions.includes(group);
    onChange({
      ...preferences,
      jainExclusions: exists
        ? preferences.jainExclusions.filter((g) => g !== group)
        : [...preferences.jainExclusions, group],
    });
  }

  return (
    <section
      aria-labelledby="menulens-diet-controls-heading"
      className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="menulens-diet-controls-heading"
              className="text-sm font-bold text-navy-brand sm:text-base"
            >
              Dietary &amp; Allergen Exclusions
            </h2>
            <Badge variant="muted">Ephemeral · Never Saved</Badge>
          </div>
          <p className="mt-0.5 text-xs text-text-muted">
            Deterministic rules evaluate stated menu evidence separately from illustrative recipes.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="text-xs font-semibold text-accent hover:underline"
        >
          Clear selections
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 border-t border-border-subtle pt-3 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5">
          <span className="block font-mono text-[11px] font-medium uppercase text-text-muted">
            Dietary Preferences &amp; Halal Check
          </span>
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              aria-pressed={preferences.vegetarian}
              onClick={() => onChange({ ...preferences, vegetarian: !preferences.vegetarian })}
              className={[
                "rounded-full border px-3 py-1 font-semibold transition-colors",
                preferences.vegetarian
                  ? "border-navy-brand bg-navy-brand text-white"
                  : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
              ].join(" ")}
            >
              Vegetarian
            </button>

            <button
              type="button"
              aria-pressed={preferences.vegan}
              onClick={() => onChange({ ...preferences, vegan: !preferences.vegan })}
              className={[
                "rounded-full border px-3 py-1 font-semibold transition-colors",
                preferences.vegan
                  ? "border-navy-brand bg-navy-brand text-white"
                  : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
              ].join(" ")}
            >
              Vegan
            </button>

            <button
              type="button"
              aria-pressed={preferences.checkHalalStatement}
              onClick={() =>
                onChange({
                  ...preferences,
                  checkHalalStatement: !preferences.checkHalalStatement,
                })
              }
              className={[
                "rounded-full border px-3 py-1 font-semibold transition-colors",
                preferences.checkHalalStatement
                  ? "border-navy-brand bg-navy-brand text-white"
                  : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
              ].join(" ")}
            >
              Check Halal Statement
            </button>
          </div>

          <div className="pt-1">
            <span className="block font-mono text-[11px] font-medium uppercase text-text-muted">
              Jain Custom Exclusions (User-Defined)
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
              {JAIN_CONTROLS.map((ctrl) => {
                const active = preferences.jainExclusions.includes(ctrl.id);
                return (
                  <button
                    key={ctrl.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleJain(ctrl.id)}
                    className={[
                      "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                      active
                        ? "border-accent bg-accent text-white"
                        : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
                    ].join(" ")}
                  >
                    {ctrl.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-2 lg:col-span-7">
          <span className="block font-mono text-[11px] font-medium uppercase text-text-muted">
            Allergen Exclusions (FSSAI Packaged-Food Reference + App Additions)
          </span>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {ALLERGEN_CONTROLS.map((allergen) => {
              const active = preferences.allergenExclusions.includes(allergen.id);
              return (
                <button
                  key={allergen.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleAllergen(allergen.id)}
                  title={allergen.tag}
                  className={[
                    "rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors",
                    active
                      ? "border-accent bg-accent text-white"
                      : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
                  ].join(" ")}
                >
                  {allergen.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-text-muted">
            FSSAI categories apply legally to packaged foods only; unknown sulphite concentrations
            never pass as below 10 mg/kg.
          </p>
        </div>
      </div>
    </section>
  );
}
