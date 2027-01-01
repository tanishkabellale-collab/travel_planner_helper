import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { parseLocalPickSearchParams } from "@/features/localpicks/lib/localpicks-validation";

describe("Official-First Integration Regression Tests (Features #1, #3, #4, #5, #6)", () => {
  it("Connectivity Finder places official panel before collapsed DemoSimulatorDisclosure", () => {
    const src = readFileSync(
      join(process.cwd(), "src/features/connectivity/components/ConnectivityFinder.tsx"),
      "utf8",
    );
    const officialIdx = src.indexOf("<ConnectivityOfficialPanel");
    const demoIdx = src.indexOf("<DemoSimulatorDisclosure");
    assert.ok(officialIdx > 0 && demoIdx > officialIdx);
  });

  it("PowerMap places verified mobile phone charging panel before collapsed DemoSimulatorDisclosure", () => {
    const src = readFileSync(
      join(process.cwd(), "src/features/powermap/components/PowerMapExplorer.tsx"),
      "utf8",
    );
    const verifiedIdx = src.indexOf("<PowerMapVerifiedPanel");
    const demoIdx = src.indexOf("<DemoSimulatorDisclosure");
    assert.ok(verifiedIdx > 0 && demoIdx > verifiedIdx);
    assert.doesNotMatch(src, /PowerMapOfficialEvPanel/);
  });

  it("Verified Care Finder places official hospitals before collapsed DemoSimulatorDisclosure and reports Information unavailable", () => {
    const explorer = readFileSync(
      join(process.cwd(), "src/features/verified-care/components/CareExplorer.tsx"),
      "utf8",
    );
    const officialIdx = explorer.indexOf("<CareOfficialFacilitiesPanel");
    const demoIdx = explorer.indexOf("<DemoSimulatorDisclosure");
    assert.ok(officialIdx > 0 && demoIdx > officialIdx);

    const panel = readFileSync(
      join(process.cwd(), "src/features/verified-care/components/CareOfficialFacilitiesPanel.tsx"),
      "utf8",
    );
    assert.match(panel, /Doctors, fees, appointment slots &amp; reviews: Information unavailable/);
  });

  it("Menu Lens keeps official panel first and defaults activeTab to scan instead of fictional demo menus", () => {
    const src = readFileSync(
      join(process.cwd(), "src/features/menulens/components/MenuLensExplorer.tsx"),
      "utf8",
    );
    assert.match(src, /<MenuLensOfficialPanel\s*\/>/);
    assert.match(src, /useState<ExplorerTab>\("scan"\)/);
    assert.match(src, /Demo Simulator \(Menus A\/B\/C\)/);
  });

  it("Local Picks defaults to official dataset across all six supported states", () => {
    for (const state of [
      "maharashtra",
      "assam",
      "uttar-pradesh",
      "rajasthan",
      "himachal-pradesh",
      "kerala",
    ]) {
      const parsed = parseLocalPickSearchParams(new URLSearchParams({ state }));
      assert.equal(parsed.dataset, "official");
      assert.equal(parsed.state, state);
    }
  });
});
