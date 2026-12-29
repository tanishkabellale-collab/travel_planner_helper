import type { FeatureDefinition, FeatureSlug } from "@/types";
import { accessibilityFeature } from "./accessibility";
import { connectivityFeature } from "./connectivity";
import { crowdGuideFeature } from "./crowd-guide";
import { currencyHelperFeature } from "./currency-helper";
import { fairPriceFeature } from "./fair-price";
import { flightAssistFeature } from "./flight-assist";
import { helpNowFeature } from "./help-now";
import { languageHelperFeature } from "./language-helper";
import { localTransportFeature } from "./local-transport";
import { localPicksFeature } from "./localpicks";
import { menuLensFeature } from "./menulens";
import { powerMapFeature } from "./powermap";
import { soloCompanionsFeature } from "./solo-companions";
import { travelInsuranceFeature } from "./travel-insurance";
import { tripPlannerFeature } from "./trip-planner";
import { trueCostFeature } from "./true-cost";
import { verifiedCareFeature } from "./verified-care";
import { verifiedReviewsFeature } from "./verified-reviews";
import { visaCheckerFeature } from "./visa-checker/meta";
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
  trueCostFeature,
  fairPriceFeature,
  languageHelperFeature,
  tripPlannerFeature,
  verifiedReviewsFeature,
  currencyHelperFeature,
  crowdGuideFeature,
  visaCheckerFeature,
  flightAssistFeature,
  accessibilityFeature,
  travelInsuranceFeature,
  soloCompanionsFeature,
  localTransportFeature,
  helpNowFeature,
];

export function getFeatureBySlug(slug: FeatureSlug): FeatureDefinition | undefined {
  return FEATURE_MODULES.find((feature) => feature.slug === slug);
}
