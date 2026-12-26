import Link from "next/link";
import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-[820px] px-4 py-6 lg:px-8 space-y-6">
      <article className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Shield className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold text-[var(--maroon)]">
              Privacy Notice (Draft)
            </h1>
            <p className="text-[14px] text-[var(--ink-muted)]">
              Designed for India&apos;s DPDP Act &amp; 2025 Rules. Review with a legal
              advisor before public launch.
            </p>
          </div>
        </div>

        <section className="space-y-2 text-[16px]">
          <h2 className="font-heading text-[24px] font-bold text-[var(--maroon)]">
            What we collect
          </h2>
          <p>
            Only the minimum needed: email and display name if you sign in, plus
            places you choose to save, trips you create, and fact reports you
            submit.
          </p>
        </section>

        <section className="space-y-2 text-[16px]">
          <h2 className="font-heading text-[24px] font-bold text-[var(--maroon)]">
            What we never log or store
          </h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Health details or medical histories</li>
            <li>Background or continuous location tracking</li>
            <li>Menu photos (kept strictly in your browser)</li>
            <li>Image EXIF / GPS metadata on admin uploads (stripped via sharp)</li>
          </ul>
        </section>

        <section className="space-y-2 text-[16px]">
          <h2 className="font-heading text-[24px] font-bold text-[var(--maroon)]">
            Your rights
          </h2>
          <p>
            You may export your data via <code>GET /api/me/export</code> or
            delete your account via <code>DELETE /api/me</code> when connected to
            Supabase.
          </p>
        </section>

        <div className="pt-2 flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/api/me/export">Download my data (JSON)</Link>
          </Button>
          <Button asChild variant="primary">
            <Link href="/explore">Back to Explore</Link>
          </Button>
        </div>
      </article>
    </div>
  );
}
