import { alias } from "drizzle-orm/pg-core";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { ApiButton, NoteActionButton, RescheduleButton } from "@/components/dashboard/actions";
import { PageHeader, StatusPill } from "@/components/ui/misc";
import { pageAdmin } from "@/lib/auth/page";
import { VISIT_STATUS_LABEL, slotLabel } from "@/lib/constants";
import { db, t } from "@/lib/db";
import type { VisitStatus } from "@/lib/db/schema";
import { displayPhone, formatDate, propertyHref } from "@/lib/format";

export const metadata = { title: "Visit bookings" };

export default async function AdminVisitsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await pageAdmin("/admin/visits");
  const { status } = await searchParams;
  const owner = alias(t.users, "owner");
  const rows = await db
    .select({ v: t.visitBookings, title: t.properties.title, slug: t.properties.slug, code: t.properties.listingCode, ownerName: owner.name })
    .from(t.visitBookings)
    .innerJoin(t.properties, eq(t.visitBookings.propertyId, t.properties.id))
    .innerJoin(owner, eq(t.visitBookings.ownerId, owner.id))
    .where(status && status in VISIT_STATUS_LABEL ? eq(t.visitBookings.status, status as VisitStatus) : undefined)
    .orderBy(desc(t.visitBookings.visitDate), desc(t.visitBookings.createdAt))
    .limit(200);

  return (
    <div>
      <PageHeader eyebrow="Leads" title="Visit bookings" />
      <div className="mb-4 flex flex-wrap gap-2">
        {[["", "All"], ...Object.entries(VISIT_STATUS_LABEL)].map(([v, l]) => (
          <Link key={v} href={v ? `/admin/visits?status=${v}` : "/admin/visits"} className="chip h-8 text-xs" data-active={(status ?? "") === v}>
            {l}
          </Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="card p-8 text-center text-muted">No visit bookings yet.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map(({ v, title, slug, code, ownerName }) => (
            <li key={v.id} className="card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill tone={v.status === "confirmed" ? "mint" : v.status === "pending" ? "warn" : "neutral"}>{VISIT_STATUS_LABEL[v.status]}</StatusPill>
                <span className="font-mono text-xs font-bold">{v.reference}</span>
                <span className="text-sm font-semibold">
                  {formatDate(v.visitDate)} · {slotLabel(v.timeSlot)}
                </span>
              </div>
              <Link href={propertyHref({ slug, listingCode: code })} className="mt-1 block font-semibold hover:text-accent">
                {title}
              </Link>
              <p className="text-sm text-muted">
                Visitor: {v.visitorName} ({displayPhone(v.phone)}) · Owner: {ownerName}
              </p>
              {["pending", "confirmed", "rescheduled"].includes(v.status) && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                  {v.status !== "confirmed" && (
                    <ApiButton url={`/api/visits/${v.id}`} method="PATCH" body={{ action: "confirm" }} success="Visit confirmed." className="btn btn-primary btn-sm">
                      Confirm
                    </ApiButton>
                  )}
                  <RescheduleButton visitId={v.id} propertyId={v.propertyId} />
                  <NoteActionButton label="Cancel" title="Cancel visit" url={`/api/visits/${v.id}`} body={{ action: "cancel" }} className="btn btn-danger btn-sm" submitLabel="Cancel visit" success="Visit cancelled." />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
