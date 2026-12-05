import { and, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { BadgeCheck, Star } from "lucide-react";
import Link from "next/link";
import { PropertyModeration } from "@/components/admin/admin-actions";
import { Pagination, PageHeader, SampleNotice, StatusPill } from "@/components/ui/misc";
import { pageAdmin } from "@/lib/auth/page";
import { LISTING_STATUS_LABEL, PRICE_SUFFIX } from "@/lib/constants";
import { db, t } from "@/lib/db";
import type { ListingStatus } from "@/lib/db/schema";
import { formatDate, formatPrice } from "@/lib/format";

export const metadata = { title: "Properties" };

const PAGE = 25;
type SP = { status?: string; purpose?: string; sale?: string; q?: string; sample?: string; page?: string };

export default async function AdminPropertiesPage({ searchParams }: { searchParams: Promise<SP> }) {
  await pageAdmin("/admin/properties");
  const sp = await searchParams;
  const P = t.properties;
  const statuses = ["draft", "pending", "approved", "rejected", "inactive", "sold", "rented", "leased"] as const;
  const conds: SQL[] = [];
  if (sp.status === "closed") conds.push(inArray(P.status, ["sold", "rented", "leased"]));
  else if (statuses.includes(sp.status as ListingStatus)) conds.push(eq(P.status, sp.status as ListingStatus));
  if (sp.purpose === "sale" || sp.purpose === "rent" || sp.purpose === "lease") conds.push(eq(P.purpose, sp.purpose));
  if (sp.sale === "new" || sp.sale === "resale") conds.push(eq(P.saleType, sp.sale));
  if (sp.sample === "1") conds.push(eq(P.isSample, true));
  if (sp.sample === "0") conds.push(eq(P.isSample, false));
  if (sp.q) {
    const like = `%${sp.q.replace(/[\\%_]/g, "\\$&")}%`;
    conds.push(or(ilike(P.title, like), ilike(P.listingCode, like), ilike(t.users.name, like), ilike(t.localities.name, like))!);
  }
  const page = Math.max(1, Number(sp.page) || 1);
  const where = conds.length ? and(...conds) : undefined;
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: P.id,
        code: P.listingCode,
        title: P.title,
        status: P.status,
        purpose: P.purpose,
        saleType: P.saleType,
        price: P.price,
        isFeatured: P.isFeatured,
        isVerified: P.isVerified,
        isSample: P.isSample,
        createdAt: P.createdAt,
        owner: t.users.name,
        locality: t.localities.name,
        category: t.propertyCategories.name,
      })
      .from(P)
      .innerJoin(t.users, eq(P.ownerId, t.users.id))
      .innerJoin(t.localities, eq(P.localityId, t.localities.id))
      .innerJoin(t.propertyCategories, eq(P.categoryId, t.propertyCategories.id))
      .where(where)
      .orderBy(sql`case when ${P.status} = 'pending' then 0 else 1 end`, desc(P.updatedAt))
      .limit(PAGE)
      .offset((page - 1) * PAGE),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(P)
      .innerJoin(t.users, eq(P.ownerId, t.users.id))
      .innerJoin(t.localities, eq(P.localityId, t.localities.id))
      .where(where),
  ]);

  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, page: undefined, ...patch }).filter(([, v]) => v) as [string, string][]);
    const s = p.toString();
    return s ? `/admin/properties?${s}` : "/admin/properties";
  };
  const tone = (s: string) => (s === "approved" ? "mint" : s === "pending" ? "warn" : s === "rejected" ? "danger" : "neutral");

  return (
    <div>
      <PageHeader eyebrow="Listings" title="Property management">
        {total} listing{total === 1 ? "" : "s"}
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-2">
        {[
          ["", "All"],
          ["pending", "Pending"],
          ["approved", "Live"],
          ["rejected", "Rejected"],
          ["draft", "Drafts"],
          ["inactive", "Deactivated"],
          ["closed", "Sold / rented / leased"],
        ].map(([v, l]) => (
          <Link key={v} href={qs({ status: v })} className="chip h-8 text-xs" data-active={(sp.status ?? "") === v}>
            {l}
          </Link>
        ))}
      </div>
      <form className="mb-5 flex flex-wrap gap-2" method="get">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <input name="q" defaultValue={sp.q} className="input h-9 w-64 text-sm" placeholder="Search title, ID, owner, locality" />
        <select name="purpose" defaultValue={sp.purpose ?? ""} className="input h-9 w-auto text-sm">
          <option value="">Any purpose</option>
          <option value="sale">Sale</option>
          <option value="rent">Rent</option>
          <option value="lease">Lease</option>
        </select>
        <select name="sale" defaultValue={sp.sale ?? ""} className="input h-9 w-auto text-sm">
          <option value="">New & resale</option>
          <option value="new">New</option>
          <option value="resale">Resale</option>
        </select>
        <select name="sample" defaultValue={sp.sample ?? ""} className="input h-9 w-auto text-sm">
          <option value="">Real & sample</option>
          <option value="0">Real only</option>
          <option value="1">Sample only</option>
        </select>
        <button className="btn btn-dark btn-sm h-9">Filter</button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-line bg-s1">
        <table className="w-full min-w-[960px] text-sm">
          <thead className="bg-s2 text-left text-xs uppercase tracking-wide text-subtle">
            <tr>
              <th className="p-3">Listing</th>
              <th className="p-3">Owner</th>
              <th className="p-3">Type</th>
              <th className="p-3">Price</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted">
                  No listings match these filters.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line align-top">
                <td className="max-w-xs p-3">
                  <Link href={`/admin/properties/${r.id}`} className="font-semibold hover:text-accent">
                    {r.title}
                  </Link>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-subtle">
                    <span className="font-mono">{r.code}</span> · {r.locality} · {formatDate(r.createdAt)}
                    {r.isFeatured && <Star size={12} className="fill-warning text-warning" aria-label="Featured" />}
                    {r.isVerified && <BadgeCheck size={13} className="text-accent" aria-label="Verified" />}
                  </p>
                  {r.isSample && <SampleNotice className="mt-1" />}
                </td>
                <td className="p-3">{r.owner}</td>
                <td className="p-3">
                  {r.category}
                  <p className="text-xs capitalize text-subtle">
                    {r.purpose}
                    {r.saleType ? ` · ${r.saleType}` : ""}
                  </p>
                </td>
                <td className="whitespace-nowrap p-3 font-semibold">
                  {formatPrice(r.price)}
                  {PRICE_SUFFIX[r.purpose]}
                </td>
                <td className="p-3">
                  <StatusPill tone={tone(r.status)}>{LISTING_STATUS_LABEL[r.status]}</StatusPill>
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/admin/properties/${r.id}`} className="btn btn-outline btn-sm">
                      Review
                    </Link>
                    <PropertyModeration id={r.id} status={r.status} isFeatured={r.isFeatured} isVerified={r.isVerified} compact />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE))} hrefFor={(p) => `${qs({})}${qs({}).includes("?") ? "&" : "?"}page=${p}`} />
    </div>
  );
}
