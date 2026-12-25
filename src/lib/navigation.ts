import { FEATURE_MODULES } from "@/features/registry";
import type { FeatureSlug, FeatureStatus } from "@/types";

export interface NavItem {
  id: "home" | FeatureSlug;
  label: string;
  shortLabel: string;
  description: string;
  /**
   * Active route path when implemented; null while planned to prevent broken links.
   */
  href: string | null;
  plannedHref: string;
  status: "active" | FeatureStatus;
  featureNumber?: 1 | 3 | 4 | 5 | 6;
}

const CORE_NAV_ITEMS: readonly NavItem[] = [
  {
    id: "home",
    label: "Overview",
    shortLabel: "Overview",
    description: "Platform foundation status and module directory.",
    href: "/",
    plannedHref: "/",
    status: "active",
  },
];

const FEATURE_NAV_ITEMS: readonly NavItem[] = FEATURE_MODULES.map((feature) => ({
  id: feature.slug,
  label: feature.name,
  shortLabel: feature.shortLabel,
  description: feature.description,
  href: feature.status === "active" ? feature.plannedRoute : null,
  plannedHref: feature.plannedRoute,
  status: feature.status,
  featureNumber: feature.number,
}));

export const NAV_ITEMS: readonly NavItem[] = [...CORE_NAV_ITEMS, ...FEATURE_NAV_ITEMS];

export function getActiveNavItems(): readonly NavItem[] {
  return NAV_ITEMS.filter((item): item is NavItem & { href: string } => item.href !== null);
}

export function getFeatureNavItems(): readonly NavItem[] {
  return FEATURE_NAV_ITEMS;
}
