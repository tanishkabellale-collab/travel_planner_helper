import { NextResponse } from "next/server";

export const DHRUV_OPENAPI_SPEC = {
  openapi: "3.1.0",
  info: {
    title: "Safar Go — Verified Travel Rights, Money, Visa & Safety APIs",
    version: "1.0.0",
    description:
      "Public read-only, rate-limited JSON endpoints maintained for Features #2, #12, #14, #15, and #17. Every record includes provenance status, source URL, and last-checked timestamp.",
  },
  paths: {
    "/api/safety/helplines": {
      get: {
        summary: "Official national & regional emergency helplines (#2)",
        parameters: [
          {
            name: "scope",
            in: "query",
            schema: { type: "string", enum: ["all", "national", "local"] },
          },
          { name: "state", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "Official helpline & OSC status records" },
          "400": { description: "Invalid scope parameter" },
          "429": { description: "Rate limit exceeded" },
        },
      },
    },
    "/api/fx": {
      get: {
        summary: "Live INR FX reference rates via ECB/Frankfurter + ExchangeRate-API (#12)",
        responses: {
          "200": { description: "Live or cached daily reference rates (stale flag included)" },
          "429": { description: "Rate limit exceeded" },
          "503": { description: "Upstream providers unreachable and no cached rate available" },
        },
      },
    },
    "/api/visas": {
      get: {
        summary: "Official visa & ILP permit checklist lookup (#14)",
        parameters: [
          {
            name: "mode",
            in: "query",
            required: true,
            schema: { type: "string", enum: ["outbound", "inbound", "domestic"] },
          },
          { name: "country", in: "query", required: true, schema: { type: "string" } },
          {
            name: "purpose",
            in: "query",
            required: true,
            schema: { type: "string", enum: ["tourism", "business", "medical"] },
          },
        ],
        responses: {
          "200": { description: "Checklist, fee display, status, and official source links" },
          "400": { description: "Invalid query parameter" },
          "404": { description: "No official record matched" },
          "429": { description: "Rate limit exceeded" },
        },
      },
    },
    "/api/flights/rights": {
      get: {
        summary: "Deterministic DGCA CAR & baggage rights evaluator (#15)",
        parameters: [
          {
            name: "incident",
            in: "query",
            schema: {
              type: "string",
              enum: ["denied_boarding", "cancellation", "delay", "downgrade", "refund", "baggage"],
            },
          },
          { name: "scope", in: "query", schema: { type: "string", enum: ["domestic", "international"] } },
          { name: "notice", in: "query", schema: { type: "string" } },
          { name: "strict", in: "query", schema: { type: "string", enum: ["1"] } },
        ],
        responses: {
          "200": { description: "Matched rule, citation, evidence list, and official source" },
          "400": { description: "Invalid query parameters when strict=1" },
          "429": { description: "Rate limit exceeded" },
        },
      },
    },
    "/api/insurance/policies": {
      get: {
        summary: "Factual Indian travel insurance policy wordings / CIS (#17)",
        parameters: [
          { name: "q", in: "query", schema: { type: "string" } },
          {
            name: "status",
            in: "query",
            schema: { type: "string", enum: ["verified_official", "needs_verification"] },
          },
        ],
        responses: {
          "200": { description: "Matching insurer wording summaries & IRDAI Bima Bharosa info" },
          "400": { description: "Invalid status filter" },
          "429": { description: "Rate limit exceeded" },
        },
      },
    },
  },
} as const;

export async function GET() {
  return NextResponse.json(DHRUV_OPENAPI_SPEC, {
    headers: {
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
