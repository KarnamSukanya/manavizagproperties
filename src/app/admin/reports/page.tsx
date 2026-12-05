import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { SimpleStatusSelect } from "@/components/admin/admin-actions";
import { PageHeader } from "@/components/ui/misc";
import { pageAdmin } from "@/lib/auth/page";
import { REPORT_REASON_LABEL } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Reports" };

export default async function AdminReportsPage() {
  await pageAdmin("/admin/reports");
  const rows = await db
    .select({ r: t.listingReports, title: t.properties.title, propertyId: t.properties.id, code: t.properties.listingCode })
    .from(t.listingReports)
    .innerJoin(t.properties, eq(t.listingReports.propertyId, t.properties.id))
    .orderBy(desc(t.listingReports.createdAt))
    .limit(200);
  return (
    <div>
      <PageHeader eyebrow="Listings" title="Reported listings">
        Suspicious, duplicate or incorrect listings reported by users.
      </PageHeader>
      {rows.length === 0 ? (
        <p className="card p-8 text-center text-muted">No reports. 🎉</p>
      ) : (
        <ul className="space-y-3">
          {rows.map(({ r, title, propertyId, code }) => (
            <li key={r.id} className="card flex flex-wrap items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-bold">{REPORT_REASON_LABEL[r.reason]}</p>
                <Link href={`/admin/properties/${propertyId}`} className="text-sm font-semibold text-accent hover:underline">
                  {code} · {title}
                </Link>
                {r.details && <p className="mt-1 text-sm text-muted">{r.details}</p>}
                <p className="mt-1 text-xs text-subtle">
                  {formatDateTime(r.createdAt)}
                  {r.contactEmail && ` · ${r.contactEmail}`}
                </p>
              </div>
              <SimpleStatusSelect
                url={`/api/admin/reports/${r.id}`}
                value={r.status}
                options={[
                  ["open", "Open"],
                  ["reviewed", "Reviewed — action taken"],
                  ["dismissed", "Dismissed"],
                ]}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
