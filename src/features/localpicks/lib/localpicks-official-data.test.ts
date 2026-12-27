import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rankLocalPickExperiences } from "@/features/localpicks/lib/localpicks-scoring";
import { parseLocalPickSearchParams } from "@/features/localpicks/lib/localpicks-validation";
import type { LocalPickExperienceInput } from "@/features/localpicks/types";

function makeExperience(overrides: Partial<LocalPickExperienceInput>): LocalPickExperienceInput {
  return {
    id: 101,
    slug: "official-shaniwar-wada-pune",
    title: "Shaniwar Wada",
    description: "Historic 18th-century fortification in Pune.",
    host: {
      id: 99,
      slug: "official-maharashtra-public-directory",
      displayName: "System Record · Official Public Directory",
      bio: "System-owned placeholder",
      homeArea: "Pune",
      isSynthetic: false,
      isDemo: false,
      isPublished: true,
    },
    verification: null,
    category: { id: 2, slug: "heritage", name: "Heritage" },
    tags: [],
    area: "Shaniwar Peth",
    city: "Pune",
    district: "Pune",
    address: "Shaniwar Peth, Pune, Maharashtra 411030",
    sensitive: false,
    publicLatitude: 18.5201,
    publicLongitude: 73.8531,
    areaCentroidLatitude: 18.5201,
    areaCentroidLongitude: 73.8531,
    costInr: null,
    costIncludes: "Entry fee not verified",
    durationMin: null,
    status: "approved",
    capacity: null,
    offPeak: "",
    publicMeeting: "Delhi Darwaza main entrance",
    officialWebsite: "https://asi.nic.in/",
    openingHours: null,
    imageUrl: null,
    sourceName: "Archaeological Survey of India (ASI) & District Pune Official Portal",
    sourceUrl: "https://pune.gov.in/",
    sourceType: "government",
    verifiedAt: "2026-12-27T00:00:00Z",
    dataStatus: "verified",
    reviews: [],
    crowdObservations: [],
    isSynthetic: false,
    isDemo: false,
    isPublished: true,
    ...overrides,
  };
}

describe("Local Picks official Maharashtra data handling", () => {
  it("defaults API search dataset filter to official and rejects invalid values", () => {
    const defaultFilters = parseLocalPickSearchParams(new URLSearchParams());
    assert.equal(defaultFilters.dataset, "official");

    const demoFilters = parseLocalPickSearchParams(new URLSearchParams("dataset=demo"));
    assert.equal(demoFilters.dataset, "demo");

    const allFilters = parseLocalPickSearchParams(new URLSearchParams("dataset=all"));
    assert.equal(allFilters.dataset, "all");

    assert.throws(() => parseLocalPickSearchParams(new URLSearchParams("dataset=unknown")));
  });

  it("separates official verified records from synthetic demo records cleanly", () => {
    const official = makeExperience({ id: 101 });
    const demo = makeExperience({
      id: 1,
      slug: "demo-walk",
      title: "Demo Walk",
      costInr: 300,
      durationMin: 60,
      sourceName: null,
      sourceUrl: null,
      sourceType: "demo",
      dataStatus: "demo",
      isSynthetic: true,
      isDemo: true,
    });

    const officialOnly = rankLocalPickExperiences(
      [official, demo],
      parseLocalPickSearchParams(new URLSearchParams("dataset=official")),
    );
    assert.equal(officialOnly.length, 1);
    assert.equal(officialOnly[0]?.slug, "official-shaniwar-wada-pune");
    assert.equal(officialOnly[0]?.provenance, "verified");
    assert.equal(officialOnly[0]?.reviewSummary.totalCount, 0);
    assert.equal(officialOnly[0]?.crowdLevel, "unknown");

    const demoOnly = rankLocalPickExperiences(
      [official, demo],
      parseLocalPickSearchParams(new URLSearchParams("dataset=demo")),
    );
    assert.equal(demoOnly.length, 1);
    assert.equal(demoOnly[0]?.slug, "demo-walk");
    assert.equal(demoOnly[0]?.provenance, "simulated");
  });

  it("never treats null ticket fee or duration as zero under hard filters", () => {
    const officialUnknownFee = makeExperience({ id: 101, costInr: null, durationMin: null });
    const filteredOutByBudget = rankLocalPickExperiences(
      [officialUnknownFee],
      parseLocalPickSearchParams(new URLSearchParams("maxBudget=500")),
    );
    assert.equal(filteredOutByBudget.length, 0);

    const filteredOutByDuration = rankLocalPickExperiences(
      [officialUnknownFee],
      parseLocalPickSearchParams(new URLSearchParams("maxDuration=120")),
    );
    assert.equal(filteredOutByDuration.length, 0);
  });
});
