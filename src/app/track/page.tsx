import { and, eq } from "drizzle-orm";
import { CalendarDays, Inbox, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { StatusPill } from "@/components/ui/misc";
import { ENQUIRY_STATUS_LABEL, VISIT_STATUS_LABEL, slotLabel } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { formatDate, formatDateTime, normalizePhone, propertyHref } from "@/lib/format";

export const metadata: Metadata = { title: "Track your enquiry or visit", robots: { index: false } };

/** Guests can check a visit request or enquiry with its reference + the mobile number used. */
export default async function TrackPage({ searchParams }: { searchParams: Promise<{ ref?: string; phone?: string }> }) {
  const { ref = "", phone = "" } = await searchParams;
  const reference = ref.trim().toUpperCase();
  const normalized = normalizePhone(phone);
  let result: React.ReactNode = null;

  if (reference && phone) {
    if (!normalized) result = <p className="text-sm font-medium text-danger">Enter the 10-digit mobile number you used.</p>;
    else if (reference.startsWith("VIS-")) {
      const [v] = await db
        .select({ v: t.visitBookings, title: t.properties.title, slug: t.properties.slug, code: t.properties.listingCode })
        .from(t.visitBookings)
        .innerJoin(t.properties, eq(t.visitBookings.propertyId, t.properties.id))
        .where(and(eq(t.visitBookings.reference, reference), eq(t.visitBookings.phone, normalized)))
        .limit(1);
      result = v ? (
        <div className="card p-5">
          <div className="flex items-center gap-2">
            <CalendarDays size={18} className="text-accent" />
            <StatusPill tone={v.v.status === "confirmed" ? "mint" : v.v.status === "cancelled" ? "neutral" : "warn"}>{VISIT_STATUS_LABEL[v.v.status]}</StatusPill>
          </div>
          <Link href={propertyHref({ slug: v.slug, listingCode: v.code })} className="mt-3 block font-bold hover:text-accent">
            {v.title}
          </Link>
          <p className="mt-1 text-sm">
            {formatDate(v.v.visitDate)} · {slotLabel(v.v.timeSlot)}
          </p>
          {v.v.ownerNote && <p className="mt-2 text-sm text-muted">Owner: {v.v.ownerNote}</p>}
          {v.v.cancelReason && <p className="mt-2 text-sm text-muted">Reason: {v.v.cancelReason}</p>}
          <p className="mt-3 text-xs text-subtle">Last updated {formatDateTime(v.v.updatedAt)}</p>
        </div>
      ) : null;
    } else if (reference.startsWith("ENQ-")) {
      const [e] = await db
        .select({ e: t.enquiries, title: t.properties.title, slug: t.properties.slug, code: t.properties.listingCode })
        .from(t.enquiries)
        .innerJoin(t.properties, eq(t.enquiries.propertyId, t.properties.id))
        .where(and(eq(t.enquiries.reference, reference), eq(t.enquiries.phone, normalized)))
        .limit(1);
      result = e ? (
        <div className="card p-5">
          <div className="flex items-center gap-2">
            <Inbox size={18} className="text-accent" />
            <StatusPill tone={e.e.status === "new" ? "warn" : e.e.status === "closed" ? "neutral" : "mint"}>{ENQUIRY_STATUS_LABEL[e.e.status]}</StatusPill>
          </div>
          <Link href={propertyHref({ slug: e.slug, listingCode: e.code })} className="mt-3 block font-bold hover:text-accent">
            {e.title}
          </Link>
          <p className="mt-1 text-sm text-muted">Sent {formatDateTime(e.e.createdAt)}</p>
        </div>
      ) : null;
    }
    if (result === null) result = <p className="text-sm font-medium text-danger">We couldn&apos;t find a request with that reference and mobile number.</p>;
  }

  return (
    <div className="container-page max-w-xl py-12">
      <p className="eyebrow mb-2">Track</p>
      <h1 className="text-3xl font-extrabold">Track your enquiry or visit</h1>
      <p className="mt-2 text-muted">
        Enter the reference you received (e.g. VIS-7K2M9Q or ENQ-…) and your mobile number. Registered users can see everything in their{" "}
        <Link href="/dashboard" className="font-semibold text-accent underline">
          dashboard
        </Link>
        .
      </p>
      <form className="card mt-6 grid gap-4 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end" method="get">
        <label>
          <span className="field-label">Reference</span>
          <input name="ref" className="input font-mono uppercase" defaultValue={ref} required />
        </label>
        <label>
          <span className="field-label">Mobile number</span>
          <input name="phone" className="input" inputMode="tel" defaultValue={phone} required />
        </label>
        <button className="btn btn-primary">
          <Search size={16} /> Track
        </button>
      </form>
      {result && <div className="mt-6">{result}</div>}
    </div>
  );
}
