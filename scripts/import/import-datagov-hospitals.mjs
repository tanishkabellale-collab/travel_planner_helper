/**
 * Placeholder importer for data.gov.in Hospital Directory.
 * Does NOT invent a dataset resource ID or URL.
 * Provide DATA_GOV_API_KEY and DATA_GOV_HOSPITAL_RESOURCE_ID in .env.local before running.
 */
const apiKey = process.env.DATA_GOV_API_KEY?.trim();
const resourceId = process.env.DATA_GOV_HOSPITAL_RESOURCE_ID?.trim();

if (!apiKey || !resourceId) {
  console.log(
    [
      "data.gov.in hospital import skipped: missing configuration.",
      "To enable:",
      "  1. Register for a free API key at https://data.gov.in",
      "  2. Find the current Hospital Directory resource ID on data.gov.in",
      "  3. Set DATA_GOV_API_KEY and DATA_GOV_HOSPITAL_RESOURCE_ID in .env.local",
      "  4. Re-run: node scripts/import/import-datagov-hospitals.mjs",
    ].join("\n")
  );
  process.exit(0);
}

console.log(`Ready to query resource ${resourceId} (not executed without live review).`);
