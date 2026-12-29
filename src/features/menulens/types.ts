import type { ProvenanceMetadata } from "@/types";

export type AllergenCode =
  | "gluten_cereals"
  | "crustaceans"
  | "milk"
  | "egg"
  | "fish"
  | "peanut_tree_nut"
  | "soy"
  | "sulphites"
  | "sesame"
  | "mustard";

/**
 * Granular exclusions let travelers specify peanut vs tree nut independently,
 * alongside the 10 taxonomy allergen codes.
 */
export type MenuAllergenExclusion = AllergenCode | "peanut" | "tree_nut";

export type DietGroup =
  | "plant_or_other"
  | "dairy"
  | "meat"
  | "fish"
  | "shellfish"
  | "egg"
  | "honey"
  | "onion"
  | "garlic"
  | "root_vegetable";

export type JainExclusionGroup = "onion" | "garlic" | "root_vegetable";

export type EvidenceSource = "stated_on_menu" | "typical_recipe" | "unknown";

/**
 * Deterministic rule outcomes. Never includes an "allergen-safe" state.
 */
export type EvaluationStatus = "Warning" | "Confirm" | "Likely" | "Unknown";

export type DishIngredientRole = "typical" | "optional";

export type MenuMatchStatus = "confirmed" | "uncertain" | "unmatched";

export type StaffPhraseReviewStatus = "pending" | "approved" | "rejected";

export type SpiceEstimate = "mild" | "mild-medium" | "medium" | "medium-hot" | "hot";

export interface MenuAllergenDefinition {
  code: AllergenCode;
  label: string;
  taxonomy: "fssai_reference" | "app_addition";
}

export interface MenuIngredientDefinition {
  id: number;
  slug: string;
  name: string;
  dietGroup: DietGroup;
  allergenCodes: readonly AllergenCode[];
  isCompositeGeneric?: boolean;
}

export interface DishIngredientEntry {
  ingredientId: number;
  role: DishIngredientRole;
}

export interface MenuDishDefinition {
  id: number;
  slug: string;
  name: string;
  nameMr: string;
  description: string;
  region: string;
  spiceEstimate: SpiceEstimate;
  ingredients: readonly DishIngredientEntry[];
}

export interface MenuDefinition {
  id: number;
  slug: string;
  name: string;
  scenario: string;
  fictional: boolean;
}

export interface ItemEvidenceEntry {
  id?: number;
  itemId: number;
  ingredientId: number | null;
  allergenCode: AllergenCode | null;
  source: EvidenceSource;
  supportingText: string | null;
}

export interface MenuItemInput {
  id: number;
  menuId?: number;
  dishId: number | null;
  originalName: string;
  description: string | null;
  priceInr: number | null;
  menuLanguage: "en" | "mr" | "hi";
  matchStatus: MenuMatchStatus;
  halalStatement: string | null;
  halalCertificationStated: boolean;
  evidence: readonly ItemEvidenceEntry[];
}

export interface DietRuleDefinition {
  code: "vegetarian" | "vegan" | "jain_custom";
  description: string;
  groupsExcluded: readonly DietGroup[];
}

export interface StaffPhraseEntry {
  id: number;
  english: string;
  hindi: string;
  marathi: string;
  reviewStatus: StaffPhraseReviewStatus;
}

export interface UserDietaryPreferences {
  vegetarian: boolean;
  vegan: boolean;
  jainExclusions: readonly JainExclusionGroup[];
  checkHalalStatement: boolean;
  allergenExclusions: readonly MenuAllergenExclusion[];
}

export interface RuleFinding {
  id: string;
  category: "allergen" | "vegetarian" | "vegan" | "jain" | "halal" | "cross_contact" | "composite";
  targetCode: string;
  status: EvaluationStatus;
  source: EvidenceSource;
  ingredientName: string | null;
  allergenCode: AllergenCode | null;
  supportingText: string;
  summary: string;
}

export interface RuleEvaluationContext {
  allergensByCode: ReadonlyMap<AllergenCode, MenuAllergenDefinition>;
  ingredientsById: ReadonlyMap<number, MenuIngredientDefinition>;
  dishesById: ReadonlyMap<number, MenuDishDefinition>;
  dietRulesByCode: ReadonlyMap<string, DietRuleDefinition>;
}

export interface HalalEvaluation {
  status: "Confirmed Stated" | "Confirm";
  certificationStated: boolean;
  statement: string | null;
  message: string;
}

export interface DishEvaluationResult extends ProvenanceMetadata {
  itemId: number;
  originalName: string;
  translatedName: string | null;
  priceInr: number | null;
  matchStatus: MenuMatchStatus;
  matchedDish: MenuDishDefinition | null;
  overallStatus: EvaluationStatus;
  dietaryStatus: {
    vegetarian?: EvaluationStatus;
    vegan?: EvaluationStatus;
    jain?: EvaluationStatus;
  };
  allergenStatuses: Readonly<Record<string, EvaluationStatus>>;
  halal: HalalEvaluation;
  spiceEstimate: {
    level: SpiceEstimate | null;
    note: string;
  };
  findings: readonly RuleFinding[];
  allergenSafetyNotice: string;
  fssaiReferenceDisclaimer: string;
}

export interface PriceParseResult {
  priceInr: number | null;
  rawMatchedText: string | null;
  isUnknown: boolean;
}

export type DishMatchConfidenceTier = "confident" | "ambiguous" | "unmatched";

export interface DishMatchCandidateSummary {
  dishId: number;
  name: string;
  nameMr: string;
  score: number;
  matchedField: "name_en" | "name_mr" | "alias";
}

export interface DishMatchResult {
  dish: MenuDishDefinition | null;
  matchStatus: MenuMatchStatus;
  confidence: number;
  confidenceTier?: DishMatchConfidenceTier;
  candidates?: readonly DishMatchCandidateSummary[];
  matchedVia: "exact_name" | "exact_marathi" | "alias" | "fuzzy_token" | "ngram_tfidf" | "none";
}

export interface MenuAllergenRow {
  code: string;
  label: string;
  taxonomy: string;
}

export interface MenuIngredientRow {
  id: number;
  slug: string;
  name: string;
  diet_group: string;
}

export interface MenuIngredientAllergenRow {
  ingredient_id: number;
  allergen_code: string;
}

export interface MenuDishRow {
  id: number;
  slug: string;
  name: string;
  name_mr: string;
  description: string;
  region: string;
  spice_estimate: string;
}

export interface MenuDishIngredientRow {
  dish_id: number;
  ingredient_id: number;
  role: string;
}

export interface MenuRow {
  id: number;
  slug: string;
  name: string;
  scenario: string;
  fictional: boolean;
}

export interface MenuItemRow {
  id: number;
  menu_id: number;
  dish_id: number | null;
  original_name: string;
  description: string | null;
  price_inr: number | string | null;
  menu_language: string;
  match_status: string;
  halal_statement: string | null;
  halal_certification_stated: boolean;
}

export interface ItemEvidenceRow {
  id: number;
  item_id: number;
  ingredient_id: number | null;
  allergen_code: string | null;
  source: string;
  supporting_text: string | null;
}

export interface StaffPhraseRow {
  id: number;
  english: string;
  hindi: string;
  marathi: string;
  review_status: string;
}

export interface DietRuleRow {
  code: string;
  description: string;
  groups_excluded: string[] | null;
}

export interface MenuLensCatalogData {
  allergens: readonly MenuAllergenDefinition[];
  ingredients: readonly MenuIngredientDefinition[];
  dishes: readonly MenuDishDefinition[];
  menus: readonly MenuDefinition[];
  menuItems: readonly MenuItemInput[];
  staffPhrases: readonly StaffPhraseEntry[];
  dietRules: readonly DietRuleDefinition[];
}

export interface MenuLensDataSource {
  getCatalog(): Promise<MenuLensCatalogData>;
  getMenuItemsByMenuSlug(slug: string): Promise<{
    menu: MenuDefinition;
    items: readonly MenuItemInput[];
  } | null>;
}

export type ExtractionSourceMode = "local_tesseract" | "server_vision" | "manual_text";

export interface ExtractedMenuCandidate {
  id: string;
  rawExtractedText: string;
  originalName: string;
  description: string;
  priceInr: number | null;
  menuLanguage: "en" | "mr" | "hi";
  matchedDishId: number | null;
  matchedDishName: string | null;
  matchStatus: MenuMatchStatus;
  confidence: number;
  candidateSuggestions?: readonly DishMatchCandidateSummary[];
  halalStatement: string | null;
  halalCertificationStated: boolean;
  reviewedByUser: boolean;
}

export interface OcrProgressState {
  status: "idle" | "loading_worker" | "recognizing" | "done" | "error";
  progressPercent: number;
  message: string;
}

export interface VisionExtractionResult {
  items: readonly ExtractedMenuCandidate[];
  rawText: string;
  provider: ExtractionSourceMode;
  warnings: readonly string[];
}

export type TranslationLanguage = "en" | "hi" | "mr";

export type TranslationSource =
  "curated_dish" | "curated_glossary" | "machine_translation" | "untranslated";

export interface MenuTranslationResult {
  originalText: string;
  translatedText: string | null;
  targetLanguage: TranslationLanguage;
  source: TranslationSource;
  isCurated: boolean;
  reviewStatus: "curated_demo" | "pending_review" | "unreviewed_machine";
  disclaimer: string;
  matchedTerms: readonly string[];
}

export interface OfflineCachedCatalog {
  version: number;
  cachedAt: string;
  expiresAt: string;
  catalog: MenuLensCatalogData;
}

export interface OfflineCatalogLookupResult {
  status: "hit" | "stale" | "missing" | "unavailable";
  cachedAt: string | null;
  expiresAt: string | null;
  isStale: boolean;
  catalog: MenuLensCatalogData | null;
  message: string;
}

export interface MenuAnalysisStub extends ProvenanceMetadata {
  id: string;
}
