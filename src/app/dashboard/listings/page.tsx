import { desc, eq, sql } from "drizzle-orm";
import { ClipboardList, Eye, Heart, Inbox, CalendarDays, Plus } from "lucide-react";
import Link from "next/link";
import { ApiButton } from "@/components/dashboard/actions";
import { PropertyImage } from "@/components/property/property-image";
import { EmptyState, PageHeader, SampleNotice, StatusPill } from "@/components/ui/misc";
import { pageUser } from "@/lib/auth/page";
import { LISTING_STATUS_LABEL, PRICE_SUFFIX } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { formatDate, formatPrice, propertyHref } from "@/lib/format";

export const metadata = { title: "My listings" };

const P = t.properties;

export default async function MyListingsPage() {
  const user = await pageUser("/dashboard/listings");
  const rows = await db
    .select({
      id: P.id,
      code: P.listingCode,
      slug: P.slug,
      title: P.title,
      status: P.status,
      purpose: P.purpose,
      price: P.price,
      views: P.viewCount,
      isSample: P.isSample,
      rejectionReason: P.rejectionReason,
      updatedAt: P.updatedAt,
      locality: t.localities.name,
      cover: sql<string | null>`(select url from property_images pi where pi.property_id = "properties"."id" order by sort_order limit 1)`,
      enquiries: sql<number>`(select count(*)::int from enquiries e where e.property_id = "properties"."id")`,
      visits: sql<number>`(select count(*)::int from visit_bookings v where v.property_id = "properties"."id")`,
      saves: sql<number>`(select count(*)::int from favourites f where f.property_id = "properties"."id")`,
    })
    .from(P)
    .innerJoin(t.localities, eq(P.localityId, t.localities.id))
    .where(eq(P.ownerId, user.id))
    .orderBy(desc(P.updatedAt));

  const tone = (s: string) =>
    s === "approved" ? "mint" : s === "pending" ? "warn" : s === "rejected" ? "danger" : s === "draft" ? "neutral" : ["sold", "rented", "leased"].includes(s) ? "dark" : "neutral";

  return (
    <div>
      <PageHeader
        eyebrow="Selling & letting"
        title="My listings"
        actions={
          <Link href="/list-property" className="btn btn-cta">
            <Plus size={17} /> Add new property
          </Link>
        }
      >
        Edit details, manage photos, and update availability. Performance counts are live.
      </PageHeader>

      {rows.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={26} />}
          title="You haven't listed a property yet"
          action={
            <Link href="/list-property" className="btn btn-primary">
              List your first property
            </Link>
          }
        >
          It takes about 5–10 minutes. Listings are reviewed before they go live.
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="card overflow-hidden">
              <div className="flex flex-col sm:flex-row">
                <div className="relative h-40 shrink-0 bg-s2 sm:h-auto sm:w-48">
                  <PropertyImage src={r.cover} alt={r.title} sizes="192px" />
                </div>
                <div className="flex-1 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill tone={tone(r.status)}>{LISTING_STATUS_LABEL[r.status]}</StatusPill>
                    <span className="font-mono text-xs font-semibold text-subtle">{r.code}</span>
                    {r.isSample && <SampleNotice />}
                  </div>
                  <h2 className="mt-2 font-bold">{r.title}</h2>
                  <p className="text-sm text-muted">
                    {formatPrice(r.price)}
                    {PRICE_SUFFIX[r.purpose]} · {r.locality} · Updated {formatDate(r.updatedAt)}
                  </p>
                  {r.status === "rejected" && r.rejectionReason && (
                    <p className="mt-2 rounded-xl bg-error/15 px-3 py-2 text-sm">
                      <b>Reviewer note:</b> {r.rejectionReason}
                    </p>
                  )}
                  <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    {[
                      [Eye, "views", r.views],
                      [Inbox, "enquiries", r.enquiries],
                      [CalendarDays, "visit requests", r.visits],
                      [Heart, "saves", r.saves],
                    ].map(([Icon, label, n]) => {
                      const I = Icon as typeof Eye;
                      return (
                        <div key={label as string} className="flex items-center gap-1.5 text-muted">
                          <I size={15} />
                          <dd className="font-bold text-fg">{n as number}</dd>
                          <dt>{label as string}</dt>
                        </div>
                      );
                    })}
                  </dl>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={propertyHref({ slug: r.slug, listingCode: r.code })} className="btn btn-outline btn-sm">
                      {r.status === "approved" ? "View" : "Preview"}
                    </Link>
                    <Link href={`/dashboard/listings/${r.id}/edit`} className="btn btn-outline btn-sm">
                      {r.status === "draft" ? "Continue editing" : r.status === "rejected" ? "Edit & resubmit" : "Edit / photos"}
                    </Link>
                    {r.status === "approved" && (
                      <>
                        <ApiButton
                          url={`/api/properties/${r.id}/status`}
                          method="PATCH"
                          body={{ action: "close" }}
                          confirm={`Mark this property as ${r.purpose === "sale" ? "sold" : r.purpose === "rent" ? "rented" : "leased"}? It will be removed from search.`}
                          success="Listing updated."
                        >
                          Mark as {r.purpose === "sale" ? "sold" : r.purpose === "rent" ? "rented" : "leased"}
                        </ApiButton>
                        <ApiButton url={`/api/properties/${r.id}/status`} method="PATCH" body={{ action: "deactivate" }} confirm="Deactivate this listing? It will be hidden from search." success="Listing deactivated.">
                          Deactivate
                        </ApiButton>
                      </>
                    )}
                    {r.status === "pending" && (
                      <ApiButton url={`/api/properties/${r.id}/status`} method="PATCH" body={{ action: "deactivate" }} confirm="Withdraw this listing from review?" success="Listing withdrawn.">
                        Withdraw
                      </ApiButton>
                    )}
                    {["inactive", "sold", "rented", "leased"].includes(r.status) && (
                      <ApiButton url={`/api/properties/${r.id}/status`} method="PATCH" body={{ action: "reactivate" }} success="Listing reactivated.">
                        Reactivate
                      </ApiButton>
                    )}
                    {r.status !== "approved" && (
                      <ApiButton url={`/api/properties/${r.id}`} method="DELETE" confirm="Delete this listing permanently? This can't be undone." success="Listing deleted." className="btn btn-danger btn-sm">
                        Delete
                      </ApiButton>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
