import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/menulens/official/route";
import { AppError } from "@/lib/errors";
import { parseMenuLensStateParam } from "./menulens-official";
import {
  filterVerifiedMenuLensSources,
  type MenuLensOfficialSource,
} from "./menulens-official-constants";

const SAMPLE_SOURCES: MenuLensOfficialSource[] = [
  {
    id: 1,
    slug: "fssai-official",
    name: "FSSAI",
    directoryKind: "food_safety_regulator",
    statesCovered: [
      "maharashtra",
      "assam",
      "uttar-pradesh",
      "rajasthan",
      "himachal-pradesh",
      "kerala",
    ],
    sourceUrl: "https://fssai.gov.in/",
    sourceType: "government",
    sourceSpecificity: "root_portal",
    cuisineNotes: "National food-safety regulator.",
    traditionalDishes: [],
    isRestaurantMenu: false,
    menuPricesAvailable: false,
    allergenCertificationAvailable: false,
    nutritionDataAvailable: false,
    verifiedAt: "2026-12-27T00:00:00Z",
    dataStatus: "verified",
  },
  {
    id: 2,
    slug: "kerala-tourism-food",
    name: "Kerala Tourism — Food",
    directoryKind: "state_cuisine_portal",
    statesCovered: ["kerala"],
    sourceUrl: "https://www.keralatourism.org/kerala-food/",
    sourceType: "state-tourism",
    sourceSpecificity: "cuisine_page",
    cuisineNotes: "Traditional cuisine reference.",
    traditionalDishes: ["Sadya"],
    isRestaurantMenu: false,
    menuPricesAvailable: false,
    allergenCertificationAvailable: false,
    nutritionDataAvailable: false,
    verifiedAt: "2026-12-27T00:00:00Z",
    dataStatus: "verified",
  },
  {
    id: 3,
    slug: "unverified-portal",
    name: "Unverified Portal",
    directoryKind: "state_cuisine_portal",
    statesCovered: ["maharashtra"],
    sourceUrl: "https://example.gov.in/",
    sourceType: "state-tourism",
    sourceSpecificity: "root_portal",
    cuisineNotes: "Pending manual check.",
    traditionalDishes: [],
    isRestaurantMenu: false,
    menuPricesAvailable: false,
    allergenCertificationAvailable: false,
    nutritionDataAvailable: false,
    verifiedAt: null,
    dataStatus: "unverified",
  },
];

describe("Menu Lens official cuisine & food-safety sources", () => {
  it("accepts all and the 6 supported states, defaults missing/empty to all, and rejects invalid states", () => {
    assert.equal(parseMenuLensStateParam(null), "all");
    assert.equal(parseMenuLensStateParam(undefined), "all");
    assert.equal(parseMenuLensStateParam(""), "all");
    assert.equal(parseMenuLensStateParam("   "), "all");
    assert.equal(parseMenuLensStateParam("all"), "all");
    assert.equal(parseMenuLensStateParam("kerala"), "kerala");
    assert.equal(parseMenuLensStateParam("HIMACHAL-PRADESH"), "himachal-pradesh");
    assert.equal(parseMenuLensStateParam(" maharashtra "), "maharashtra");

    assert.throws(
      () => parseMenuLensStateParam("invalid-state"),
      (err: unknown) => err instanceof AppError && err.code === "BAD_REQUEST" && err.status === 400,
    );
  });

  it("GET /api/menulens/official returns 400 BAD_REQUEST for invalid state query parameter", async () => {
    const req = new NextRequest("http://localhost:3000/api/menulens/official?state=goa");
    const res = await GET(req);
    assert.equal(res.status, 400);
    const body = (await res.json()) as { ok: boolean; error?: { code: string } };
    assert.equal(body.ok, false);
    assert.equal(body.error?.code, "BAD_REQUEST");
  });

  it("filters by state and excludes unverified entries", () => {
    const allVerified = filterVerifiedMenuLensSources(SAMPLE_SOURCES, "all");
    assert.equal(allVerified.length, 2);

    const kerala = filterVerifiedMenuLensSources(SAMPLE_SOURCES, "kerala");
    assert.equal(kerala.length, 2);

    const maharashtra = filterVerifiedMenuLensSources(SAMPLE_SOURCES, "maharashtra");
    assert.equal(maharashtra.length, 1);
    assert.equal(maharashtra[0]?.slug, "fssai-official");
  });

  it("seed SQL covers all 6 states and enforces zero fabricated menus/prices/allergens/nutrition", () => {
    const sqlPath = join(process.cwd(), "supabase", "seed_menulens_official.sql");
    const sql = readFileSync(sqlPath, "utf8");

    for (const state of [
      "maharashtra",
      "assam",
      "uttar-pradesh",
      "rajasthan",
      "himachal-pradesh",
      "kerala",
    ]) {
      assert.match(sql, new RegExp(`'${state}'`));
    }
    assert.match(sql, /is_restaurant_menu = false/);
    assert.match(sql, /menu_prices_available = false/);
    assert.match(sql, /allergen_certification_available = false/);
    assert.match(sql, /nutrition_data_available = false/);
    assert.match(sql, /Zero fabricated restaurant menus/);
  });
});
