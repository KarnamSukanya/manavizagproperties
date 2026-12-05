import { and, count, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import Link from "next/link";
import { PageHeader } from "@/components/ui/misc";
import { pageAdmin } from "@/lib/auth/page";
import { db, t } from "@/lib/db";
import { formatNumber, propertyHref } from "@/lib/format";

export const metadata = { title: "Overview" };

function Tile({ label, value, href, tone }: { label: string; value: number; href?: string; tone?: "warn" }) {
  const inner = (
    <>
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-1 text-3xl font-extrabold tabular-nums">{formatNumber(value)}</p>
    </>
  );
  const cls = `card p-5 ${tone === "warn" && value > 0 ? "border-warning bg-warning/10" : ""} ${href ? "transition hover:shadow-[var(--shadow-soft)]" : ""}`;
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export default async function AdminHome() {
  await pageAdmin("/admin");
  const P = t.properties;
  const [byStatus, byPurpose, [users], [enquiries], [visits], topLocations, topViewed, [openReports]] = await Promise.all([
    db.select({ status: P.status, n: sql<number>`count(*)::int` }).from(P).groupBy(P.status),
    db.select({ purpose: P.purpose, n: sql<number>`count(*)::int` }).from(P).where(eq(P.status, "approved")).groupBy(P.purpose),
    db.select({ n: count() }).from(t.users),
    db.select({ n: count() }).from(t.enquiries),
    db.select({ n: count() }).from(t.visitBookings).where(inArray(t.visitBookings.status, ["pending", "confirmed", "rescheduled"])),
    db
      .select({ name: t.localities.name, slug: t.localities.slug, n: sql<number>`count(*)::int` })
      .from(t.searchLogs)
      .innerJoin(t.localities, eq(t.searchLogs.localityId, t.localities.id))
      .where(isNotNull(t.searchLogs.localityId))
      .groupBy(t.localities.name, t.localities.slug)
      .orderBy(desc(sql`count(*)`))
      .limit(8),
    db
      .select({ id: P.id, title: P.title, slug: P.slug, listingCode: P.listingCode, views: P.viewCount })
      .from(P)
      .where(and(eq(P.status, "approved"), sql`${P.viewCount} > 0`))
      .orderBy(desc(P.viewCount))
      .limit(8),
    db.select({ n: count() }).from(t.listingReports).where(eq(t.listingReports.status, "open")),
  ]);
  const s = (k: string) => byStatus.find((r) => r.status === k)?.n ?? 0;
  const total = byStatus.reduce((a, r) => a + r.n, 0);
  const rentals = byPurpose.find((r) => r.purpose === "rent")?.n ?? 0;
  const leases = byPurpose.find((r) => r.purpose === "lease")?.n ?? 0;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Admin" title="Platform overview">
        Live figures from the database.
      </PageHeader>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Total listings" value={total} href="/admin/properties" />
        <Tile label="Active listings" value={s("approved")} href="/admin/properties?status=approved" />
        <Tile label="Pending approvals" value={s("pending")} href="/admin/properties?status=pending" tone="warn" />
        <Tile label="Sold" value={s("sold")} href="/admin/properties?status=sold" />
        <Tile label="Active rental listings" value={rentals} href="/admin/properties?status=approved&purpose=rent" />
        <Tile label="Active lease listings" value={leases} href="/admin/properties?status=approved&purpose=lease" />
        <Tile label="Rented / leased (closed)" value={s("rented") + s("leased")} />
        <Tile label="Open reports" value={openReports.n} href="/admin/reports" tone="warn" />
        <Tile label="Total users" value={users.n} href="/admin/users" />
        <Tile label="Total enquiries" value={enquiries.n} href="/admin/enquiries" />
        <Tile label="Scheduled visits (active)" value={visits.n} href="/admin/visits" />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-bold">Most searched locations</h2>
          <p className="mb-4 text-xs text-subtle">Counted from searches that included a locality filter.</p>
          {topLocations.length === 0 ? (
            <p className="text-sm text-muted">No locality searches recorded yet.</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {topLocations.map((l, i) => (
                  <tr key={l.slug} className="border-t border-line first:border-0">
                    <td className="w-8 py-2.5 font-bold text-subtle">{i + 1}</td>
                    <td className="py-2.5">
                      <Link href={`/properties-in-${l.slug}`} className="font-semibold hover:text-accent">
                        {l.name}
                      </Link>
                    </td>
                    <td className="py-2.5 text-right font-bold tabular-nums">{formatNumber(l.n)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section className="card p-5">
          <h2 className="font-bold">Most viewed properties</h2>
          <p className="mb-4 text-xs text-subtle">Unique views (one per visitor every 30 minutes, owner views excluded).</p>
          {topViewed.length === 0 ? (
            <p className="text-sm text-muted">No property views recorded yet.</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {topViewed.map((p, i) => (
                  <tr key={p.id} className="border-t border-line first:border-0">
                    <td className="w-8 py-2.5 font-bold text-subtle">{i + 1}</td>
                    <td className="py-2.5">
                      <Link href={propertyHref(p)} className="line-clamp-1 font-semibold hover:text-accent">
                        {p.title}
                      </Link>
                    </td>
                    <td className="py-2.5 text-right font-bold tabular-nums">{formatNumber(p.views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
