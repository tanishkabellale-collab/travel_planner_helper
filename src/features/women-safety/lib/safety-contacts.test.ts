import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  detectEmergencyTrigger,
  parseTrustedContactsJson,
  serializeTrustedContacts,
} from "./safety-contacts";

describe("Feature #2 Women-First Safety — contacts backup & emergency keyword guard", () => {
  it("detects English, Hindi, Marathi, and Hinglish emergency phrases deterministically", () => {
    assert.ok(detectEmergencyTrigger("Someone is following me, call police"));
    assert.ok(detectEmergencyTrigger("bachao madad chahiye"));
    assert.ok(detectEmergencyTrigger("बचाओ"));
    assert.ok(detectEmergencyTrigger("वाचवा पोलीस बोलवा"));
    assert.equal(detectEmergencyTrigger("best cafes near FC Road"), null);
  });

  it("round-trips trusted contacts JSON and rejects invalid or empty payloads safely", () => {
    const sample = [{ id: "1", name: "Sister", phone: "+91 9876543210", relation: "Family" }];
    const parsed = parseTrustedContactsJson(serializeTrustedContacts(sample));
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.contacts.length, 1);
      assert.equal(parsed.contacts[0]?.name, "Sister");
    }

    assert.equal(parseTrustedContactsJson("not json").ok, false);
    assert.equal(parseTrustedContactsJson("{}").ok, false);
    assert.equal(parseTrustedContactsJson(JSON.stringify([{ name: "NoPhone", phone: "" }])).ok, false);
  });
});
