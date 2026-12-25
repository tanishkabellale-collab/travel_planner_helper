import { Badge } from "@/components/ui/Badge";

export function MenuSafetyBanner() {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      <div
        role="note"
        aria-label="Food allergy and cross-contact safety disclaimer"
        className="rounded-2xl border border-danger/30 bg-danger-soft/70 p-4 text-xs text-text-primary lg:col-span-6"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="danger">Not Food-Safety Certified</Badge>
          <span className="font-mono text-[11px] font-semibold text-danger">
            Never Declares Allergen-Safe
          </span>
        </div>
        <p className="mt-2 leading-relaxed">
          Menu Lens surfaces stated menu words, illustrative typical recipes, and unknown risks. A
          menu cannot establish absence of allergens or shared-equipment cross-contact.{" "}
          <strong>Always confirm ingredients and prep directly with restaurant staff.</strong>
        </p>
      </div>

      <div
        role="note"
        aria-label="Fictional demo data and privacy notice"
        className="rounded-2xl border border-amber/40 bg-amber-soft/70 p-4 text-xs text-text-primary lg:col-span-6"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="amber">Fictional Demo Menus &amp; Illustrative Recipes</Badge>
          <Badge variant="navy">Session-Only Preferences</Badge>
        </div>
        <p className="mt-2 leading-relaxed">
          Demo Menus A, B, and C and the 50 curated dishes are illustrative hackathon records.
          Uploaded menu photos stay in memory only and personal allergy selections are never
          persisted.
        </p>
      </div>
    </div>
  );
}
