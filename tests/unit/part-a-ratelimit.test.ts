import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { resetRateLimitForTests } from "@/lib/rate-limit";
import { POST as translatePost } from "@/app/api/translate/route";

describe("Part A #5: Rate limiting on /api/translate", () => {
  beforeEach(() => {
    resetRateLimitForTests();
  });

  it("returns 429 rate_limited after 15 requests per minute", async () => {
    for (let i = 0; i < 15; i++) {
      const req = new NextRequest("http://127.0.0.1:3000/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.1" },
        body: JSON.stringify({ text: "Poha" }),
      });
      expect((await translatePost(req)).status).toBe(200);
    }

    const blocked = new NextRequest("http://127.0.0.1:3000/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "10.0.0.1" },
      body: JSON.stringify({ text: "Poha" }),
    });
    const res = await translatePost(blocked);
    expect(res.status).toBe(429);
    const json = await res.json();
    expect(json.error?.code).toBe("rate_limited");
  });
});
