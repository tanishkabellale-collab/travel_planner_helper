import { getRepository } from "@/lib/db/repository";
import { AccessibilityExplorerClient } from "@/features/accessibility/accessibility-explorer-client";

export const dynamic = "force-dynamic";

export default async function AccessibilityPage() {
  const repo = getRepository();
  const result = await repo.listPlaces({ page: 1, limit: 50, sort: "verified_first" });
  return <AccessibilityExplorerClient places={result.items} />;
}
