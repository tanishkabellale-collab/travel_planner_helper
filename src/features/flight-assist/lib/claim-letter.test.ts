import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildAirlineClaimLetter } from "./claim-letter";
import { evaluateFlightRights } from "./flight-rules";

describe("Feature #15 Flight Assist — claim letter generator", () => {
  it("generates a formal Nodal Officer / AirSewa letter citing the exact rule and user details", () => {
    const result = evaluateFlightRights({
      incident: "baggage",
      scope: "domestic",
      notice: "bag_lost_or_damaged",
    });

    const letter = buildAirlineClaimLetter(
      result,
      {
        passengerName: "Asha Kulkarni",
        airlineName: "IndiGo",
        flightNumber: "6E-512",
        pnr: "ABC123",
        travelDate: "2026-12-28",
        route: "PNQ → DEL",
        pirOrRef: "PIR-PNQ-441",
        extraNotes: "Suitcase handle snapped and wheel missing.",
      },
      ["Checked baggage tag sticker and boarding pass"],
    );

    assert.match(letter.subject, /6E-512/);
    assert.match(letter.subject, /ABC123/);
    assert.match(letter.body, /Asha Kulkarni/);
    assert.match(letter.body, /PIR-PNQ-441/);
    assert.match(letter.body, /Rs\. 20,000 per passenger/);
    assert.match(letter.body, /airsewa\.gov\.in/);
    assert.match(letter.body, /Checked baggage tag sticker and boarding pass/);
  });

  it("uses explicit bracket placeholders when optional passenger fields are blank", () => {
    const result = evaluateFlightRights({
      incident: "cancellation",
      scope: "domestic",
      notice: "lt_24h",
      blockTimeHours: 3,
    });

    const letter = buildAirlineClaimLetter(
      result,
      {
        passengerName: "",
        airlineName: " ",
        flightNumber: "",
        pnr: "",
        travelDate: "",
        route: "",
      },
      [],
    );

    assert.match(letter.body, /\[Your Full Name\]/);
    assert.match(letter.body, /\[PNR \/ Booking Ref\]/);
    assert.match(letter.body, /INR 10,000/);
  });
});
