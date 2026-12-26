import { getRepository } from "@/lib/db/repository";
import { StandaloneReportClient } from "@/features/places/standalone-report-client";

export const dynamic = "force-dynamic";

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ place?: string }>;
}) {
  const sp = await searchParams;
  const repo = getRepository();
  const result = await repo.listPlaces({ page: 1, limit: 50, sort: "name" });

  return (
    <div className="mx-auto max-w-[740px] px-4 py-6 lg:px-8">
      <StandaloneReportClient
        places={result.items}
        initialPlaceId={sp.place}
      />
    </div>
  );
}
