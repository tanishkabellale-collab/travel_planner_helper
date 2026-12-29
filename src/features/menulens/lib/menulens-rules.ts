import type {
  AllergenCode,
  DietGroup,
  DishEvaluationResult,
  DishIngredientRole,
  EvaluationStatus,
  EvidenceSource,
  HalalEvaluation,
  MenuAllergenExclusion,
  MenuDishDefinition,
  MenuIngredientDefinition,
  MenuItemInput,
  MenuLensCatalogData,
  RuleEvaluationContext,
  RuleFinding,
  UserDietaryPreferences,
} from "../types";

export const ALLERGEN_SAFETY_NOTICE =
  "Menu Lens does not certify food safety or declare dishes allergen-safe. Cross-contact and unlisted ingredients require direct confirmation with restaurant staff.";

export const FSSAI_REFERENCE_DISCLAIMER =
  "Allergen categories use FSSAI packaged-food labelling guidance as a reference (plus sesame and mustard). Packaged-food legal thresholds do not apply directly to restaurant menus.";

export const COMPOSITE_GENERIC_INGREDIENTS = new Set<string>([
  "bread",
  "mixed flour",
  "oil",
  "soy sauce",
]);

const PEANUT_INGREDIENT_SLUGS = new Set<string>(["peanut"]);
const TREE_NUT_INGREDIENT_SLUGS = new Set<string>(["almond", "cashew", "pistachio"]);

const VEGETARIAN_EXCLUDED_GROUPS = new Set<DietGroup>(["meat", "fish", "shellfish", "egg"]);
const VEGAN_EXCLUDED_GROUPS = new Set<DietGroup>([
  "meat",
  "fish",
  "shellfish",
  "egg",
  "dairy",
  "honey",
]);

const STATUS_SEVERITY: Record<EvaluationStatus, number> = {
  Warning: 4,
  Confirm: 3,
  Unknown: 2,
  Likely: 1,
};

function maxStatus(
  statuses: readonly EvaluationStatus[],
  fallback: EvaluationStatus,
): EvaluationStatus {
  let best = fallback;
  let bestWeight = 0;
  for (const s of statuses) {
    const w = STATUS_SEVERITY[s];
    if (w > bestWeight) {
      best = s;
      bestWeight = w;
    }
  }
  return best;
}

interface ObservedIngredientFact {
  ingredient: MenuIngredientDefinition;
  source: EvidenceSource;
  role: DishIngredientRole;
  supportingText: string;
}

function collectIngredientFacts(
  item: MenuItemInput,
  matchedDish: MenuDishDefinition | null,
  context: RuleEvaluationContext,
): ObservedIngredientFact[] {
  const factMap = new Map<string, ObservedIngredientFact>();

  // 1. Collect explicit item_evidence ingredient entries first (preserves stated_on_menu precedence)
  for (const ev of item.evidence) {
    if (ev.ingredientId === null) continue;
    const ing = context.ingredientsById.get(ev.ingredientId);
    if (!ing) continue;

    const existing = factMap.get(`${ing.id}:${ev.source}`);
    if (!existing) {
      factMap.set(`${ing.id}:${ev.source}`, {
        ingredient: ing,
        source: ev.source,
        role: "typical",
        supportingText:
          ev.supportingText ??
          (ev.source === "stated_on_menu"
            ? (item.description ?? item.originalName)
            : "Illustrative recipe reference"),
      });
    }
  }

  // 2. Include curated dish ingredients ONLY when the dish match is explicitly confirmed.
  // Never infer ingredients from an ambiguous/fuzzy or unmatched dish name alone.
  if (matchedDish && item.matchStatus === "confirmed") {
    for (const di of matchedDish.ingredients) {
      const ing = context.ingredientsById.get(di.ingredientId);
      if (!ing) continue;
      const alreadyStated = factMap.has(`${ing.id}:stated_on_menu`);
      if (alreadyStated) continue;

      const key = `${ing.id}:typical_recipe`;
      const existing = factMap.get(key);
      if (!existing || di.role === "optional") {
        factMap.set(key, {
          ingredient: ing,
          source: "typical_recipe",
          role: di.role,
          supportingText:
            di.role === "optional"
              ? `Optional ingredient in ${matchedDish.name} illustrative recipe; not confirmed on menu.`
              : `Typical ingredient in ${matchedDish.name} illustrative recipe; not confirmed on menu.`,
        });
      }
    }
  }

  return Array.from(factMap.values());
}

function matchesAllergenExclusion(
  fact: ObservedIngredientFact,
  exclusion: MenuAllergenExclusion,
): boolean {
  if (exclusion === "peanut") {
    return PEANUT_INGREDIENT_SLUGS.has(fact.ingredient.slug);
  }
  if (exclusion === "tree_nut") {
    return TREE_NUT_INGREDIENT_SLUGS.has(fact.ingredient.slug);
  }
  return fact.ingredient.allergenCodes.includes(exclusion);
}

function evaluateSingleAllergen(
  exclusion: MenuAllergenExclusion,
  facts: readonly ObservedIngredientFact[],
  item: MenuItemInput,
  matchedDish: MenuDishDefinition | null,
  context: RuleEvaluationContext,
): { status: EvaluationStatus; findings: RuleFinding[] } {
  const findings: RuleFinding[] = [];
  const allergenLabel =
    exclusion === "peanut"
      ? "Peanuts"
      : exclusion === "tree_nut"
        ? "Tree nuts"
        : (context.allergensByCode.get(exclusion)?.label ?? exclusion);

  // Sulphite threshold (10 mg/kg) cannot be inferred without packaged lab disclosure.
  if (exclusion === "sulphites") {
    const statedSulphite = facts.find(
      (f) => f.source === "stated_on_menu" && matchesAllergenExclusion(f, "sulphites"),
    );
    if (statedSulphite) {
      findings.push({
        id: `allergen-sulphites-stated-${item.id}`,
        category: "allergen",
        targetCode: "sulphites",
        status: "Warning",
        source: "stated_on_menu",
        ingredientName: statedSulphite.ingredient.name,
        allergenCode: "sulphites",
        supportingText: statedSulphite.supportingText,
        summary: `Stated on menu: ${statedSulphite.ingredient.name} (sulphite source). Concentration is unverified.`,
      });
      return { status: "Warning", findings };
    }

    findings.push({
      id: `allergen-sulphites-unknown-${item.id}`,
      category: "allergen",
      targetCode: "sulphites",
      status: "Unknown",
      source: "unknown",
      ingredientName: null,
      allergenCode: "sulphites",
      supportingText:
        "Unknown sulphite concentration; FSSAI >= 10 mg/kg threshold applies only to packaged food.",
      summary: "Sulphites status is Unknown — concentration cannot be treated as below threshold.",
    });
    return { status: "Unknown", findings };
  }

  // Direct ingredient matches (stated_on_menu vs typical_recipe vs optional)
  const matchingFacts = facts.filter((f) => matchesAllergenExclusion(f, exclusion));
  let hasStatedConflict = false;
  let hasTypicalOrOptionalConflict = false;

  for (const match of matchingFacts) {
    if (match.source === "stated_on_menu") {
      hasStatedConflict = true;
      findings.push({
        id: `allergen-${exclusion}-stated-${match.ingredient.id}`,
        category: "allergen",
        targetCode: exclusion,
        status: "Warning",
        source: "stated_on_menu",
        ingredientName: match.ingredient.name,
        allergenCode:
          exclusion === "peanut" || exclusion === "tree_nut" ? "peanut_tree_nut" : exclusion,
        supportingText: match.supportingText,
        summary: `${allergenLabel} conflict stated on menu via ${match.ingredient.name}.`,
      });
    } else {
      hasTypicalOrOptionalConflict = true;
      const roleNote =
        match.role === "optional" ? "optional recipe ingredient" : "illustrative recipe ingredient";
      findings.push({
        id: `allergen-${exclusion}-typical-${match.ingredient.id}`,
        category: "allergen",
        targetCode: exclusion,
        status: "Confirm",
        source: "typical_recipe",
        ingredientName: match.ingredient.name,
        allergenCode:
          exclusion === "peanut" || exclusion === "tree_nut" ? "peanut_tree_nut" : exclusion,
        supportingText: match.supportingText,
        summary: `Confirm ${allergenLabel.toLowerCase()} with staff: ${match.ingredient.name} is an ${roleNote}.`,
      });
    }
  }

  // Direct allergen-only evidence rows (if item_evidence specifies allergenCode without matching ingredient above)
  const mappedTaxonomyCode: AllergenCode =
    exclusion === "peanut" || exclusion === "tree_nut" ? "peanut_tree_nut" : exclusion;
  for (const ev of item.evidence) {
    if (ev.allergenCode !== mappedTaxonomyCode || ev.source === "unknown") continue;
    // Skip combined peanut_tree_nut evidence row when granular peanut/tree_nut was already resolved by ingredient
    if (
      (exclusion === "peanut" || exclusion === "tree_nut") &&
      facts.some(
        (f) => f.source === ev.source && f.ingredient.allergenCodes.includes("peanut_tree_nut"),
      )
    ) {
      continue;
    }
    if (matchingFacts.some((m) => m.source === ev.source)) continue;

    if (ev.source === "stated_on_menu" && exclusion !== "peanut" && exclusion !== "tree_nut") {
      hasStatedConflict = true;
      findings.push({
        id: `allergen-${exclusion}-ev-stated-${ev.id ?? ev.allergenCode}`,
        category: "allergen",
        targetCode: exclusion,
        status: "Warning",
        source: "stated_on_menu",
        ingredientName: null,
        allergenCode: ev.allergenCode,
        supportingText: ev.supportingText ?? item.description ?? item.originalName,
        summary: `${allergenLabel} evidence stated on menu.`,
      });
    } else {
      hasTypicalOrOptionalConflict = true;
      findings.push({
        id: `allergen-${exclusion}-ev-typical-${ev.id ?? ev.allergenCode}`,
        category: "allergen",
        targetCode: exclusion,
        status: "Confirm",
        source: ev.source,
        ingredientName: null,
        allergenCode: ev.allergenCode,
        supportingText: ev.supportingText ?? "Illustrative allergen cue; confirm with staff.",
        summary: `Confirm ${allergenLabel.toLowerCase()} with staff.`,
      });
    }
  }

  if (hasStatedConflict) {
    return { status: "Warning", findings };
  }
  if (hasTypicalOrOptionalConflict) {
    return { status: "Confirm", findings };
  }

  if (
    item.matchStatus === "unmatched" ||
    (item.matchStatus === "uncertain" && !item.description) ||
    (!item.description && !matchedDish)
  ) {
    findings.push({
      id: `allergen-${exclusion}-unknown-unmatched-${item.id}`,
      category: "allergen",
      targetCode: exclusion,
      status: "Unknown",
      source: "unknown",
      ingredientName: null,
      allergenCode: mappedTaxonomyCode,
      supportingText:
        item.matchStatus === "uncertain"
          ? "Dish match is ambiguous and unconfirmed — no recipe ingredients inferred."
          : "Dish is unmatched and no ingredient description was provided.",
      summary: "Allergen information unavailable — confirm with the restaurant.",
    });
    return { status: "Unknown", findings };
  }

  // No listed match found, but Menu Lens never marks a dish allergen-safe.
  findings.push({
    id: `allergen-${exclusion}-crosscontact-${item.id}`,
    category: "cross_contact",
    targetCode: exclusion,
    status: "Confirm",
    source: "unknown",
    ingredientName: null,
    allergenCode: mappedTaxonomyCode,
    supportingText: "Cross-contact and unlisted ingredients are not established from menu text.",
    summary: `No ${allergenLabel.toLowerCase()} listed in available evidence; confirm cross-contact and kitchen prep with staff.`,
  });

  return { status: "Confirm", findings };
}

function evaluateDietGroups(
  category: "vegetarian" | "vegan" | "jain",
  excludedGroups: ReadonlySet<DietGroup>,
  facts: readonly ObservedIngredientFact[],
  item: MenuItemInput,
  matchedDish: MenuDishDefinition | null,
): { status: EvaluationStatus; findings: RuleFinding[] } {
  const findings: RuleFinding[] = [];
  if (excludedGroups.size === 0) {
    return { status: "Unknown", findings };
  }

  const label =
    category === "vegetarian" ? "Vegetarian" : category === "vegan" ? "Vegan" : "Jain preference";

  const conflicts = facts.filter((f) => excludedGroups.has(f.ingredient.dietGroup));
  let hasStatedConflict = false;
  let hasTypicalConflict = false;

  for (const c of conflicts) {
    if (c.source === "stated_on_menu") {
      hasStatedConflict = true;
      findings.push({
        id: `${category}-stated-${c.ingredient.id}`,
        category,
        targetCode: c.ingredient.dietGroup,
        status: "Warning",
        source: "stated_on_menu",
        ingredientName: c.ingredient.name,
        allergenCode: null,
        supportingText: c.supportingText,
        summary: `${label} conflict stated on menu: contains ${c.ingredient.name} (${c.ingredient.dietGroup}).`,
      });
    } else {
      hasTypicalConflict = true;
      findings.push({
        id: `${category}-typical-${c.ingredient.id}`,
        category,
        targetCode: c.ingredient.dietGroup,
        status: "Confirm",
        source: "typical_recipe",
        ingredientName: c.ingredient.name,
        allergenCode: null,
        supportingText: c.supportingText,
        summary: `Confirm ${label.toLowerCase()} with staff: ${c.ingredient.name} (${c.ingredient.dietGroup}) is in ${c.role === "optional" ? "optional" : "illustrative"} recipe.`,
      });
    }
  }

  if (hasStatedConflict) {
    return { status: "Warning", findings };
  }
  if (hasTypicalConflict) {
    return { status: "Confirm", findings };
  }

  if (item.matchStatus === "unmatched" || facts.length === 0) {
    findings.push({
      id: `${category}-unknown-${item.id}`,
      category,
      targetCode: category,
      status: "Unknown",
      source: "unknown",
      ingredientName: null,
      allergenCode: null,
      supportingText: "No stated or matched dish ingredients available.",
      summary: `${label} suitability is Unknown due to missing ingredient evidence.`,
    });
    return { status: "Unknown", findings };
  }

  const hasStatedFacts = facts.some((f) => f.source === "stated_on_menu");
  const hasComposite = facts.some((f) =>
    COMPOSITE_GENERIC_INGREDIENTS.has(f.ingredient.name.toLowerCase()),
  );

  // Names-only / uncertain match / composite ingredients (e.g. bread for vegan) must not overclaim.
  if (
    item.matchStatus === "uncertain" ||
    !hasStatedFacts ||
    !matchedDish ||
    (category === "vegan" && hasComposite)
  ) {
    findings.push({
      id: `${category}-confirm-${item.id}`,
      category,
      targetCode: category,
      status: "Confirm",
      source: hasStatedFacts ? "unknown" : "typical_recipe",
      ingredientName: null,
      allergenCode: null,
      supportingText: !hasStatedFacts
        ? "Menu gives name only; illustrative recipe has no listed conflict, not proof of dish prep."
        : "Generic/composite ingredients or match uncertainty require kitchen confirmation.",
      summary: `Confirm ${label.toLowerCase()} preparation (cooking fat, bread, or shared oil) with staff.`,
    });
    return { status: "Confirm", findings };
  }

  findings.push({
    id: `${category}-likely-${item.id}`,
    category,
    targetCode: category,
    status: "Likely",
    source: "stated_on_menu",
    ingredientName: null,
    allergenCode: null,
    supportingText: item.description ?? item.originalName,
    summary: `Likely ${label.toLowerCase()} based on stated menu text; confirm kitchen cross-contact with staff.`,
  });
  return { status: "Likely", findings };
}

function evaluateHalal(item: MenuItemInput): HalalEvaluation {
  if (item.halalCertificationStated && item.halalStatement?.trim()) {
    return {
      status: "Confirmed Stated",
      certificationStated: true,
      statement: item.halalStatement.trim(),
      message: `Menu states: "${item.halalStatement.trim()}" (menu claim only, not independently verified).`,
    };
  }

  return {
    status: "Confirm",
    certificationStated: false,
    statement: null,
    message: "Halal certification is not stated on this menu — ask restaurant staff.",
  };
}

export function evaluateMenuItem(
  item: MenuItemInput,
  preferences: UserDietaryPreferences,
  context: RuleEvaluationContext,
): DishEvaluationResult {
  const matchedDish = item.dishId !== null ? (context.dishesById.get(item.dishId) ?? null) : null;
  const facts = collectIngredientFacts(item, matchedDish, context);
  const findings: RuleFinding[] = [];

  // Surface composite/generic ingredient notes transparently
  for (const fact of facts) {
    if (COMPOSITE_GENERIC_INGREDIENTS.has(fact.ingredient.name.toLowerCase())) {
      findings.push({
        id: `composite-${fact.ingredient.id}-${fact.source}`,
        category: "composite",
        targetCode: fact.ingredient.slug,
        status: "Confirm",
        source: fact.source,
        ingredientName: fact.ingredient.name,
        allergenCode: null,
        supportingText: fact.supportingText,
        summary: `Composite/generic ingredient (${fact.ingredient.name}) may include unlisted additives or shared cooking fat.`,
      });
    }
  }

  const dietaryStatus: DishEvaluationResult["dietaryStatus"] = {};
  const outcomeCandidates: EvaluationStatus[] = [];

  if (preferences.vegetarian) {
    const veg = evaluateDietGroups(
      "vegetarian",
      new Set(
        context.dietRulesByCode.get("vegetarian")?.groupsExcluded ?? VEGETARIAN_EXCLUDED_GROUPS,
      ),
      facts,
      item,
      matchedDish,
    );
    dietaryStatus.vegetarian = veg.status;
    outcomeCandidates.push(veg.status);
    findings.push(...veg.findings);
  }

  if (preferences.vegan) {
    const vegan = evaluateDietGroups(
      "vegan",
      new Set(context.dietRulesByCode.get("vegan")?.groupsExcluded ?? VEGAN_EXCLUDED_GROUPS),
      facts,
      item,
      matchedDish,
    );
    dietaryStatus.vegan = vegan.status;
    outcomeCandidates.push(vegan.status);
    findings.push(...vegan.findings);
  }

  if (preferences.jainExclusions.length > 0) {
    const jain = evaluateDietGroups(
      "jain",
      new Set<DietGroup>(preferences.jainExclusions),
      facts,
      item,
      matchedDish,
    );
    dietaryStatus.jain = jain.status;
    outcomeCandidates.push(jain.status);
    findings.push(...jain.findings);
  }

  const allergenStatuses: Record<string, EvaluationStatus> = {};
  for (const exclusion of preferences.allergenExclusions) {
    const result = evaluateSingleAllergen(exclusion, facts, item, matchedDish, context);
    allergenStatuses[exclusion] = result.status;
    outcomeCandidates.push(result.status);
    findings.push(...result.findings);
  }

  const halal = evaluateHalal(item);
  if (preferences.checkHalalStatement && !halal.certificationStated) {
    outcomeCandidates.push("Confirm");
    findings.push({
      id: `halal-unstated-${item.id}`,
      category: "halal",
      targetCode: "halal",
      status: "Confirm",
      source: "unknown",
      ingredientName: null,
      allergenCode: null,
      supportingText: "No halal certification statement found on menu item.",
      summary: halal.message,
    });
  }

  const fallbackOverall: EvaluationStatus =
    item.matchStatus === "unmatched"
      ? "Unknown"
      : item.matchStatus === "uncertain" || !item.description
        ? "Confirm"
        : "Likely";

  const overallStatus = maxStatus(outcomeCandidates, fallbackOverall);

  const provenance = item.evidence.some((e) => e.source === "stated_on_menu")
    ? "simulated"
    : matchedDish
      ? "simulated"
      : "unknown";

  return {
    itemId: item.id,
    originalName: item.originalName,
    translatedName: matchedDish ? matchedDish.name : null,
    priceInr: item.priceInr,
    matchStatus: item.matchStatus,
    matchedDish,
    overallStatus,
    dietaryStatus,
    allergenStatuses,
    halal,
    spiceEstimate: {
      level: matchedDish?.spiceEstimate ?? null,
      note: matchedDish
        ? "Estimated from illustrative recipe tags only — actual spice varies by kitchen."
        : "Spice level unknown (no curated dish match).",
    },
    findings,
    allergenSafetyNotice: ALLERGEN_SAFETY_NOTICE,
    fssaiReferenceDisclaimer: FSSAI_REFERENCE_DISCLAIMER,
    provenance,
    source: "menu_lens_fictional_demo",
    notes: "Fictional demo menu & illustrative recipes; not food-safety certified.",
  };
}

export function buildRuleEvaluationContext(catalog: MenuLensCatalogData): RuleEvaluationContext {
  return {
    allergensByCode: new Map(catalog.allergens.map((a) => [a.code, a])),
    ingredientsById: new Map(catalog.ingredients.map((i) => [i.id, i])),
    dishesById: new Map(catalog.dishes.map((d) => [d.id, d])),
    dietRulesByCode: new Map(catalog.dietRules.map((r) => [r.code, r])),
  };
}
