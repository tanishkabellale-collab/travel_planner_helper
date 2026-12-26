import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEMO_PLACES } from "@/lib/db/seed-data";

describe("Part A #6, #8, #10: Credits page, seed.sql parity, and clean catch-all", () => {
  it("keeps supabase/seed.sql in parity with all 8 DEMO_PLACES", () => {
    const sql = fs.readFileSync(path.join(process.cwd(), "supabase", "seed.sql"), "utf8");
    for (const p of DEMO_PLACES) {
      expect(sql, `missing ${p.name}`).toContain(p.id);
    }
  });

  it("removes dead shadowed routes from src/app/[...slug]/page.tsx", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src", "app", "[...slug]", "page.tsx"), "utf8");
    expect(src).not.toContain("PLANNED_ROUTES");
    expect(src).not.toContain("companions");
  });

  it("provides a real /credits page route", () => {
    expect(fs.existsSync(path.join(process.cwd(), "src", "app", "credits", "page.tsx"))).toBe(true);
  });
});
