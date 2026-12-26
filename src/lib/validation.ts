import { NextResponse } from "next/server";
import { z } from "zod";
import type { ApiErrorBody, ApiErrorCode } from "./types";

export const placeTypeSchema = z.enum([
  "doctor",
  "wifi",
  "charging",
  "access",
  "hospital",
  "cafe",
  "stay",
  "transit",
]);

export const factValueSchema = z.union([
  z.string().max(200),
  z.number().finite().min(0).max(1_000_000),
  z.boolean(),
  z.array(z.string().trim().min(1).max(60)).max(20),
]);

export const placeQuerySchema = z.object({
  type: placeTypeSchema.optional(),
  q: z.string().trim().max(120).optional(),
  city: z.string().trim().max(80).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius: z.coerce.number().int().min(100).max(50_000).optional(),
  filters: z
    .string()
    .max(300)
    .optional()
    .transform((raw) =>
      raw
        ? raw
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : []
    ),
  sort: z
    .enum(["recommended", "verified_first", "distance", "name"])
    .optional()
    .default("recommended"),
  page: z.coerce.number().int().min(1).max(100).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(25),
});

export const createReportSchema = z.object({
  place_id: z.string().uuid("Please choose a valid place."),
  fact_id: z.string().uuid().optional().nullable(),
  fact_key: z
    .string()
    .trim()
    .min(2, "Please choose a fact to report.")
    .max(50)
    .regex(/^[a-z0-9_]+$/, "Fact key must use lowercase letters, numbers, or underscores."),
  value: factValueSchema,
  note: z
    .string()
    .trim()
    .max(500, "Note must be 500 characters or fewer.")
    .optional()
    .nullable(),
});

export const reviewReportSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  reason: z
    .string()
    .trim()
    .max(400, "Reason must be 400 characters or fewer.")
    .optional()
    .nullable(),
});

export const uuidParamSchema = z.string().uuid("Invalid identifier format.");

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string
): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function formatZodError(err: z.ZodError): string {
  const first = err.issues[0];
  if (!first) return "Please check the submitted fields.";
  const path = first.path.length > 0 ? `${first.path.join(".")}: ` : "";
  return `${path}${first.message}`;
}
