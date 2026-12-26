import { beforeEach, describe, expect, it } from "vitest";
import { DemoRepository, resetDemoStoreForTests } from "@/lib/db/demo-repository";
import { DEMO_ADMIN_ID } from "@/lib/db/seed-data";

describe("Part A #7 & #9: Real OSM Pune records and Admin Place Editor", () => {
  beforeEach(() => {
    resetDemoStoreForTests();
  });

  it("loads real OSM Pune records with is_demo=false, external_url, and zero verified invented facts", async () => {
    const repo = new DemoRepository();
    const res = await repo.listPlaces({ page: 1, limit: 50 });
    const osmRows = res.items.filter((p) => !p.is_demo);

    expect(osmRows.length).toBe(16);
    for (const row of osmRows) {
      expect(row.external_url).toContain("https://www.openstreetmap.org/");
      expect(row.source_licence).toBe("ODbL");
      for (const f of row.facts) {
        expect(f.status).not.toBe("verified");
      }
    }
    expect(osmRows.some((p) => p.type === "doctor" || p.type === "hospital")).toBe(true);
  });

  it("updates place fields via admin updatePlace and records audit log entry", async () => {
    const repo = new DemoRepository();
    const id = "20000000-0000-4000-8000-000000000001";
    const updated = await repo.updatePlace({
      id,
      name: "Deccan Courtyard Cafe Updated (Demo)",
      admin_id: DEMO_ADMIN_ID,
    });
    expect(updated.name).toBe("Deccan Courtyard Cafe Updated (Demo)");
    const logs = await repo.listAuditLogs();
    expect(logs[0]?.action).toBe("edit_place");
  });
});
