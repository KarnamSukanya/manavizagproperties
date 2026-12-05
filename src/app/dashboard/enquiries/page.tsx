import { desc, eq, or } from "drizzle-orm";
import { Inbox, Mail, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { EnquiryControls } from "@/components/dashboard/actions";
import { EmptyState, PageHeader, StatusPill } from "@/components/ui/misc";
import { pageUser } from "@/lib/auth/page";
import { CONTACT_PREF_LABEL, ENQUIRY_STATUS_LABEL } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { cn, displayPhone, formatDateTime, propertyHref, whatsappLink } from "@/lib/format";

export const metadata = { title: "Enquiries" };

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await pageUser("/dashboard/enquiries");
  const tab = (await searchParams).tab === "received" ? "received" : "sent";
  const E = t.enquiries;
  const base = db
    .select({
      e: E,
      title: t.properties.title,
      slug: t.properties.slug,
      code: t.properties.listingCode,
    })
    .from(E)
    .innerJoin(t.properties, eq(E.propertyId, t.properties.id));
  const rows =
    tab === "received"
      ? await base.where(or(eq(E.ownerId, user.id), eq(E.assignedToId, user.id))).orderBy(desc(E.createdAt))
      : await base
          .where(user.phoneVerified && user.phone ? or(eq(E.userId, user.id), eq(E.phone, user.phone)) : eq(E.userId, user.id))
          .orderBy(desc(E.createdAt));

  const tone = (s: string) => (s === "new" ? "coral" : s === "closed" ? "neutral" : "mint");

  return (
    <div>
      <PageHeader eyebrow="Enquiry management" title="Enquiries" />
      <div className="mb-5 flex gap-2" role="tablist">
        {(["sent", "received"] as const).map((x) => (
          <Link key={x} href={x === "sent" ? "/dashboard/enquiries" : "/dashboard/enquiries?tab=received"} role="tab" aria-selected={tab === x} data-active={tab === x} className="chip">
            {x === "sent" ? "Enquiries I sent" : "Enquiries received"}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<Inbox size={26} />} title={tab === "sent" ? "No enquiries yet" : "No enquiries received yet"}>
          {tab === "sent" ? "Contact an owner from any property page and track the status here." : "When buyers or tenants enquire about your listings, they'll appear here."}
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {rows.map(({ e, title, slug, code }) => (
            <li key={e.id} className={cn("card p-4 sm:p-5", tab === "received" && e.status === "new" && "border-coral")}>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill tone={tone(e.status)}>{ENQUIRY_STATUS_LABEL[e.status]}</StatusPill>
                <span className="font-mono text-xs font-semibold text-subtle">{e.reference}</span>
                <span className="text-xs text-subtle">{formatDateTime(e.createdAt)}</span>
              </div>
              <Link href={propertyHref({ slug, listingCode: code })} className="mt-2 block font-bold hover:text-accent">
                {title}
              </Link>
              {tab === "received" ? (
                <>
                  <p className="mt-1 text-sm">
                    <b>{e.name}</b> · prefers {CONTACT_PREF_LABEL[e.contactPreference].toLowerCase()}
                    {e.phoneVerified && <span className="ml-2 text-xs font-semibold text-accent">mobile verified</span>}
                  </p>
                  {e.message && <p className="mt-2 rounded-xl bg-s2 px-3 py-2 text-sm text-muted">{e.message}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href={`tel:${e.phone}`} className="btn btn-outline btn-sm">
                      <Phone size={14} /> {displayPhone(e.phone)}
                    </a>
                    <a href={whatsappLink(e.phone, `Hi ${e.name}, regarding your enquiry about "${title}" on Mana Vizag Properties.`)} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                      <MessageCircle size={14} /> WhatsApp
                    </a>
                    {e.email && (
                      <a href={`mailto:${e.email}`} className="btn btn-outline btn-sm">
                        <Mail size={14} /> {e.email}
                      </a>
                    )}
                  </div>
                  <div className="mt-3 border-t border-line pt-3">
                    <EnquiryControls id={e.id} status={e.status} note={e.ownerNote} />
                  </div>
                </>
              ) : (
                <p className="mt-1 text-sm text-muted">{e.message}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
