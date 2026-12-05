import { alias } from "drizzle-orm/pg-core";
import { desc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { AssignEnquiry, SimpleStatusSelect } from "@/components/admin/admin-actions";
import { PageHeader } from "@/components/ui/misc";
import { pageAdmin } from "@/lib/auth/page";
import { CONTACT_PREF_LABEL, ENQUIRY_STATUS_LABEL } from "@/lib/constants";
import { db, t } from "@/lib/db";
import type { EnquiryStatus } from "@/lib/db/schema";
import { displayPhone, formatDateTime, propertyHref } from "@/lib/format";

export const metadata = { title: "Enquiries" };

export default async function AdminEnquiriesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await pageAdmin("/admin/enquiries");
  const { status } = await searchParams;
  const owner = alias(t.users, "owner");
  const rows = await db
    .select({ e: t.enquiries, title: t.properties.title, slug: t.properties.slug, code: t.properties.listingCode, ownerName: owner.name })
    .from(t.enquiries)
    .innerJoin(t.properties, eq(t.enquiries.propertyId, t.properties.id))
    .innerJoin(owner, eq(t.enquiries.ownerId, owner.id))
    .where(status && status in ENQUIRY_STATUS_LABEL ? eq(t.enquiries.status, status as EnquiryStatus) : undefined)
    .orderBy(desc(t.enquiries.createdAt))
    .limit(200);
  const staff = await db
    .selectDistinct({ id: t.users.id, name: t.users.name })
    .from(t.users)
    .innerJoin(t.userRoles, eq(t.userRoles.userId, t.users.id))
    .where(inArray(t.userRoles.role, ["admin", "agent"]));

  return (
    <div>
      <PageHeader eyebrow="Leads" title="All enquiries">
        Track status and assign enquiries to agents or administrators.
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        {[["", "All"], ...Object.entries(ENQUIRY_STATUS_LABEL)].map(([v, l]) => (
          <Link key={v} href={v ? `/admin/enquiries?status=${v}` : "/admin/enquiries"} className="chip h-8 text-xs" data-active={(status ?? "") === v}>
            {l}
          </Link>
        ))}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-s1">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-s2 text-left text-xs uppercase tracking-wide text-subtle">
            <tr>
              <th className="p-3">Enquiry</th>
              <th className="p-3">Property / owner</th>
              <th className="p-3">From</th>
              <th className="p-3">Status</th>
              <th className="p-3">Assigned to</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-muted">
                  No enquiries yet.
                </td>
              </tr>
            )}
            {rows.map(({ e, title, slug, code, ownerName }) => (
              <tr key={e.id} className="border-t border-line align-top">
                <td className="p-3">
                  <p className="font-mono text-xs font-bold">{e.reference}</p>
                  <p className="text-xs text-subtle">{formatDateTime(e.createdAt)}</p>
                  {e.message && <p className="mt-1 line-clamp-2 max-w-xs text-xs text-muted">{e.message}</p>}
                </td>
                <td className="p-3">
                  <Link href={propertyHref({ slug, listingCode: code })} className="font-semibold hover:text-accent">
                    {title}
                  </Link>
                  <p className="text-xs text-subtle">Owner: {ownerName}</p>
                </td>
                <td className="p-3">
                  {e.name}
                  <p className="text-xs text-subtle">
                    {displayPhone(e.phone)} · {CONTACT_PREF_LABEL[e.contactPreference]}
                  </p>
                </td>
                <td className="p-3">
                  <SimpleStatusSelect url={`/api/enquiries/${e.id}`} value={e.status} options={Object.entries(ENQUIRY_STATUS_LABEL)} />
                </td>
                <td className="p-3">
                  <AssignEnquiry id={e.id} assignedToId={e.assignedToId} staff={staff} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
