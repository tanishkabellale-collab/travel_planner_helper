import { notFound } from "next/navigation";
import { isCompanionsEnabled } from "@/lib/feature-flags";

export default function CompanionsPage() {
  // Feature flag stays strictly OFF until verification, moderation, and legal review complete.
  if (!isCompanionsEnabled()) {
    notFound();
  }
  return (
    <div className="mx-auto max-w-[760px] px-4 py-8">
      <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
        Travel Companions (Opt-in, Adults 18+)
      </h1>
      <p className="mt-2 text-[16px]">Moderation and verification required before launch.</p>
    </div>
  );
}
