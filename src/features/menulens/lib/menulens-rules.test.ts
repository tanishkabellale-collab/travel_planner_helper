import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import type {
  AllergenCode,
  DietGroup,
  DietRuleDefinition,
  DishIngredientEntry,
  EvidenceSource,
  ItemEvidenceEntry,
  MenuAllergenDefinition,
  MenuDishDefinition,
  MenuIngredientDefinition,
  MenuItemInput,
  MenuMatchStatus,
  RuleEvaluationContext,
  SpiceEstimate,
  UserDietaryPreferences,
} from "../types";
import { matchMenuItemToDish, sanitizeMenuText } from "./menulens-matching";
import { formatMenuPriceInr, parseMenuLinePriceInr } from "./menulens-pricing";
import { evaluateMenuItem } from "./menulens-rules";

function parseSqlTuple(line: string): Array<string | number | boolean | null> {
  const trimmed = line.trim().replace(/[;,]+$/, "");
  const inner = trimmed.slice(1, -1);
  const fields: Array<string | number | boolean | null> = [];
  let i = 0;

  while (i < inner.length) {
    while (i < inner.length && /\s/.test(inner[i] ?? "")) i++;
    if (inner[i] === "'") {
      i++;
      let str = "";
      while (i < inner.length) {
        if (inner[i] === "'") {
          if (inner[i + 1] === "'") {
            str += "'";
            i += 2;
          } else {
            i++;
            break;
          }
        } else {
          str += inner[i++];
        }
      }
      fields.push(str);
    } else if (inner.slice(i, i + 6) === "array[") {
      const endBracket = inner.indexOf("]", i);
      const rawArr = inner.slice(i + 6, endBracket);
      i = endBracket + 1;
      while (i < inner.length && inner[i] !== ",") i++;
      fields.push(rawArr);
    } else {
      let token = "";
      while (i < inner.length && inner[i] !== ",") {
        token += inner[i++];
      }
      token = token.trim();
      if (token === "null") fields.push(null);
      else if (token === "true") fields.push(true);
      else if (token === "false") fields.push(false);
      else if (/^-?\d+(\.\d+)?$/.test(token)) fields.push(Number(token));
      else fields.push(token);
    }
    while (i < inner.length && (/\s/.test(inner[i] ?? "") || inner[i] === ",")) {
      if (inner[i] === ",") {
        i++;
        break;
      }
      i++;
    }
  }
  return fields;
}

function extractRows(seedSql: string, tableName: string) {
  const lines = seedSql.split(/\r?\n/);
  const marker = `insert into public.${tableName} `;
  let inBlock = false;
  let passedValues = false;
  const rows: Array<Array<string | number | boolean | null>> = [];

  for (const line of lines) {
    if (!inBlock) {
      if (line.startsWith(marker)) {
        inBlock = true;
      }
      continue;
    }
    if (!passedValues) {
      if (line.trim() === "values") passedValues = true;
      continue;
    }
    const trimmed = line.trim();
    if (!trimmed.startsWith("(")) break;
    rows.push(parseSqlTuple(trimmed));
    if (trimmed.endsWith(";")) break;
  }
  return rows;
}

function loadSeededFixtures(): {
  context: RuleEvaluationContext;
  menuItems: MenuItemInput[];
  dishes: MenuDishDefinition[];
} {
  const seedPath = resolve(process.cwd(), "supabase/seed_menulens.sql");
  const seedSql = readFileSync(seedPath, "utf8");

  const allergensByCode = new Map<AllergenCode, MenuAllergenDefinition>();
  for (const row of extractRows(seedSql, "menulens_allergens")) {
    const code = String(row[0]) as AllergenCode;
    allergensByCode.set(code, {
      code,
      label: String(row[1]),
      taxonomy: String(row[2]) as "fssai_reference" | "app_addition",
    });
  }

  const allergenLinksByIng = new Map<number, AllergenCode[]>();
  for (const row of extractRows(seedSql, "menulens_ingredient_allergens")) {
    const ingId = Number(row[0]);
    const code = String(row[1]) as AllergenCode;
    const list = allergenLinksByIng.get(ingId) ?? [];
    list.push(code);
    allergenLinksByIng.set(ingId, list);
  }

  const ingredientsById = new Map<number, MenuIngredientDefinition>();
  for (const row of extractRows(seedSql, "menulens_ingredients")) {
    const id = Number(row[0]);
    ingredientsById.set(id, {
      id,
      slug: String(row[1]),
      name: String(row[2]),
      dietGroup: String(row[3]) as DietGroup,
      allergenCodes: allergenLinksByIng.get(id) ?? [],
    });
  }

  const dishIngsByDish = new Map<number, DishIngredientEntry[]>();
  for (const row of extractRows(seedSql, "menulens_dish_ingredients")) {
    const dishId = Number(row[0]);
    const list = dishIngsByDish.get(dishId) ?? [];
    list.push({
      ingredientId: Number(row[1]),
      role: String(row[2]) as "typical" | "optional",
    });
    dishIngsByDish.set(dishId, list);
  }

  const dishesById = new Map<number, MenuDishDefinition>();
  const dishes: MenuDishDefinition[] = [];
  for (const row of extractRows(seedSql, "menulens_dishes")) {
    const id = Number(row[0]);
    const dish: MenuDishDefinition = {
      id,
      slug: String(row[1]),
      name: String(row[2]),
      nameMr: String(row[3]),
      description: String(row[4]),
      region: String(row[5]),
      spiceEstimate: String(row[6]) as SpiceEstimate,
      ingredients: dishIngsByDish.get(id) ?? [],
    };
    dishesById.set(id, dish);
    dishes.push(dish);
  }

  const evidenceByItem = new Map<number, ItemEvidenceEntry[]>();
  for (const row of extractRows(seedSql, "menulens_item_evidence")) {
    const itemId = Number(row[1]);
    const list = evidenceByItem.get(itemId) ?? [];
    list.push({
      id: Number(row[0]),
      itemId,
      ingredientId: row[2] === null ? null : Number(row[2]),
      allergenCode: row[3] === null ? null : (String(row[3]) as AllergenCode),
      source: String(row[4]) as EvidenceSource,
      supportingText: row[5] === null ? null : String(row[5]),
    });
    evidenceByItem.set(itemId, list);
  }

  const menuItems: MenuItemInput[] = extractRows(seedSql, "menulens_menu_items").map((row) => {
    const id = Number(row[0]);
    return {
      id,
      menuId: Number(row[1]),
      dishId: row[2] === null ? null : Number(row[2]),
      originalName: String(row[3]),
      description: row[4] === null ? null : String(row[4]),
      priceInr: row[5] === null ? null : Number(row[5]),
      menuLanguage: String(row[6]) as "en" | "mr" | "hi",
      matchStatus: String(row[7]) as MenuMatchStatus,
      halalStatement: row[8] === null ? null : String(row[8]),
      halalCertificationStated: Boolean(row[9]),
      evidence: evidenceByItem.get(id) ?? [],
    };
  });

  const dietRulesByCode = new Map<string, DietRuleDefinition>();
  for (const row of extractRows(seedSql, "menulens_diet_rules")) {
    const code = String(row[0]) as "vegetarian" | "vegan" | "jain_custom";
    const rawGroups = String(row[2] ?? "")
      .replaceAll("'", "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean) as DietGroup[];
    dietRulesByCode.set(code, {
      code,
      description: String(row[1]),
      groupsExcluded: rawGroups,
    });
  }

  return {
    context: {
      allergensByCode,
      ingredientsById,
      dishesById,
      dietRulesByCode,
    },
    menuItems,
    dishes,
  };
}

const { context, menuItems, dishes } = loadSeededFixtures();

const defaultPrefs: UserDietaryPreferences = {
  vegetarian: false,
  vegan: false,
  jainExclusions: [],
  checkHalalStatement: false,
  allergenExclusions: [],
};

describe("MenuLens Phase 2: Dataset & Deterministic Rules", () => {
  it("loads exact Menu Lens dataset fixtures (50 dishes, 15 items, 55 ingredients)", () => {
    assert.equal(dishes.length, 50);
    assert.equal(menuItems.length, 15);
    assert.equal(context.ingredientsById.size, 55);
    assert.equal(context.allergensByCode.size, 10);
  });

  it("Menu A: detects stated_on_menu allergen & dietary conflicts with supporting text", () => {
    const pavBhaji = menuItems.find((i) => i.id === 1);
    const ghavan = menuItems.find((i) => i.id === 3);
    assert.ok(pavBhaji);
    assert.ok(ghavan);

    const pavEval = evaluateMenuItem(
      pavBhaji,
      {
        ...defaultPrefs,
        vegan: true,
        allergenExclusions: ["gluten_cereals", "milk"],
      },
      context,
    );
    assert.equal(pavEval.overallStatus, "Warning");
    assert.equal(pavEval.allergenStatuses.gluten_cereals, "Warning");
    assert.equal(pavEval.allergenStatuses.milk, "Warning");
    assert.equal(pavEval.dietaryStatus.vegan, "Warning");

    const glutenFinding = pavEval.findings.find(
      (f) => f.category === "allergen" && f.targetCode === "gluten_cereals",
    );
    assert.equal(glutenFinding?.source, "stated_on_menu");
    assert.match(glutenFinding?.supportingText ?? "", /wheat bread/i);

    const ghavanVeg = evaluateMenuItem(ghavan, { ...defaultPrefs, vegetarian: true }, context);
    assert.equal(ghavanVeg.dietaryStatus.vegetarian, "Likely");
  });

  it("Menu B (names-only): surfaces Confirm / uncertainty rather than Warning or safe claims", () => {
    const sabudana = menuItems.find((i) => i.id === 8);
    assert.ok(sabudana);
    assert.equal(sabudana.description, null);

    const result = evaluateMenuItem(
      sabudana,
      {
        ...defaultPrefs,
        vegan: true,
        allergenExclusions: ["peanut", "milk"],
      },
      context,
    );
    assert.equal(result.allergenStatuses.peanut, "Confirm");
    assert.equal(result.allergenStatuses.milk, "Confirm");
    assert.equal(result.dietaryStatus.vegan, "Confirm");
    assert.ok(result.findings.some((f) => f.source === "typical_recipe"));
    assert.equal(
      result.findings.some((f) => f.source === "stated_on_menu"),
      false,
    );
  });

  it("Menu C (Marathi): traces stated Marathi peanut & mustard conflicts for कांदे पोहे", () => {
    const kandePohe = menuItems.find((i) => i.id === 11);
    const varanBhat = menuItems.find((i) => i.id === 12);
    assert.ok(kandePohe);
    assert.ok(varanBhat);

    const poheEval = evaluateMenuItem(
      kandePohe,
      {
        ...defaultPrefs,
        allergenExclusions: ["peanut", "mustard"],
      },
      context,
    );
    assert.equal(poheEval.translatedName, "Kanda Pohe");
    assert.equal(poheEval.allergenStatuses.peanut, "Warning");
    assert.equal(poheEval.allergenStatuses.mustard, "Warning");
    const peanutFinding = poheEval.findings.find((f) => f.targetCode === "peanut");
    assert.equal(peanutFinding?.source, "stated_on_menu");
    assert.match(peanutFinding?.supportingText ?? "", /शेंगदाणे/);

    const varanVegan = evaluateMenuItem(varanBhat, { ...defaultPrefs, vegan: true }, context);
    assert.equal(varanVegan.dietaryStatus.vegan, "Confirm");
  });

  it("separates individual peanut vs tree-nut exclusions and flags optional nuts as Confirm", () => {
    const paneerButter = menuItems.find((i) => i.id === 5); // has stated cashew, no peanut
    assert.ok(paneerButter);

    const treeNutCheck = evaluateMenuItem(
      paneerButter,
      { ...defaultPrefs, allergenExclusions: ["tree_nut", "peanut"] },
      context,
    );
    assert.equal(treeNutCheck.allergenStatuses.tree_nut, "Warning");
    // Cashew must not falsely trigger a peanut stated conflict; defaults to cross-contact Confirm
    assert.equal(treeNutCheck.allergenStatuses.peanut, "Confirm");

    // Dish with optional cashew garnish (role = 'optional')
    const baseDish = dishes[0];
    assert.ok(baseDish);
    const customContext: RuleEvaluationContext = {
      ...context,
      dishesById: new Map(context.dishesById).set(999, {
        ...baseDish,
        id: 999,
        name: "Optional Nut Bowl",
        ingredients: [
          { ingredientId: 37, role: "typical" }, // rice
          { ingredientId: 6, role: "optional" }, // cashew (optional)
        ],
      }),
    };

    const optionalEval = evaluateMenuItem(
      {
        id: 999,
        dishId: 999,
        originalName: "Optional Nut Bowl",
        description: null,
        priceInr: 150,
        menuLanguage: "en",
        matchStatus: "confirmed",
        halalStatement: null,
        halalCertificationStated: false,
        evidence: [],
      },
      { ...defaultPrefs, allergenExclusions: ["tree_nut"] },
      customContext,
    );
    assert.equal(optionalEval.allergenStatuses.tree_nut, "Confirm");
    assert.ok(
      optionalEval.findings.some((f) => f.targetCode === "tree_nut" && /optional/i.test(f.summary)),
    );
  });

  it("evaluates configurable Jain exclusions accurately", () => {
    const dalTadka = menuItems.find((i) => i.id === 4); // stated garlic
    const ukadicheModak = menuItems.find((i) => i.id === 13); // rice flour, coconut, jaggery, ghee
    const vadaPav = menuItems.find((i) => i.id === 7); // typical potato (root_vegetable) & garlic
    assert.ok(dalTadka && ukadicheModak && vadaPav);

    const dalJain = evaluateMenuItem(
      dalTadka,
      { ...defaultPrefs, jainExclusions: ["onion", "garlic", "root_vegetable"] },
      context,
    );
    assert.equal(dalJain.dietaryStatus.jain, "Warning");

    const vadaJain = evaluateMenuItem(
      vadaPav,
      { ...defaultPrefs, jainExclusions: ["root_vegetable"] },
      context,
    );
    assert.equal(vadaJain.dietaryStatus.jain, "Confirm");

    const modakJain = evaluateMenuItem(
      ukadicheModak,
      { ...defaultPrefs, jainExclusions: ["onion", "garlic", "root_vegetable"] },
      context,
    );
    assert.equal(modakJain.dietaryStatus.jain, "Likely");
  });

  it("only reports halal certification when explicitly stated on the menu", () => {
    const pavBhaji = menuItems.find((i) => i.id === 1);
    assert.ok(pavBhaji);

    const unstated = evaluateMenuItem(
      pavBhaji,
      { ...defaultPrefs, checkHalalStatement: true },
      context,
    );
    assert.equal(unstated.halal.certificationStated, false);
    assert.equal(unstated.halal.status, "Confirm");
    assert.match(unstated.halal.message, /ask restaurant staff/i);

    const stated = evaluateMenuItem(
      {
        ...pavBhaji,
        halalStatement: "Halal certification stated at counter",
        halalCertificationStated: true,
      },
      { ...defaultPrefs, checkHalalStatement: true },
      context,
    );
    assert.equal(stated.halal.certificationStated, true);
    assert.equal(stated.halal.status, "Confirmed Stated");
    assert.match(stated.halal.message, /not independently verified/i);
  });

  it("never treats unknown sulphite concentration as below threshold", () => {
    const pavBhaji = menuItems.find((i) => i.id === 1);
    assert.ok(pavBhaji);

    const sulphiteEval = evaluateMenuItem(
      pavBhaji,
      { ...defaultPrefs, allergenExclusions: ["sulphites"] },
      context,
    );
    assert.equal(sulphiteEval.allergenStatuses.sulphites, "Unknown");
    assert.ok(
      sulphiteEval.findings.some((f) => f.allergenCode === "sulphites" && f.source === "unknown"),
    );
  });

  it("handles unmatched and uncertain dishes safely and never outputs allergen-safe labels", () => {
    const exactMr = matchMenuItemToDish("कांदे पोहे", dishes);
    assert.equal(exactMr.matchStatus, "confirmed");
    assert.equal(exactMr.dish?.id, 19);

    const romanizedAlias = matchMenuItemToDish("Kande Pohe", dishes);
    assert.equal(romanizedAlias.matchStatus, "confirmed");
    assert.equal(romanizedAlias.dish?.id, 19);

    const uncertainMatch = matchMenuItemToDish("Kolhapuri Special Platter", dishes);
    assert.equal(uncertainMatch.matchStatus, "uncertain");

    const unmatchedMatch = matchMenuItemToDish("Chef Surprise Platter", dishes);
    assert.equal(unmatchedMatch.matchStatus, "unmatched");
    assert.equal(unmatchedMatch.dish, null);

    const unmatchedEval = evaluateMenuItem(
      {
        id: 777,
        dishId: null,
        originalName: "Chef Surprise Platter",
        description: null,
        priceInr: null,
        menuLanguage: "en",
        matchStatus: "unmatched",
        halalStatement: null,
        halalCertificationStated: false,
        evidence: [],
      },
      {
        ...defaultPrefs,
        vegetarian: true,
        allergenExclusions: ["peanut", "milk"],
      },
      context,
    );
    assert.equal(unmatchedEval.overallStatus, "Unknown");
    assert.equal(unmatchedEval.dietaryStatus.vegetarian, "Unknown");
    assert.equal(unmatchedEval.allergenStatuses.peanut, "Unknown");

    // Ensure no menu item evaluation ever uses forbidden safety assurances
    for (const item of menuItems) {
      const evaluated = evaluateMenuItem(
        item,
        {
          ...defaultPrefs,
          vegetarian: true,
          allergenExclusions: ["peanut_tree_nut", "milk", "gluten_cereals"],
        },
        context,
      );
      assert.equal(
        ["Warning", "Confirm", "Likely", "Unknown"].includes(evaluated.overallStatus),
        true,
      );
      for (const f of evaluated.findings) {
        assert.equal(/allergen[- ]safe|allergen[- ]free/i.test(f.summary), false);
      }
    }
  });

  it("parses INR prices and preserves missing prices as null, and sanitizes prompt-injection text", () => {
    const withSymbol = parseMenuLinePriceInr("Pav Bhaji ₹280");
    assert.equal(withSymbol.priceInr, 280);
    assert.equal(withSymbol.isUnknown, false);

    const withMissing = parseMenuLinePriceInr("Seasonal Thali");
    assert.equal(withMissing.priceInr, null);
    assert.equal(withMissing.isUnknown, true);
    assert.equal(formatMenuPriceInr(null), "Price unknown");

    const sanitized = sanitizeMenuText("Misal\u0000 Pav\n\t  ₹120");
    assert.equal(sanitized, "Misal Pav ₹120");
  });
});
