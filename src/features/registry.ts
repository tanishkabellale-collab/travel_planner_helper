import type { FeatureDefinition, FeatureSlug } from "@/types";
import { connectivityFeature } from "./connectivity";
import { currencyHelperFeature } from "./currency-helper";
import { flightAssistFeature } from "./flight-assist";
import { languageHelperFeature } from "./language-helper";
import { localPicksFeature } from "./localpicks";
import { menuLensFeature } from "./menulens";
import { powerMapFeature } from "./powermap";
import { travelInsuranceFeature } from "./travel-insurance";
import { verifiedCareFeature } from "./verified-care";
import { visaCheckerFeature } from "./visa-checker";
import { womenSafetyFeature } from "./women-safety";

/**
 * Single integration registry for all independent feature modules.
 * Keeps feature modules decoupled from one another while exposing a unified catalog.
 */
export const FEATURE_MODULES: readonly FeatureDefinition[] = [
  connectivityFeature,
  womenSafetyFeature,
  powerMapFeature,
  verifiedCareFeature,
  menuLensFeature,
  localPicksFeature,
  languageHelperFeature,
  currencyHelperFeature,
  visaCheckerFeature,
  flightAssistFeature,
  travelInsuranceFeature,
];

export function getFeatureBySlug(slug: FeatureSlug): FeatureDefinition | undefined {
  return FEATURE_MODULES.find((feature) => feature.slug === slug);
}
