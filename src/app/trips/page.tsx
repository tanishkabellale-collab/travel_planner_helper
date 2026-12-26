import { getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { TripsClient } from "@/features/trips/trips-client";

export const dynamic = "force-dynamic";

export default async function TripsPage() {
  const user = await getSessionUser();
  const repo = getRepository();
  const initialTrips = user ? await repo.listTripsByUser(user.id) : [];
  return <TripsClient initialTrips={initialTrips} />;
}
