import type { PriceParseResult } from "../types";

const PRICE_PATTERNS: readonly RegExp[] = [
  /(?:₹|INR|Rs\.?)\s*(\d{1,5}(?:[.,]\d{1,2})?)/i,
  /(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:\/-|INR|Rs\.?)/i,
  /(?:^|\s|[-–—:])(\d{2,4}(?:\.\d{1,2})?)\s*$/,
];

/**
 * Extracts an INR price from OCR or text lines.
 * Missing or unparseable prices return null (`isUnknown: true`), never zero.
 */
export function parseMenuLinePriceInr(rawLine: string): PriceParseResult {
  const cleaned = rawLine.trim();
  if (!cleaned) {
    return { priceInr: null, rawMatchedText: null, isUnknown: true };
  }

  for (const pattern of PRICE_PATTERNS) {
    const match = cleaned.match(pattern);
    if (match?.[1]) {
      const normalizedNumber = Number(match[1].replace(",", ""));
      if (Number.isFinite(normalizedNumber) && normalizedNumber > 0 && normalizedNumber <= 100000) {
        return {
          priceInr: Math.round(normalizedNumber * 100) / 100,
          rawMatchedText: match[0].trim(),
          isUnknown: false,
        };
      }
    }
  }

  return { priceInr: null, rawMatchedText: null, isUnknown: true };
}

export function formatMenuPriceInr(priceInr: number | null): string {
  if (priceInr === null) {
    return "Price unknown";
  }
  return `INR ${priceInr.toLocaleString("en-IN")}`;
}
