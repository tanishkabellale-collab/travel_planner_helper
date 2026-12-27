import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseSupportedState,
  pickEffectiveState,
  resolveSupportedState,
  SUPPORTED_STATE_IDS,
} from "@/lib/state-theme";

describe("Centralized State Context & Persistence Helpers (Step 1)", () => {
  it("validates all six supported states case-insensitively", () => {
    assert.equal(SUPPORTED_STATE_IDS.length, 6);
    for (const id of SUPPORTED_STATE_IDS) {
      assert.equal(parseSupportedState(id), id);
      assert.equal(parseSupportedState(`  ${id.toUpperCase()}  `), id);
    }
  });

  it("returns null for missing, empty, or invalid state values instead of forcing Maharashtra", () => {
    assert.equal(parseSupportedState(null), null);
    assert.equal(parseSupportedState(undefined), null);
    assert.equal(parseSupportedState(""), null);
    assert.equal(parseSupportedState("   "), null);
    assert.equal(parseSupportedState("goa"), null);
    assert.equal(parseSupportedState("legacy-state"), null);
  });

  it("prioritizes URL query param over persisted cookie and falls back safely when invalid", () => {
    assert.equal(pickEffectiveState("assam", "kerala"), "assam");
    assert.equal(pickEffectiveState(null, "kerala"), "kerala");
    assert.equal(pickEffectiveState("invalid", "rajasthan"), "rajasthan");
    assert.equal(pickEffectiveState("invalid", "also-invalid"), null);
    assert.equal(pickEffectiveState(null, null), null);
  });

  it("preserves existing Maharashtra and Assam detailed UI resolution", () => {
    assert.equal(resolveSupportedState("maharashtra"), "maharashtra");
    assert.equal(resolveSupportedState("assam"), "assam");
    assert.equal(resolveSupportedState(null), "maharashtra");
  });
});
