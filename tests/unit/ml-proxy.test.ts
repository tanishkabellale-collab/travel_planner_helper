import { describe, expect, it } from "vitest";
import { matchEmergencyKeyword } from "@/lib/ml/emergency-keywords";

describe("Deterministic emergency keyword override (no ML)", () => {
  it("matches English, Hindi, Marathi, and Hinglish emergency phrases", () => {
    expect(matchEmergencyKeyword("call 112 now")).toBe("112");
    expect(matchEmergencyKeyword("bachao help")).toBe("bachao");
    expect(matchEmergencyKeyword("पुलिस बुलाओ")).toBe("पुलिस बुलाओ");
    expect(matchEmergencyKeyword("आणीबाणी आहे")).toBe("आणीबाणी");
  });

  it("does not trigger on normal travel rule questions", () => {
    expect(matchEmergencyKeyword("What is HDFC debit card forex markup?")).toBeNull();
    expect(matchEmergencyKeyword("Flight cancelled 4 hours before departure")).toBeNull();
  });
});
