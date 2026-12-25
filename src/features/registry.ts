import type { FeatureDefinition, FeatureSlug } from "@/types";
import { connectivityFeature } from "./connectivity";
import { localPicksFeature } from "./localpicks";
import { menuLensFeature } from "./menulens";
import { powerMapFeature } from "./powermap";
import { verifiedCareFeature } from "./verified-care";

/**
 * Single integration registry for all independent feature modules.
 * Keeps feature modules decoupled from one another while exposing a unified catalog.
 */
export const FEATURE_MODULES: readonly FeatureDefinition[] = [
  connectivityFeature,
  powerMapFeature,
  verifiedCareFeature,
  menuLensFeature,
  localPicksFeature,
];

export function getFeatureBySlug(slug: FeatureSlug): FeatureDefinition | undefined {
  return FEATURE_MODULES.find((feature) => feature.slug === slug);
}
