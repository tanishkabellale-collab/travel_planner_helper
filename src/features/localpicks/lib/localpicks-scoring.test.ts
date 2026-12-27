import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { LOCALPICKS_DEMO_CLOCK_ISO } from "@/features/localpicks/lib/localpicks-constants";
import {
  evaluateCrowdObservation,
  evaluateHostVerification,
  rankLocalPickExperiences,
  scoreAndProjectExperience,
} from "@/features/localpicks/lib/localpicks-scoring";
import {
  parseLocalPickSearchParams,
  validateCrowdObservationInput,
  validateHostSubmissionInput,
  validatePreferencesInput,
  validateReviewInput,
} from "@/features/localpicks/lib/localpicks-validation";
import type {
  LocalPickCategory,
  LocalPickCrowdObservation,
  LocalPickExperienceInput,
  LocalPickHost,
  LocalPickHostVerification,
  LocalPickListingStatus,
  LocalPickReview,
  LocalPickReviewerType,
  LocalPickSearchFilters,
  LocalPickTag,
  LocalPickVerificationRecordStatus,
} from "@/features/localpicks/types";
import { AppError } from "@/lib/errors";

const SEED_SQL = readFileSync(resolve(process.cwd(), "supabase/seed_localpicks.sql"), "utf8");

function splitSqlValues(tupleLine: string): string[] {
  const inner = tupleLine.replace(/^\(/, "").replace(/\),?$/, "");
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (ch === "'") {
      if (inQuotes && inner[i + 1] === "'") {
        current += "'";
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  fields.push(current.trim());
  return fields;
}

function getInsertRows(tableName: string): string[][] {
  const escaped = tableName.replace(".", "\\.");
  const match = SEED_SQL.match(
    new RegExp(`insert into ${escaped}[^;]*?values\\s*([\\s\\S]*?)\\s*on conflict`, "m"),
  );
  const block = match?.[1];
  assert.ok(block, `Missing INSERT block for ${tableName}`);
  return block
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("("))
    .map(splitSqlValues);
}

function loadSeedDataset(): LocalPickExperienceInput[] {
  const hosts = new Map<number, LocalPickHost>();
  for (const row of getInsertRows("public.localpicks_hosts")) {
    const id = Number(row[0]);
    hosts.set(id, {
      id,
      slug: row[1] ?? "",
      displayName: row[2] ?? "",
      bio: row[3] ?? "",
      homeArea: row[4] ?? "",
      isSynthetic: row[5] === "true",
      isDemo: row[6] === "true",
      isPublished: row[7] === "true",
    });
  }

  const verifications = new Map<number, LocalPickHostVerification>();
  for (const row of getInsertRows("public.localpicks_host_verifications")) {
    const hostId = Number(row[0]);
    verifications.set(hostId, {
      hostId,
      evidenceType: row[1] ?? "",
      status: row[2] as LocalPickVerificationRecordStatus,
      verifiedAt: row[3] ?? "",
      expiresAt: row[4] ?? "",
      reviewerLabel: row[5] ?? "",
      isSynthetic: row[6] === "true",
      isDemo: row[7] === "true",
      isPublished: row[8] === "true",
    });
  }

  const categories = new Map<number, LocalPickCategory>();
  for (const row of getInsertRows("public.localpicks_categories")) {
    const id = Number(row[0]);
    categories.set(id, { id, slug: row[1] ?? "", name: row[2] ?? "" });
  }

  const tags = new Map<number, LocalPickTag>();
  for (const row of getInsertRows("public.localpicks_tags")) {
    const id = Number(row[0]);
    tags.set(id, {
      id,
      slug: row[1] ?? "",
      name: row[2] ?? "",
      isCultural: row[3] === "true",
    });
  }

  const expTags = new Map<number, LocalPickTag[]>();
  for (const row of getInsertRows("public.localpicks_experience_tags")) {
    const expId = Number(row[0]);
    const tag = tags.get(Number(row[1]));
    if (!tag) continue;
    const list = expTags.get(expId) ?? [];
    list.push(tag);
    expTags.set(expId, list);
  }

  const reviewsByExp = new Map<number, LocalPickReview[]>();
  for (const row of getInsertRows("public.localpicks_reviews")) {
    const expId = Number(row[1]);
    const list = reviewsByExp.get(expId) ?? [];
    list.push({
      id: Number(row[0]),
      experienceId: expId,
      reviewerType: row[2] as LocalPickReviewerType,
      reviewerTypeVerified: row[3] === "true",
      rating: Number(row[4]),
      comment: row[5] ?? "",
      isSynthetic: row[6] === "true",
      isDemo: row[7] === "true",
      isPublished: row[8] === "true",
    });
    reviewsByExp.set(expId, list);
  }

  const obsByExp = new Map<number, LocalPickCrowdObservation[]>();
  for (const row of getInsertRows("public.localpicks_crowd_observations")) {
    const expId = Number(row[1]);
    const list = obsByExp.get(expId) ?? [];
    list.push({
      id: Number(row[0]),
      experienceId: expId,
      level: row[2] as "low" | "moderate" | "high",
      observedAt: row[3] ?? "",
      expiresAt: row[4] ?? "",
      isSynthetic: row[5] === "true",
      isDemo: row[6] === "true",
      isPublished: row[7] === "true",
    });
    obsByExp.set(expId, list);
  }

  return getInsertRows("public.localpicks_experiences").map((row) => {
    const id = Number(row[0]);
    const hostId = Number(row[4]);
    const categoryId = Number(row[5]);
    const host = hosts.get(hostId);
    const category = categories.get(categoryId);
    assert.ok(host && category, `Missing host/category for experience ${id}`);

    return {
      id,
      slug: row[1] ?? "",
      title: row[2] ?? "",
      description: row[3] ?? "",
      host,
      verification: verifications.get(hostId) ?? null,
      category,
      tags: expTags.get(id) ?? [],
      area: row[6] ?? "",
      city: row[7] ?? "",
      sensitive: row[8] === "true",
      publicLatitude: row[9] === "null" ? null : Number(row[9]),
      publicLongitude: row[10] === "null" ? null : Number(row[10]),
      areaCentroidLatitude: Number(row[11]),
      areaCentroidLongitude: Number(row[12]),
      costInr: Number(row[13]),
      costIncludes: row[14] ?? "",
      durationMin: Number(row[15]),
      status: row[16] as LocalPickListingStatus,
      capacity: row[17] === "null" ? null : Number(row[17]),
      offPeak: row[18] ?? "",
      publicMeeting: row[19] ?? "",
      reviews: reviewsByExp.get(id) ?? [],
      crowdObservations: obsByExp.get(id) ?? [],
      isSynthetic: row[20] === "true",
      isDemo: row[21] === "true",
      isPublished: row[22] === "true",
    };
  });
}

function defaultFilters(overrides: Partial<LocalPickSearchFilters> = {}): LocalPickSearchFilters {
  return {
    query: "",
    area: "all",
    categorySlug: "all",
    selectedTagIds: [1, 11],
    maxBudgetInr: 1000,
    maxDurationMin: 120,
    crowdPreference: "low",
    verifiedOnly: false,
    originLat: 18.52,
    originLng: 73.86,
    radiusMeters: null,
    asOf: LOCALPICKS_DEMO_CLOCK_ISO,
    ...overrides,
  };
}

describe("Local Picks Phase 2: Deterministic Scoring, Filtering & Redaction", () => {
  const dataset = loadSeedDataset();

  it("loads all 40 seeded synthetic experiences accurately", () => {
    assert.equal(dataset.length, 40);
    assert.equal(dataset.filter((e) => e.status === "approved").length, 39);
    assert.equal(dataset.find((e) => e.id === 40)?.status, "pending");
    assert.equal(dataset.find((e) => e.id === 5)?.sensitive, true);
  });

  it("applies hard filters before scoring (excludes pending, over-budget, over-duration, and unverified)", () => {
    const results = rankLocalPickExperiences(
      dataset,
      defaultFilters({ maxBudgetInr: 500, maxDurationMin: 75 }),
    );

    assert.ok(results.length > 0);
    assert.equal(
      results.some((r) => r.id === 40),
      false,
    );
    for (const r of results) {
      assert.ok(r.costInr !== null && r.costInr <= 500);
      assert.ok(r.durationMin !== null && r.durationMin <= 75);
    }

    const verifiedOnlyResults = rankLocalPickExperiences(
      dataset,
      defaultFilters({ verifiedOnly: true }),
    );
    assert.equal(
      verifiedOnlyResults.some((r) => r.id === 4),
      false,
    );
    for (const r of verifiedOnlyResults) {
      assert.equal(r.verificationState, "verified");
    }
  });

  it("ranks quiet cultural pick highly and applies high-crowd authenticity penalty", () => {
    const results = rankLocalPickExperiences(
      dataset,
      defaultFilters({ selectedTagIds: [1, 11, 12], crowdPreference: "low" }),
    );
    assert.equal(results[0]?.id, 1);
    assert.equal(results[0]?.crowdLevel, "low");
    assert.equal(results[0]?.score.crowdScore, 100);
    assert.equal(results[0]?.score.weightDenominator, 1);

    // Exp #6 has latest crowd 'high': receives -15 penalty in authenticity and 0 crowd score for 'low' preference
    const highCrowdPick = results.find((r) => r.id === 6);
    assert.ok(highCrowdPick);
    assert.equal(highCrowdPick.crowdLevel, "high");
    assert.equal(highCrowdPick.score.crowdScore, 0);
    // 2 cultural tags (craft, traditional => 30) + 40*(2/3) = 56.67, minus 15 = 41.67
    assert.equal(highCrowdPick.score.authenticity, 41.67);
  });

  it("handles unknown and expired crowd observations by renormalizing weights (0.85 denominator)", () => {
    const results = rankLocalPickExperiences(
      dataset,
      defaultFilters({ selectedTagIds: [3, 11, 12], crowdPreference: "low" }),
    );
    const exp3 = results.find((r) => r.id === 3);
    assert.ok(exp3);
    assert.equal(exp3.crowdLevel, "unknown");
    assert.equal(exp3.crowdObservedAt, null);
    assert.equal(exp3.score.crowdScore, null);
    assert.equal(exp3.score.crowdRenormalized, true);
    assert.equal(exp3.score.weightDenominator, 0.85);
    assert.match(exp3.reason, /crowd: unknown \(weights renormalized\)/);

    const expectedNumerator =
      0.25 * exp3.score.authenticity +
      0.25 * exp3.score.interestMatch +
      0.15 * exp3.score.hostCredibility +
      0.1 * exp3.score.budgetMatch +
      0.1 * exp3.score.distanceScore;
    assert.equal(
      exp3.score.totalScore,
      Math.round((expectedNumerator / 0.85 + Number.EPSILON) * 100) / 100,
    );

    // Also verify observations older than 30 days or past expiresAt evaluate to unknown
    const staleEval = evaluateCrowdObservation(
      [
        {
          id: 999,
          experienceId: 1,
          level: "low",
          observedAt: "2026-11-01T10:00:00Z",
          expiresAt: "2026-12-01T10:00:00Z",
          isSynthetic: true,
          isDemo: true,
          isPublished: true,
        },
      ],
      LOCALPICKS_DEMO_CLOCK_ISO,
    );
    assert.equal(staleEval.level, "unknown");
  });

  it("evaluates host verification expiry against explicit asOf clock", () => {
    const exp4 = dataset.find((e) => e.id === 4);
    assert.ok(exp4);

    const expiredAtDemoClock = evaluateHostVerification(
      exp4.verification,
      LOCALPICKS_DEMO_CLOCK_ISO,
    );
    assert.equal(expiredAtDemoClock.state, "outdated");
    assert.match(expiredAtDemoClock.label, /Outdated/i);

    const validEarlier = evaluateHostVerification(exp4.verification, "2026-01-15T00:00:00Z");
    assert.equal(validEarlier.state, "verified");
    assert.equal(validEarlier.verifiedRecently, true);

    const scoredExp4 = scoreAndProjectExperience(exp4, defaultFilters()).projected;
    assert.equal(scoredExp4.verificationState, "outdated");
    assert.equal(scoredExp4.score.hostCredibility, 0);
    assert.match(scoredExp4.reason, /host verification outdated/);
  });

  it("redacts sensitive public coordinates and distance even if raw data is passed internally", () => {
    const exp5 = dataset.find((e) => e.id === 5);
    assert.ok(exp5);

    const adversarialSensitive: LocalPickExperienceInput = {
      ...exp5,
      sensitive: true,
      publicLatitude: 18.562,
      publicLongitude: 73.784,
      precomputedDistanceMeters: 9412,
    };

    const { projected } = scoreAndProjectExperience(adversarialSensitive, defaultFilters());
    assert.equal(projected.sensitive, true);
    assert.equal(projected.publicLatitude, null);
    assert.equal(projected.publicLongitude, null);
    assert.equal(projected.distanceKm, null);
    assert.equal(projected.coordinateDisclosure, "generalized_area_only");
    assert.equal(projected.areaCentroidLatitude, 18.56);
    assert.equal(projected.areaCentroidLongitude, 73.78);
    // Distance score itself still uses the generalized area centroid internally
    assert.ok(projected.score.distanceScore > 0);
  });

  it("returns neutral 50 interestMatch when no tags are selected and 100 budgetMatch at zero budget", () => {
    const exp1 = dataset.find((e) => e.id === 1);
    assert.ok(exp1);
    const { projected } = scoreAndProjectExperience(
      exp1,
      defaultFilters({ selectedTagIds: [], maxBudgetInr: 0 }),
    );
    assert.equal(projected.score.interestMatch, 50);
    assert.equal(projected.score.budgetMatch, 100);
    assert.equal(projected.provenance, "simulated");
  });

  it("produces strictly deterministic results and tie-breaking across repeated runs", () => {
    const filters = defaultFilters({ selectedTagIds: [11, 12], maxBudgetInr: 950 });
    const run1 = rankLocalPickExperiences(dataset, filters);
    const run2 = rankLocalPickExperiences(dataset, filters);
    assert.deepEqual(
      run1.map((r) => [r.id, r.score.totalScore]),
      run2.map((r) => [r.id, r.score.totalScore]),
    );
  });

  it("validates URL search parameters and write payloads safely", () => {
    const parsed = parseLocalPickSearchParams(
      new URLSearchParams(
        "area=baner&tags=1,11,11&maxBudget=750&maxDuration=90&crowd=moderate&verifiedOnly=true&radius=15000",
      ),
    );
    assert.equal(parsed.area, "Baner");
    assert.deepEqual(parsed.selectedTagIds, [1, 11]);
    assert.equal(parsed.maxBudgetInr, 750);
    assert.equal(parsed.maxDurationMin, 90);
    assert.equal(parsed.crowdPreference, "moderate");
    assert.equal(parsed.verifiedOnly, true);
    assert.equal(parsed.radiusMeters, 15000);

    assert.throws(
      () => parseLocalPickSearchParams(new URLSearchParams("lat=95&lng=73.86")),
      (err) => err instanceof AppError && err.status === 400,
    );
    assert.throws(
      () => parseLocalPickSearchParams(new URLSearchParams("maxBudget=-10")),
      (err) => err instanceof AppError && err.status === 400,
    );
    assert.throws(
      () => parseLocalPickSearchParams(new URLSearchParams("crowd=extreme")),
      (err) => err instanceof AppError && err.status === 400,
    );

    assert.equal(validateCrowdObservationInput({ level: "low" }).level, "low");
    assert.throws(() => validateReviewInput({ reviewerType: "local", rating: 6, comment: "" }));
    assert.throws(() =>
      validateHostSubmissionInput({
        hostId: 1,
        title: "Test",
        area: "Pune",
        description: "",
        costInr: 100,
        durationMin: 60,
        sensitive: false,
        publicMeeting: "",
        offPeak: "",
        capacity: 10,
        evidenceSummary: "",
      }),
    );
    assert.equal(
      validatePreferencesInput({
        preferredCity: "Pune",
        preferredArea: "Baner",
        preferredTagIds: [1, 3, 3],
        maxBudgetInr: 1000,
        maxDurationMin: 120,
        crowdPreference: "low",
        verifiedOnly: true,
        radiusMeters: 15000,
      }).preferredTagIds.length,
      2,
    );

    const liveAsOf = "2027-03-01T00:00:00.000Z";
    assert.equal(
      parseLocalPickSearchParams(new URLSearchParams(""), { defaultAsOf: liveAsOf }).asOf,
      liveAsOf,
    );
    assert.throws(() => parseLocalPickSearchParams(new URLSearchParams("maxDuration=0")));
    assert.throws(() => parseLocalPickSearchParams(new URLSearchParams("tags=1,abc")));
    assert.throws(() => parseLocalPickSearchParams(new URLSearchParams("lat=NaN&lng=73.86")));
    assert.throws(() => parseLocalPickSearchParams(new URLSearchParams("lat=18.52")));
    assert.throws(() => parseLocalPickSearchParams(new URLSearchParams("radius=499")));
    assert.throws(() => parseLocalPickSearchParams(new URLSearchParams("asOf=not-a-date")));
  });

  it("enforces inclusive budget, duration, and radius boundaries and clamps far distance at 0", () => {
    const exp1 = dataset.find((e) => e.id === 1);
    assert.ok(exp1);

    // Exact budget & duration equality should pass hard filters and produce budgetMatch = 50
    const exactMatch = rankLocalPickExperiences(
      [exp1],
      defaultFilters({ maxBudgetInr: exp1.costInr, maxDurationMin: exp1.durationMin }),
    );
    assert.equal(exactMatch.length, 1);
    assert.equal(exactMatch[0]?.score.budgetMatch, 50);

    // 1 unit below cost/duration excludes the listing
    assert.ok(exp1.costInr !== null);
    assert.ok(exp1.durationMin !== null);
    assert.equal(
      rankLocalPickExperiences([exp1], defaultFilters({ maxBudgetInr: exp1.costInr - 1 })).length,
      0,
    );
    assert.equal(
      rankLocalPickExperiences([exp1], defaultFilters({ maxDurationMin: exp1.durationMin - 1 }))
        .length,
      0,
    );

    // Exact radius boundary via precomputedDistanceMeters and distanceScore clamp >= 20 km
    const boundaryExp: LocalPickExperienceInput = {
      ...exp1,
      precomputedDistanceMeters: 5000,
    };
    assert.equal(
      rankLocalPickExperiences([boundaryExp], defaultFilters({ radiusMeters: 5000 })).length,
      1,
    );
    assert.equal(
      rankLocalPickExperiences([boundaryExp], defaultFilters({ radiusMeters: 4999 })).length,
      0,
    );

    const farResult = scoreAndProjectExperience(
      { ...exp1, precomputedDistanceMeters: 25_000 },
      defaultFilters(),
    ).projected;
    assert.equal(farResult.score.distanceScore, 0);
  });

  it("evaluates exact crowd TTL boundaries, tie-breaking, and adjacent vs opposite scoring", () => {
    const asOf = "2026-12-25T12:00:00Z";
    const exactCutoffMinus30d = "2026-11-25T12:00:00Z";

    // observedAt === asOf - 30 days is excluded (strictly > 30 days cutoff)
    assert.equal(
      evaluateCrowdObservation(
        [
          {
            id: 1,
            experienceId: 1,
            level: "low",
            observedAt: exactCutoffMinus30d,
            expiresAt: "2026-12-26T12:00:00Z",
            isSynthetic: true,
            isDemo: true,
            isPublished: true,
          },
        ],
        asOf,
      ).level,
      "unknown",
    );

    // expiresAt === asOf is expired
    assert.equal(
      evaluateCrowdObservation(
        [
          {
            id: 2,
            experienceId: 1,
            level: "low",
            observedAt: "2026-12-20T12:00:00Z",
            expiresAt: asOf,
            isSynthetic: true,
            isDemo: true,
            isPublished: true,
          },
        ],
        asOf,
      ).level,
      "unknown",
    );

    // Future observedAt is ignored; identical valid observedAt picks higher id
    assert.equal(
      evaluateCrowdObservation(
        [
          {
            id: 10,
            experienceId: 1,
            level: "low",
            observedAt: asOf,
            expiresAt: "2027-01-24T12:00:00Z",
            isSynthetic: true,
            isDemo: true,
            isPublished: true,
          },
          {
            id: 11,
            experienceId: 1,
            level: "high",
            observedAt: asOf,
            expiresAt: "2027-01-24T12:00:00Z",
            isSynthetic: true,
            isDemo: true,
            isPublished: true,
          },
          {
            id: 12,
            experienceId: 1,
            level: "moderate",
            observedAt: "2026-12-25T12:05:00Z",
            expiresAt: "2027-01-24T12:05:00Z",
            isSynthetic: true,
            isDemo: true,
            isPublished: true,
          },
        ],
        asOf,
      ).level,
      "high",
    );

    // Adjacent crowd preference (moderate vs low) yields 50
    const exp2 = dataset.find((e) => e.id === 2);
    assert.ok(exp2);
    const moderateUnderLowPref = scoreAndProjectExperience(
      exp2,
      defaultFilters({ crowdPreference: "low" }),
    ).projected;
    assert.equal(moderateUnderLowPref.crowdLevel, "moderate");
    assert.equal(moderateUnderLowPref.score.crowdScore, 50);
  });

  it("evaluates exact verification boundaries and 180-day recency window", () => {
    const asOf = "2026-12-25T12:00:00Z";
    const baseVerif: LocalPickHostVerification = {
      hostId: 1,
      evidenceType: "demo_admin_review",
      status: "approved",
      verifiedAt: asOf,
      expiresAt: "2027-01-01T12:00:00Z",
      reviewerLabel: "Demo Admin Reviewer",
      isSynthetic: true,
      isDemo: true,
      isPublished: true,
    };

    assert.equal(evaluateHostVerification(baseVerif, asOf).state, "verified");
    assert.equal(
      evaluateHostVerification({ ...baseVerif, expiresAt: asOf }, asOf).state,
      "outdated",
    );
    assert.equal(
      evaluateHostVerification({ ...baseVerif, verifiedAt: "2026-12-26T12:00:00Z" }, asOf).state,
      "unverified",
    );
    assert.equal(
      evaluateHostVerification({ ...baseVerif, status: "pending" }, asOf).state,
      "unverified",
    );

    // Exactly 180 days ago => verifiedRecently is false (strictly > 180 days cutoff)
    const exactly180DaysAgo = new Date(Date.parse(asOf) - 180 * 86_400_000).toISOString();
    assert.equal(
      evaluateHostVerification({ ...baseVerif, verifiedAt: exactly180DaysAgo }, asOf)
        .verifiedRecently,
      false,
    );
  });

  it("breaks exact score ties by ascending experience ID and protects sensitive distanceScore", () => {
    const exp1 = dataset.find((e) => e.id === 1);
    const exp5 = dataset.find((e) => e.id === 5);
    assert.ok(exp1 && exp5);

    const cloneA: LocalPickExperienceInput = { ...exp1, id: 101 };
    const cloneB: LocalPickExperienceInput = { ...exp1, id: 102 };
    const rankedReversed = rankLocalPickExperiences([cloneB, cloneA], defaultFilters());
    assert.deepEqual(
      rankedReversed.map((r) => r.id),
      [101, 102],
    );
    assert.equal(rankedReversed[0]?.score.totalScore, rankedReversed[1]?.score.totalScore);

    // Sensitive listing must ignore precomputedDistanceMeters and compute distanceScore from areaCentroid only
    const withCentroidOnly = scoreAndProjectExperience(
      { ...exp5, precomputedDistanceMeters: null },
      defaultFilters(),
    ).projected;
    const withAdversarialPrecomputed = scoreAndProjectExperience(
      { ...exp5, precomputedDistanceMeters: 50 },
      defaultFilters(),
    ).projected;
    assert.equal(
      withAdversarialPrecomputed.score.distanceScore,
      withCentroidOnly.score.distanceScore,
    );
    assert.equal(withAdversarialPrecomputed.distanceKm, null);
  });
});
