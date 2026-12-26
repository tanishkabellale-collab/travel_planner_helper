import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { apiError, formatZodError } from "@/lib/validation";

interface SupportCase {
  id: string;
  user_id: string;
  category: string;
  description: string;
  status: "open" | "in_review" | "resolved";
  created_at: string;
}

const g = globalThis as typeof globalThis & { __travelerlyCases?: SupportCase[] };
const casesStore = g.__travelerlyCases ?? (g.__travelerlyCases = []);

const createCaseSchema = z.object({
  category: z.enum(["safety", "scam", "data_error", "account", "other"]),
  description: z.string().trim().min(5).max(800),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, "sign_in_required", "Please sign in to view your cases.");
  const items =
    user.role === "admin"
      ? casesStore
      : casesStore.filter((c) => c.user_id === user.id);
  return NextResponse.json({ items }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, "sign_in_required", "Please sign in to open a support case.");
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "invalid_input", "Request body must be valid JSON.");
  }
  const parsed = createCaseSchema.safeParse(body);
  if (!parsed.success) return apiError(400, "invalid_input", formatZodError(parsed.error));

  const record: SupportCase = {
    id: crypto.randomUUID(),
    user_id: user.id,
    category: parsed.data.category,
    description: parsed.data.description,
    status: "open",
    created_at: new Date().toISOString(),
  };
  casesStore.unshift(record);
  return NextResponse.json({ item: record }, { status: 201 });
}
