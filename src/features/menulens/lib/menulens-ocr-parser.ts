import type {
  ExtractedMenuCandidate,
  ItemEvidenceEntry,
  MenuDishDefinition,
  MenuIngredientDefinition,
  MenuItemInput,
  RuleEvaluationContext,
} from "../types";
import { matchMenuItemToDish, sanitizeMenuText } from "./menulens-matching";
import { parseMenuLinePriceInr } from "./menulens-pricing";

const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

/**
 * Curated bilingual ingredient token hints strictly for identifying
 * literally stated menu description words (English & Marathi/Hindi).
 * Never invents unstated ingredients.
 */
const STATED_MARATHI_INGREDIENT_ALIASES: Readonly<Record<string, string>> = {
  शेंगदाणे: "peanut",
  शेंगदाणा: "peanut",
  कांदा: "onion",
  कांदे: "onion",
  लसूण: "garlic",
  बटाटा: "potato",
  तूप: "ghee",
  लोणी: "butter",
  दूध: "milk",
  दही: "yogurt",
  पनीर: "paneer",
  गहू: "wheat",
  पाव: "bread",
  मोहरी: "mustard",
  तीळ: "sesame",
  नारळ: "coconut",
  गूळ: "jaggery",
  तेल: "oil",
  मिरची: "chilli",
  काजू: "cashew",
  बदाम: "almond",
  पिस्ता: "pistachio",
  पोहे: "rice flakes",
  "तांदळाचे पीठ": "rice flour",
  तांदूळ: "rice",
  अंडे: "egg",
  चिकन: "chicken",
  मासे: "fish",
  कोळंबी: "prawn",
};

function detectLanguage(text: string): "en" | "mr" | "hi" {
  return DEVANAGARI_REGEX.test(text) ? "mr" : "en";
}

function stripPriceFromLine(line: string, matchedPriceText: string | null): string {
  if (!matchedPriceText) return line.trim();
  return line
    .replace(matchedPriceText, "")
    .replace(/[-–—:|]+$/, "")
    .trim();
}

export function parseOcrLinesToCandidates(
  rawText: string,
  dishes: readonly MenuDishDefinition[],
): ExtractedMenuCandidate[] {
  const rawLines = rawText
    .split(/\r?\n/)
    .map((line) => sanitizeMenuText(line))
    .filter((line) => line.length >= 2);

  const candidates: ExtractedMenuCandidate[] = [];

  for (let idx = 0; idx < rawLines.length; idx += 1) {
    const line = rawLines[idx];
    if (!line) continue;

    // Ignore pure page headers or prompt-like lines if they contain no food-like text
    const priceResult = parseMenuLinePriceInr(line);
    const bodyWithoutPrice = stripPriceFromLine(line, priceResult.rawMatchedText);
    if (!bodyWithoutPrice) continue;

    let originalName = bodyWithoutPrice;
    let description = "";

    const separatorMatch = bodyWithoutPrice.match(/^(.+?)\s*(?::|-|–|\()\s*(.+?)\)?$/);
    if (separatorMatch?.[1] && separatorMatch[2]) {
      originalName = sanitizeMenuText(separatorMatch[1]);
      description = sanitizeMenuText(separatorMatch[2]);
    }

    const match = matchMenuItemToDish(originalName, dishes);
    const menuLanguage = detectLanguage(`${originalName} ${description}`);

    candidates.push({
      id: `ocr-item-${idx + 1}`,
      rawExtractedText: line,
      originalName,
      description,
      priceInr: priceResult.priceInr,
      menuLanguage,
      matchedDishId: match.matchStatus === "confirmed" ? (match.dish?.id ?? null) : null,
      matchedDishName: match.matchStatus === "confirmed" ? (match.dish?.name ?? null) : null,
      matchStatus: match.matchStatus,
      confidence: match.confidence,
      candidateSuggestions: match.candidates ?? [],
      halalStatement: null,
      halalCertificationStated: false,
      reviewedByUser: false,
    });
  }

  return candidates;
}

function findStatedIngredientsFromDescription(
  description: string,
  ingredientsById: ReadonlyMap<number, MenuIngredientDefinition>,
): MenuIngredientDefinition[] {
  const clean = sanitizeMenuText(description);
  if (!clean) return [];
  const lower = clean.toLowerCase();

  const byName = new Map<string, MenuIngredientDefinition>();
  for (const ing of ingredientsById.values()) {
    byName.set(ing.name.toLowerCase(), ing);
  }

  const found = new Map<number, MenuIngredientDefinition>();

  for (const ing of ingredientsById.values()) {
    const pattern = new RegExp(`\\b${ing.name.toLowerCase().replace(/\s+/g, "\\s+")}\\b`, "i");
    if (pattern.test(lower)) {
      found.set(ing.id, ing);
    }
  }

  for (const [mrToken, enName] of Object.entries(STATED_MARATHI_INGREDIENT_ALIASES)) {
    if (clean.includes(mrToken)) {
      const ing = byName.get(enName);
      if (ing) found.set(ing.id, ing);
    }
  }

  return Array.from(found.values());
}

/**
 * Converts a user-reviewed extraction candidate into a deterministic MenuItemInput
 * without inventing any unstated ingredients.
 */
export function candidateToMenuItemInput(
  candidate: ExtractedMenuCandidate,
  itemId: number,
  context: RuleEvaluationContext,
): MenuItemInput {
  const cleanName = sanitizeMenuText(candidate.originalName);
  const cleanDesc = sanitizeMenuText(candidate.description);
  const hasDesc = cleanDesc.length > 0;

  const evidence: ItemEvidenceEntry[] = [];

  if (hasDesc) {
    const statedIngredients = findStatedIngredientsFromDescription(
      cleanDesc,
      context.ingredientsById,
    );
    for (const ing of statedIngredients) {
      evidence.push({
        itemId,
        ingredientId: ing.id,
        allergenCode: null,
        source: "stated_on_menu",
        supportingText: cleanDesc,
      });
      for (const code of ing.allergenCodes) {
        evidence.push({
          itemId,
          ingredientId: null,
          allergenCode: code,
          source: "stated_on_menu",
          supportingText: cleanDesc,
        });
      }
    }
  }

  // Always preserve unknown cross-contact uncertainty for all taxonomy codes
  for (const allergenCode of context.allergensByCode.keys()) {
    evidence.push({
      itemId,
      ingredientId: null,
      allergenCode,
      source: "unknown",
      supportingText: "Cross-contact and unlisted kitchen ingredients are not established.",
    });
  }

  return {
    id: itemId,
    dishId: candidate.matchedDishId,
    originalName: cleanName || candidate.rawExtractedText,
    description: hasDesc ? cleanDesc : null,
    priceInr: candidate.priceInr,
    menuLanguage: candidate.menuLanguage,
    matchStatus: candidate.matchStatus,
    halalStatement: candidate.halalStatement,
    halalCertificationStated: candidate.halalCertificationStated,
    evidence,
  };
}
