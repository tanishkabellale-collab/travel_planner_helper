import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_FLIGHT_INPUT,
  evaluateFlightRights,
  FLIGHT_OFFICIAL_SOURCES,
  FLIGHT_RULES_STALE_DAYS,
  formatCheckedDate,
  isRecordStale,
  parseFlightQueryParams,
  serializeFlightQueryParams,
  validateFlightRuleInput,
} from "../index";

describe("Feature #15 Flight & Baggage Assist — deterministic rules engine", () => {
  it("handles all denied boarding branches accurately", () => {
    const within1h = evaluateFlightRights({
      incident: "denied_boarding",
      scope: "domestic",
      notice: "alt_within_1h",
    });
    assert.equal(within1h.status, "verified_official");
    assert.match(within1h.compensationRule, /No financial compensation/i);

    const within24h = evaluateFlightRights({
      incident: "denied_boarding",
      scope: "domestic",
      notice: "alt_1h_to_24h",
    });
    assert.match(within24h.compensationRule, /200%.*10,000/);

    const after24h = evaluateFlightRights({
      incident: "denied_boarding",
      scope: "domestic",
      notice: "alt_gt_24h",
    });
    assert.match(after24h.compensationRule, /400%.*20,000/);

    const declined = evaluateFlightRights({
      incident: "denied_boarding",
      scope: "international",
      notice: "passenger_declines_alt",
    });
    assert.match(declined.entitlement, /Full refund/i);
    assert.match(declined.compensationRule, /20,000/);
    assert.ok(declined.exceptions.some((item) => item.includes("3.6.1")));
  });

  it("handles cancellation notice windows, block-time tiers, force majeure, and missing contact details", () => {
    assert.match(
      evaluateFlightRights({
        incident: "cancellation",
        scope: "domestic",
        notice: "gt_2w",
      }).compensationRule,
      /No additional cash compensation/i,
    );
    assert.match(
      evaluateFlightRights({
        incident: "cancellation",
        scope: "domestic",
        notice: "24h_to_2w",
      }).compensationRule,
      /No additional cash compensation/i,
    );

    assert.match(
      evaluateFlightRights({
        incident: "cancellation",
        scope: "domestic",
        notice: "lt_24h",
        blockTimeHours: 1,
      }).compensationRule,
      /5,000/,
    );
    assert.match(
      evaluateFlightRights({
        incident: "cancellation",
        scope: "domestic",
        notice: "lt_24h",
        blockTimeHours: 2,
      }).compensationRule,
      /7,500/,
    );
    assert.match(
      evaluateFlightRights({
        incident: "cancellation",
        scope: "domestic",
        notice: "lt_24h",
        blockTimeHours: 3,
      }).compensationRule,
      /10,000/,
    );

    const extraordinary = evaluateFlightRights({
      incident: "cancellation",
      scope: "domestic",
      notice: "lt_24h",
      extraordinaryCircumstance: true,
    });
    assert.match(extraordinary.citation, /3\.3\.4/);
    assert.match(extraordinary.compensationRule, /No additional cash compensation/i);

    const noContact = evaluateFlightRights({
      incident: "cancellation",
      scope: "domestic",
      notice: "lt_24h",
      contactDetailsProvided: false,
    });
    assert.match(noContact.citation, /3\.3\.3/);
    assert.match(noContact.compensationRule, /omitted at booking/i);
  });

  it("handles delay thresholds, >6h domestic option, overnight hotel care, and force majeure exemption", () => {
    assert.match(
      evaluateFlightRights({
        incident: "delay",
        scope: "domestic",
        notice: "delay_2h_to_6h",
        extraordinaryCircumstance: true,
      }).citation,
      /3\.4\.4/,
    );

    assert.match(
      evaluateFlightRights({
        incident: "delay",
        scope: "domestic",
        notice: "delay_gt_24h",
      }).entitlement,
      /hotel accommodation/i,
    );

    assert.match(
      evaluateFlightRights({
        incident: "delay",
        scope: "domestic",
        notice: "delay_gt_6h_night",
      }).entitlement,
      /hotel accommodation/i,
    );

    assert.match(
      evaluateFlightRights({
        incident: "delay",
        scope: "domestic",
        notice: "delay_gt_6h",
      }).citation,
      /3\.4\.2/,
    );

    assert.match(
      evaluateFlightRights({
        incident: "delay",
        scope: "domestic",
        notice: "delay_2h_to_6h",
        blockTimeHours: 2,
      }).entitlement,
      /2 hours/,
    );
    assert.match(
      evaluateFlightRights({
        incident: "delay",
        scope: "domestic",
        notice: "delay_2h_to_6h",
        blockTimeHours: 4,
      }).entitlement,
      /3 hours/,
    );
    assert.match(
      evaluateFlightRights({
        incident: "delay",
        scope: "international",
        notice: "delay_2h_to_6h",
        blockTimeHours: 7,
      }).entitlement,
      /4 hours/,
    );
  });

  it("handles involuntary downgrades across domestic and international distance slabs", () => {
    assert.match(
      evaluateFlightRights({
        incident: "downgrade",
        scope: "domestic",
        notice: "lt_24h",
      }).title,
      /75%/,
    );
    assert.match(
      evaluateFlightRights({
        incident: "downgrade",
        scope: "international",
        notice: "lt_24h",
        distanceKm: 1200,
      }).title,
      /30%/,
    );
    assert.match(
      evaluateFlightRights({
        incident: "downgrade",
        scope: "international",
        notice: "lt_24h",
        distanceKm: 2500,
      }).title,
      /50%/,
    );
    assert.match(
      evaluateFlightRights({
        incident: "downgrade",
        scope: "international",
        notice: "lt_24h",
        distanceKm: 5000,
      }).title,
      /75%/,
    );
  });

  it("handles refund rules and flags DGCA Part II look-in & name-correction verification caveats", () => {
    assert.match(
      evaluateFlightRights({
        incident: "refund",
        scope: "domestic",
        notice: "card_refund",
      }).entitlement,
      /7 days/,
    );
    assert.match(
      evaluateFlightRights({
        incident: "refund",
        scope: "domestic",
        notice: "cash_refund",
      }).entitlement,
      /immediately/,
    );
    assert.match(
      evaluateFlightRights({
        incident: "refund",
        scope: "domestic",
        notice: "agent_refund",
      }).entitlement,
      /21 working days/,
    );

    const lookin = evaluateFlightRights({
      incident: "refund",
      scope: "domestic",
      notice: "lookin_48h",
    });
    assert.equal(lookin.status, "needs_verification");
    assert.match(lookin.citation, /3\(e\)/);
    assert.match(lookin.compensationRule, /5 days.*15 days/);
    assert.ok(lookin.exceptions.some((item) => item.includes("22 May 2008")));

    const nameFix = evaluateFlightRights({
      incident: "refund",
      scope: "domestic",
      notice: "name_error_24h",
    });
    assert.equal(nameFix.status, "needs_verification");
    assert.match(nameFix.citation, /3\(l\)/);
    assert.ok(nameFix.exceptions.some((item) => item.includes("not transferable")));
  });

  it("returns verified 1,519 SDR international cap (noting 1,131 SDR lag) and Rs. 20,000 domestic cap", () => {
    const internationalBag = evaluateFlightRights({
      incident: "baggage",
      scope: "international",
      notice: "bag_lost_or_damaged",
    });
    assert.equal(internationalBag.status, "verified_official");
    assert.equal(internationalBag.sourceId, "montreal_convention");
    assert.match(internationalBag.compensationRule, /1,519 SDR/);
    assert.ok(internationalBag.eligibilityNotes.some((n) => n.includes("1,131 SDR")));
    assert.doesNotMatch(JSON.stringify(internationalBag), /HTTP 403/i);
    assert.equal(
      FLIGHT_OFFICIAL_SOURCES.montreal_convention.sourceUrl,
      "https://otc-cta.gc.ca/eng/limits-liability-passengers-and-goods",
    );

    const domesticBag = evaluateFlightRights({
      incident: "baggage",
      scope: "domestic",
      notice: "bag_lost_or_damaged",
    });
    assert.equal(domesticBag.status, "verified_official");
    assert.equal(domesticBag.sourceId, "sansad_baggage_2026");
    assert.match(domesticBag.compensationRule, /Rs\. 20,000 per passenger/);
    assert.match(domesticBag.compensationRule, /Rs\. 350\/kg/);
  });

  it("rejects invalid rule inputs and safely normalizes malformed URL query parameters", () => {
    assert.throws(
      () =>
        validateFlightRuleInput({
          incident: "unknown_incident" as never,
          scope: "domestic",
          notice: "lt_24h",
        }),
      RangeError,
    );
    assert.throws(
      () =>
        validateFlightRuleInput({
          incident: "baggage",
          scope: "domestic",
          notice: "lt_24h",
        }),
      RangeError,
    );
    assert.throws(
      () =>
        validateFlightRuleInput({
          incident: "cancellation",
          scope: "domestic",
          notice: "lt_24h",
          blockTimeHours: -2,
        }),
      RangeError,
    );
    assert.throws(
      () =>
        validateFlightRuleInput({
          incident: "downgrade",
          scope: "international",
          notice: "lt_24h",
          distanceKm: Number.NaN,
        }),
      RangeError,
    );

    const malformed = parseFlightQueryParams(
      new URLSearchParams(
        "incident=baggage&scope=galactic&notice=lt_24h&blockTime=-5&distanceKm=abc&extraordinary=maybe",
      ),
    );
    assert.equal(malformed.hadInvalidParams, true);
    assert.equal(malformed.input.incident, "baggage");
    assert.equal(malformed.input.scope, "domestic");
    assert.equal(malformed.input.notice, "bag_lost_or_damaged");
    assert.equal(malformed.input.blockTimeHours, DEFAULT_FLIGHT_INPUT.blockTimeHours);

    const roundTrip = serializeFlightQueryParams({
      ...DEFAULT_FLIGHT_INPUT,
      incident: "delay",
      notice: "delay_gt_6h",
      blockTimeHours: 4,
      extraordinaryCircumstance: true,
    });
    assert.equal(roundTrip.get("incident"), "delay");
    assert.equal(roundTrip.get("notice"), "delay_gt_6h");
    assert.equal(roundTrip.get("extraordinary"), "true");
  });

  it("evaluates 30-day source freshness boundaries and missing check dates safely", () => {
    const checkedMs = new Date("2026-12-26T14:05:31.001Z").getTime();

    const fresh = isRecordStale(
      FLIGHT_OFFICIAL_SOURCES.dgca_m4.fetchedAt,
      FLIGHT_RULES_STALE_DAYS,
      checkedMs + 10 * 24 * 60 * 60 * 1000,
    );
    assert.equal(fresh.stale, false);
    assert.equal(fresh.ageDays, 10);

    const boundary = isRecordStale(
      FLIGHT_OFFICIAL_SOURCES.dgca_m4.fetchedAt,
      FLIGHT_RULES_STALE_DAYS,
      checkedMs + 30 * 24 * 60 * 60 * 1000,
    );
    assert.equal(boundary.stale, false);

    const expired = isRecordStale(
      FLIGHT_OFFICIAL_SOURCES.dgca_m4.fetchedAt,
      FLIGHT_RULES_STALE_DAYS,
      checkedMs + 31 * 24 * 60 * 60 * 1000,
    );
    assert.equal(expired.stale, true);
    assert.equal(expired.ageDays, 31);

    const missing = isRecordStale(null, FLIGHT_RULES_STALE_DAYS, checkedMs);
    assert.equal(missing.stale, true);
    assert.equal(missing.ageDays, null);
    assert.equal(formatCheckedDate(null), "Not verified / Unknown");
  });
});
