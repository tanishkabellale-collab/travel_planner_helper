import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { PlaceDetailClient } from "@/features/places/place-detail-client";

export const dynamic = "force-dynamic";

export default async function PlaceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const repo = getRepository();
  const [place, user] = await Promise.all([
    repo.getPlaceById(id),
    getSessionUser(),
  ]);

  if (!place) {
    notFound();
  }

  const savedIds = user ? await repo.listSavedPlaceIds(user.id) : [];

  return (
    <div className="mx-auto max-w-[780px] px-4 py-6 lg:px-8">
      <Link
        href="/explore"
        className="mb-4 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-[var(--maroon)] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Explore Pune
      </Link>
      <PlaceDetailClient
        initialPlace={place}
        initialSaved={savedIds.includes(place.id)}
      />
    </div>
  );
}
