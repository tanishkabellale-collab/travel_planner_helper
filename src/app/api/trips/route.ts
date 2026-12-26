import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { apiError, formatZodError } from "@/lib/validation";

export interface TripRecord {
  id: string;
  user_id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  created_at: string;
}

const g = globalThis as typeof globalThis & { __travelerlyTrips?: TripRecord[] };
const tripStore = g.__travelerlyTrips ?? (g.__travelerlyTrips = []);

const createTripSchema = z.object({
  title: z.string().trim().min(2).max(120),
  start_date: z.string().trim().max(20).optional().nullable(),
  end_date: z.string().trim().max(20).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export function getTripByIdForUser(tripId: string, userId: string): TripRecord | null {
  const trip = tripStore.find((t) => t.id === tripId);
  if (!trip || trip.user_id !== userId) return null;
  return trip;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError(401, "sign_in_required", "Please sign in to view your trips.");
  const items = tripStore.filter((t) => t.user_id === user.id);
  return NextResponse.json({ items, mode: user.isDemo ? "demo" : "supabase" }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return apiError(401, "sign_in_required", "Please sign in to create a trip.");
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "invalid_input", "Request body must be valid JSON.");
  }
  const parsed = createTripSchema.safeParse(body);
  if (!parsed.success) return apiError(400, "invalid_input", formatZodError(parsed.error));

  const trip: TripRecord = {
    id: crypto.randomUUID(),
    user_id: user.id,
    title: parsed.data.title,
    start_date: parsed.data.start_date || null,
    end_date: parsed.data.end_date || null,
    notes: parsed.data.notes || null,
    created_at: new Date().toISOString(),
  };
  tripStore.unshift(trip);
  return NextResponse.json({ item: trip }, { status: 201 });
}
