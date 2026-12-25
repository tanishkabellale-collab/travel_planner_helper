import type {
  AllergenCode,
  DietGroup,
  DietRuleDefinition,
  DietRuleRow,
  DishIngredientEntry,
  DishIngredientRole,
  EvidenceSource,
  ItemEvidenceEntry,
  ItemEvidenceRow,
  MenuAllergenDefinition,
  MenuAllergenRow,
  MenuDefinition,
  MenuDishDefinition,
  MenuDishIngredientRow,
  MenuDishRow,
  MenuIngredientAllergenRow,
  MenuIngredientDefinition,
  MenuIngredientRow,
  MenuItemInput,
  MenuItemRow,
  MenuLensCatalogData,
  MenuLensDataSource,
  MenuMatchStatus,
  MenuRow,
  SpiceEstimate,
  StaffPhraseEntry,
  StaffPhraseReviewStatus,
  StaffPhraseRow,
} from "@/features/menulens/types";
import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface PostgrestErrorLike {
  code?: string;
  message?: string;
}

export function mapMenuLensSupabaseError(error: PostgrestErrorLike, context: string): AppError {
  const code = error.code ?? "";
  const message = error.message?.toLowerCase() ?? "";

  if (
    code === "42P01" ||
    code === "PGRST205" ||
    message.includes("could not find the table") ||
    message.includes("relation")
  ) {
    return new AppError({
      code: "CONFIGURATION_ERROR",
      message:
        "Menu Lens database tables are not initialized yet. Apply Migration 006 and seed_menulens.sql in Supabase.",
      status: 503,
      expose: true,
      cause: error,
    });
  }

  if (code === "42501" || message.includes("permission denied")) {
    return new AppError({
      code: "FORBIDDEN",
      message: "Access to Menu Lens records is restricted by database security policy.",
      status: 403,
      expose: true,
      cause: error,
    });
  }

  return new AppError({
    code: "EXTERNAL_SERVICE_ERROR",
    message: `Unable to load ${context} from the database right now. Please try again.`,
    status: 503,
    expose: true,
    cause: error,
  });
}

function toNullablePrice(raw: number | string | null): number | null {
  if (raw === null || raw === undefined || raw === "") {
    return null;
  }
  const parsed = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function hydrateMenuLensCatalog(rows: {
  allergens: readonly MenuAllergenRow[];
  ingredients: readonly MenuIngredientRow[];
  ingredientAllergens: readonly MenuIngredientAllergenRow[];
  dishes: readonly MenuDishRow[];
  dishIngredients: readonly MenuDishIngredientRow[];
  menus: readonly MenuRow[];
  menuItems: readonly MenuItemRow[];
  itemEvidence: readonly ItemEvidenceRow[];
  staffPhrases: readonly StaffPhraseRow[];
  dietRules: readonly DietRuleRow[];
}): MenuLensCatalogData {
  const allergens: MenuAllergenDefinition[] = rows.allergens.map((row) => ({
    code: row.code as AllergenCode,
    label: row.label,
    taxonomy: row.taxonomy === "app_addition" ? "app_addition" : "fssai_reference",
  }));

  const allergenCodesByIngredient = new Map<number, AllergenCode[]>();
  for (const link of rows.ingredientAllergens) {
    const list = allergenCodesByIngredient.get(link.ingredient_id) ?? [];
    list.push(link.allergen_code as AllergenCode);
    allergenCodesByIngredient.set(link.ingredient_id, list);
  }

  const ingredients: MenuIngredientDefinition[] = rows.ingredients.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    dietGroup: row.diet_group as DietGroup,
    allergenCodes: allergenCodesByIngredient.get(row.id) ?? [],
  }));

  const dishIngredientsByDish = new Map<number, DishIngredientEntry[]>();
  for (const link of rows.dishIngredients) {
    const list = dishIngredientsByDish.get(link.dish_id) ?? [];
    list.push({
      ingredientId: link.ingredient_id,
      role: link.role === "optional" ? "optional" : ("typical" as DishIngredientRole),
    });
    dishIngredientsByDish.set(link.dish_id, list);
  }

  const dishes: MenuDishDefinition[] = rows.dishes.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameMr: row.name_mr,
    description: row.description,
    region: row.region,
    spiceEstimate: row.spice_estimate as SpiceEstimate,
    ingredients: dishIngredientsByDish.get(row.id) ?? [],
  }));

  const menus: MenuDefinition[] = rows.menus.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    scenario: row.scenario,
    fictional: row.fictional,
  }));

  const evidenceByItem = new Map<number, ItemEvidenceEntry[]>();
  for (const ev of rows.itemEvidence) {
    const list = evidenceByItem.get(ev.item_id) ?? [];
    list.push({
      id: ev.id,
      itemId: ev.item_id,
      ingredientId: ev.ingredient_id,
      allergenCode: ev.allergen_code as AllergenCode | null,
      source: ev.source as EvidenceSource,
      supportingText: ev.supporting_text,
    });
    evidenceByItem.set(ev.item_id, list);
  }

  const menuItems: MenuItemInput[] = rows.menuItems.map((row) => ({
    id: row.id,
    menuId: row.menu_id,
    dishId: row.dish_id,
    originalName: row.original_name,
    description: row.description,
    priceInr: toNullablePrice(row.price_inr),
    menuLanguage:
      row.menu_language === "mr" || row.menu_language === "hi" ? row.menu_language : "en",
    matchStatus: (row.match_status === "confirmed" || row.match_status === "uncertain"
      ? row.match_status
      : "unmatched") as MenuMatchStatus,
    halalStatement: row.halal_statement,
    halalCertificationStated: Boolean(row.halal_certification_stated),
    evidence: evidenceByItem.get(row.id) ?? [],
  }));

  const staffPhrases: StaffPhraseEntry[] = rows.staffPhrases.map((row) => ({
    id: row.id,
    english: row.english,
    hindi: row.hindi,
    marathi: row.marathi,
    reviewStatus: (row.review_status === "approved" || row.review_status === "rejected"
      ? row.review_status
      : "pending") as StaffPhraseReviewStatus,
  }));

  const dietRules: DietRuleDefinition[] = rows.dietRules.map((row) => ({
    code: row.code as DietRuleDefinition["code"],
    description: row.description,
    groupsExcluded: (row.groups_excluded ?? []) as DietGroup[],
  }));

  return {
    allergens,
    ingredients,
    dishes,
    menus,
    menuItems,
    staffPhrases,
    dietRules,
  };
}

export { buildRuleEvaluationContext } from "@/features/menulens/lib/menulens-rules";

export type SupabaseClientFactory = typeof createSupabaseServerClient;

export class SupabaseMenuLensDataSource implements MenuLensDataSource {
  private readonly getClient: SupabaseClientFactory;

  constructor(getClient: SupabaseClientFactory = createSupabaseServerClient) {
    this.getClient = getClient;
  }

  async getCatalog(): Promise<MenuLensCatalogData> {
    const supabase = await this.getClient();
    if (!supabase) {
      throw new AppError({
        code: "CONFIGURATION_ERROR",
        message:
          "Menu Lens database is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
        status: 503,
        expose: true,
      });
    }

    const [
      allergensRes,
      ingredientsRes,
      ingredientAllergensRes,
      dishesRes,
      dishIngredientsRes,
      menusRes,
      menuItemsRes,
      itemEvidenceRes,
      staffPhrasesRes,
      dietRulesRes,
    ] = await Promise.all([
      supabase
        .from("menulens_allergens")
        .select("code, label, taxonomy")
        .eq("is_published", true)
        .order("code", { ascending: true }),
      supabase
        .from("menulens_ingredients")
        .select("id, slug, name, diet_group")
        .eq("is_published", true)
        .order("id", { ascending: true }),
      supabase
        .from("menulens_ingredient_allergens")
        .select("ingredient_id, allergen_code")
        .eq("is_published", true),
      supabase
        .from("menulens_dishes")
        .select("id, slug, name, name_mr, description, region, spice_estimate")
        .eq("is_published", true)
        .order("id", { ascending: true }),
      supabase
        .from("menulens_dish_ingredients")
        .select("dish_id, ingredient_id, role")
        .eq("is_published", true),
      supabase
        .from("menulens_menus")
        .select("id, slug, name, scenario, fictional")
        .eq("is_published", true)
        .order("id", { ascending: true }),
      supabase
        .from("menulens_menu_items")
        .select(
          "id, menu_id, dish_id, original_name, description, price_inr, menu_language, match_status, halal_statement, halal_certification_stated",
        )
        .eq("is_published", true)
        .order("id", { ascending: true }),
      supabase
        .from("menulens_item_evidence")
        .select("id, item_id, ingredient_id, allergen_code, source, supporting_text")
        .eq("is_published", true)
        .order("id", { ascending: true }),
      supabase
        .from("menulens_staff_phrases")
        .select("id, english, hindi, marathi, review_status")
        .eq("is_published", true)
        .order("id", { ascending: true }),
      supabase
        .from("menulens_diet_rules")
        .select("code, description, groups_excluded")
        .eq("is_published", true),
    ]);

    if (allergensRes.error) throw mapMenuLensSupabaseError(allergensRes.error, "allergens");
    if (ingredientsRes.error) throw mapMenuLensSupabaseError(ingredientsRes.error, "ingredients");
    if (ingredientAllergensRes.error) {
      throw mapMenuLensSupabaseError(ingredientAllergensRes.error, "ingredient allergens");
    }
    if (dishesRes.error) throw mapMenuLensSupabaseError(dishesRes.error, "dishes");
    if (dishIngredientsRes.error) {
      throw mapMenuLensSupabaseError(dishIngredientsRes.error, "dish ingredients");
    }
    if (menusRes.error) throw mapMenuLensSupabaseError(menusRes.error, "demo menus");
    if (menuItemsRes.error) throw mapMenuLensSupabaseError(menuItemsRes.error, "menu items");
    if (itemEvidenceRes.error) {
      throw mapMenuLensSupabaseError(itemEvidenceRes.error, "item evidence");
    }
    if (staffPhrasesRes.error) {
      throw mapMenuLensSupabaseError(staffPhrasesRes.error, "staff phrases");
    }
    if (dietRulesRes.error) throw mapMenuLensSupabaseError(dietRulesRes.error, "diet rules");

    return hydrateMenuLensCatalog({
      allergens: (allergensRes.data ?? []) as MenuAllergenRow[],
      ingredients: (ingredientsRes.data ?? []) as MenuIngredientRow[],
      ingredientAllergens: (ingredientAllergensRes.data ?? []) as MenuIngredientAllergenRow[],
      dishes: (dishesRes.data ?? []) as MenuDishRow[],
      dishIngredients: (dishIngredientsRes.data ?? []) as MenuDishIngredientRow[],
      menus: (menusRes.data ?? []) as MenuRow[],
      menuItems: (menuItemsRes.data ?? []) as MenuItemRow[],
      itemEvidence: (itemEvidenceRes.data ?? []) as ItemEvidenceRow[],
      staffPhrases: (staffPhrasesRes.data ?? []) as StaffPhraseRow[],
      dietRules: (dietRulesRes.data ?? []) as DietRuleRow[],
    });
  }

  async getMenuItemsByMenuSlug(slug: string): Promise<{
    menu: MenuDefinition;
    items: readonly MenuItemInput[];
  } | null> {
    const cleanSlug = slug.trim().toLowerCase();
    const catalog = await this.getCatalog();
    const menu = catalog.menus.find((m) => m.slug === cleanSlug);
    if (!menu) return null;
    return {
      menu,
      items: catalog.menuItems.filter((item) => item.menuId === menu.id),
    };
  }
}

const defaultMenuLensDataSource: MenuLensDataSource = new SupabaseMenuLensDataSource();

export function getMenuLensDataSource(): MenuLensDataSource {
  return defaultMenuLensDataSource;
}
