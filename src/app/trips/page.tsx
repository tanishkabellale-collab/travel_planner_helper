import { TripsClient } from "@/features/trips/trips-client";

export const dynamic = "force-dynamic";

export default function TripsPage() {
  return <TripsClient initialTrips={[]} />;
}
