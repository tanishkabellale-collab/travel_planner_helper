import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { canAccessAdmin, getSessionUser } from "@/lib/auth/session";
import { getRepository } from "@/lib/db/repository";
import { AdminQueueClient } from "@/features/admin/admin-queue-client";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  const allowed = await canAccessAdmin(user);

  if (!allowed) {
    return (
      <div className="mx-auto max-w-[600px] px-4 py-12">
        <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 text-center sm:p-8">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--danger-bg)] text-[var(--danger)]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-heading text-[32px] font-bold text-[var(--maroon)]">
            Admin access required
          </h1>
          <p className="mt-2 text-[16px] text-[var(--ink-muted)]">
            Only verified admins can approve or reject traveller reports. In Demo
            Mode, admin review is enabled on localhost only.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button asChild variant="primary">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/explore">Back to Explore</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const repo = getRepository();
  const [reports, auditLogs, placeList] = await Promise.all([
    repo.listAdminReports("pending"),
    repo.listAuditLogs(),
    repo.listPlaces({ page: 1, limit: 50, sort: "name" }),
  ]);

  return (
    <AdminQueueClient
      initialReports={reports}
      initialAuditLogs={auditLogs}
      initialPlaces={placeList.items}
      mode={repo.mode}
    />
  );
}
