import { describe, expect, it } from "vitest";
import { isDemoAdminAllowedForEnv } from "@/lib/auth/session";

describe("Part A #4: Demo admin blocked in production regardless of headers", () => {
  it("denies demo admin when NODE_ENV=production even with localhost Host", () => {
    expect(
      isDemoAdminAllowedForEnv({ NODE_ENV: "production" }, "localhost:3000")
    ).toBe(false);
    expect(
      isDemoAdminAllowedForEnv({ NODE_ENV: "production" }, "127.0.0.1:3000")
    ).toBe(false);
  });

  it("denies demo admin on Vercel even in preview or non-production NODE_ENV", () => {
    expect(
      isDemoAdminAllowedForEnv({ NODE_ENV: "development", VERCEL: "1" }, "localhost:3000")
    ).toBe(false);
    expect(
      isDemoAdminAllowedForEnv({ NODE_ENV: "development", VERCEL_ENV: "preview" }, "localhost:3000")
    ).toBe(false);
  });

  it("denies demo admin for non-local Host in development", () => {
    expect(
      isDemoAdminAllowedForEnv({ NODE_ENV: "development" }, "travelerly.example.com")
    ).toBe(false);
  });

  it("allows demo admin only on genuine localhost in development", () => {
    expect(
      isDemoAdminAllowedForEnv({ NODE_ENV: "development" }, "127.0.0.1:3000")
    ).toBe(true);
    expect(
      isDemoAdminAllowedForEnv({ NODE_ENV: "development" }, "localhost:3000")
    ).toBe(true);
  });
});
