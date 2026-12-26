import { getRepository } from "@/lib/db/repository";
import { DoctorFinderClient } from "@/features/doctors/doctor-finder-client";

export const dynamic = "force-dynamic";

export default async function DoctorsPage() {
  const repo = getRepository();
  const res = await repo.listPlaces({ page: 1, limit: 50 });
  return <DoctorFinderClient places={res.items} />;
}
