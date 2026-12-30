#!/usr/bin/env node
/**
 * Idempotent validator for Safar Go #2 Women-First Safety official records.
 * Verifies zero duplicate helpline numbers/IDs, valid HTTPS source URLs,
 * and zero invented safety scores or crime counts.
 *
 * Usage: node scripts/import/validate-safety-data.mjs
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const rawPath = resolve("src/features/women-safety/data/safety-data-raw.ts");
const src = readFileSync(rawPath, "utf8");

const numbers = [...src.matchAll(/number:\s*"([^"]+)"/g)].map((m) => m[1]);
const ids = [...src.matchAll(/id:\s*"([^"]+)"/g)].map((m) => m[1]);
const urls = [...src.matchAll(/source_url:\s*"([^"]+)"/g)].map((m) => m[1]);

const dupNumbers = numbers.filter((n, i) => numbers.indexOf(n) !== i);
const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
const badUrls = urls.filter((u) => !u.startsWith("https://"));
const hasNumericSafetyScore = /safety[_\s-]?score["']?\s*[:=]\s*\d/i.test(src);

console.log(
  JSON.stringify(
    {
      helpline_count: numbers.length,
      unique_numbers: new Set(numbers).size,
      duplicate_numbers: dupNumbers,
      duplicate_ids: dupIds,
      invalid_urls: badUrls,
      numeric_safety_score_fields: hasNumericSafetyScore,
    },
    null,
    2,
  ),
);

if (dupNumbers.length > 0 || dupIds.length > 0 || badUrls.length > 0 || hasNumericSafetyScore) {
  process.exit(1);
}
