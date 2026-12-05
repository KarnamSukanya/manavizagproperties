import { asc, desc, eq } from "drizzle-orm";
import { FileText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PropertyModeration } from "@/components/admin/admin-actions";
import { PropertyImage } from "@/components/property/property-image";
import { SampleNotice, StatusPill } from "@/components/ui/misc";
import { pageAdmin } from "@/lib/auth/page";
import { LISTED_BY_LABEL, LISTING_STATUS_LABEL, PRICE_SUFFIX, REPORT_REASON_LABEL } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { displayPhone, formatDateTime, formatINR, propertyHref } from "@/lib/format";

export default async function AdminPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await pageAdmin(`/admin/properties/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [row] = await db
    .select({ p: t.properties, owner: t.users, locality: t.localities.name, category: t.propertyCategories.name })
    .from(t.properties)
    .innerJoin(t.users, eq(t.properties.ownerId, t.users.id))
    .innerJoin(t.localities, eq(t.properties.localityId, t.localities.id))
    .innerJoin(t.propertyCategories, eq(t.properties.categoryId, t.propertyCategories.id))
    .where(eq(t.properties.id, id))
    .limit(1);
  if (!row) notFound();
  const p = row.p;
  const [images, docs, history, reports] = await Promise.all([
    db.select().from(t.propertyImages).where(eq(t.propertyImages.propertyId, id)).orderBy(asc(t.propertyImages.sortOrder)),
    db.select().from(t.propertyDocuments).where(eq(t.propertyDocuments.propertyId, id)),
    db
      .select({ a: t.listingApprovals, actor: t.users.name })
      .from(t.listingApprovals)
      .leftJoin(t.users, eq(t.listingApprovals.actorId, t.users.id))
      .where(eq(t.listingApprovals.propertyId, id))
      .orderBy(desc(t.listingApprovals.createdAt)),
    db.select().from(t.listingReports).where(eq(t.listingReports.propertyId, id)).orderBy(desc(t.listingReports.createdAt)),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/properties" className="text-sm font-semibold text-accent hover:underline">
          ← All properties
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StatusPill tone={p.status === "approved" ? "mint" : p.status === "pending" ? "warn" : "neutral"}>{LISTING_STATUS_LABEL[p.status]}</StatusPill>
          <span className="font-mono text-sm text-subtle">{p.listingCode}</span>
          {p.isSample && <SampleNotice />}
          {p.isFeatured && <span className="badge badge-neutral">Featured</span>}
          {p.isVerified && <span className="badge badge-verified">Verified</span>}
        </div>
        <h1 className="mt-2 text-2xl font-extrabold">{p.title}</h1>
        <p className="text-muted">
          {row.category} · {p.purpose} · {row.locality} · {formatINR(p.price)}
          {PRICE_SUFFIX[p.purpose]}
        </p>
      </div>

      <div className="card space-y-4 p-5">
        <PropertyModeration id={p.id} status={p.status} isFeatured={p.isFeatured} isVerified={p.isVerified} />
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <Link href={propertyHref(p)} className="btn btn-outline btn-sm" target="_blank">
            Open listing page
          </Link>
          <Link href={`/dashboard/listings/${p.id}/edit`} className="btn btn-outline btn-sm">
            Edit listing
          </Link>
        </div>
        {p.rejectionReason && <p className="text-sm text-danger">Last rejection reason: {p.rejectionReason}</p>}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 font-bold">Owner & contact</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-subtle">Account</dt>
            <dd className="font-semibold">
              {row.owner.name} · {row.owner.email ?? "no email"} · {row.owner.phone ? displayPhone(row.owner.phone) : "no phone"}
            </dd>
            <dt className="text-subtle">Listed by</dt>
            <dd>{LISTED_BY_LABEL[p.listedBy]}</dd>
            <dt className="text-subtle">Listing contact</dt>
            <dd>
              {p.contactName} · {displayPhone(p.contactPhone)} {p.contactPhoneVerified ? "(OTP verified)" : "(not verified)"}
              {p.contactEmail ? ` · ${p.contactEmail}` : ""}
            </dd>
            <dt className="text-subtle">Phone public</dt>
            <dd>{p.showPhone ? "Yes" : "No"}</dd>
            <dt className="text-subtle">Address</dt>
            <dd>
              {p.addressLine ?? "—"} {p.pinCode ?? ""} {p.showExactAddress ? "(public)" : "(private)"}
            </dd>
            <dt className="text-subtle">Coordinates</dt>
            <dd className="font-mono text-xs">
              {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
            </dd>
          </dl>
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-bold">Private documents</h2>
          {docs.length === 0 ? (
            <p className="text-sm text-muted">No documents uploaded.</p>
          ) : (
            <ul className="space-y-2">
              {docs.map((d) => (
                <li key={d.id}>
                  <a href={`/api/files/private/${d.storageKey}`} target="_blank" rel="noopener" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">
                    <FileText size={15} /> {d.fileName} <span className="text-xs text-subtle">({d.docType ?? "document"})</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card p-5">
        <h2 className="mb-3 font-bold">Photos ({images.length})</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((img) => (
            <div key={img.id} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-s2">
              <PropertyImage src={img.url} alt={img.kind} sizes="240px" />
              <span className="badge badge-neutral absolute bottom-2 left-2">{img.kind.replace("_", " ")}</span>
            </div>
          ))}
        </div>
        <h3 className="mb-2 mt-5 font-bold">Description</h3>
        <p className="whitespace-pre-line text-sm text-muted">{p.description}</p>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 font-bold">Approval history</h2>
          <ol className="space-y-2 text-sm">
            {history.map(({ a, actor }) => (
              <li key={a.id} className="flex gap-3">
                <span className="w-36 shrink-0 text-xs text-subtle">{formatDateTime(a.createdAt)}</span>
                <span>
                  <b className="capitalize">{a.action}</b> by {actor ?? "system"}
                  {a.note && <span className="text-muted"> — {a.note}</span>}
                </span>
              </li>
            ))}
            {history.length === 0 && <li className="text-muted">No history yet.</li>}
          </ol>
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-bold">Reports ({reports.length})</h2>
          {reports.length === 0 ? (
            <p className="text-sm text-muted">No reports for this listing.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {reports.map((r) => (
                <li key={r.id}>
                  <b>{REPORT_REASON_LABEL[r.reason]}</b> · {r.status} · {formatDateTime(r.createdAt)}
                  {r.details && <p className="text-muted">{r.details}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
