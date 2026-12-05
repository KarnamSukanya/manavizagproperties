import { desc, eq, or } from "drizzle-orm";
import { CalendarDays, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { ApiButton, NoteActionButton, RescheduleButton } from "@/components/dashboard/actions";
import { EmptyState, PageHeader, StatusPill } from "@/components/ui/misc";
import { pageUser } from "@/lib/auth/page";
import { VISIT_STATUS_LABEL, slotLabel } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { cn, displayPhone, formatDate, formatDateTime, propertyHref, whatsappLink } from "@/lib/format";
import { istToday } from "@/lib/server/time";

export const metadata = { title: "Visits" };

export default async function VisitsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await pageUser("/dashboard/visits");
  const tab = (await searchParams).tab === "requests" ? "requests" : "mine";
  const V = t.visitBookings;
  const base = db
    .select({ v: V, title: t.properties.title, slug: t.properties.slug, code: t.properties.listingCode, propertyId: t.properties.id })
    .from(V)
    .innerJoin(t.properties, eq(V.propertyId, t.properties.id));
  const rows =
    tab === "requests"
      ? await base.where(eq(V.ownerId, user.id)).orderBy(desc(V.visitDate), desc(V.createdAt))
      : await base.where(user.phoneVerified && user.phone ? or(eq(V.userId, user.id), eq(V.phone, user.phone)) : eq(V.userId, user.id)).orderBy(desc(V.visitDate));
  const today = istToday();
  const tone = (s: string) => (s === "pending" ? "warn" : s === "confirmed" ? "mint" : s === "rescheduled" ? "coral" : s === "completed" ? "dark" : "neutral");

  return (
    <div>
      <PageHeader eyebrow="Visit booking" title="Property visits">
        Visit requests are not purchase or rental agreements — they help you and the owner agree a time to view the property.
      </PageHeader>
      <div className="mb-5 flex gap-2" role="tablist">
        {(["mine", "requests"] as const).map((x) => (
          <Link key={x} href={x === "mine" ? "/dashboard/visits" : "/dashboard/visits?tab=requests"} role="tab" aria-selected={tab === x} data-active={tab === x} className="chip">
            {x === "mine" ? "My scheduled visits" : "Requests for my listings"}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<CalendarDays size={26} />} title={tab === "mine" ? "No visits scheduled" : "No visit requests yet"}>
          {tab === "mine" ? "Use “Schedule a visit” on any property page to request a viewing." : "Requests from buyers and tenants for your listings will appear here."}
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {rows.map(({ v, title, slug, code, propertyId }) => {
            const active = ["pending", "confirmed", "rescheduled"].includes(v.status);
            return (
              <li key={v.id} className={cn("card p-4 sm:p-5", tab === "requests" && v.status === "pending" && "border-warning")}>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill tone={tone(v.status)}>{VISIT_STATUS_LABEL[v.status]}</StatusPill>
                  <span className="font-mono text-xs font-semibold text-subtle">{v.reference}</span>
                  <span className="text-xs text-subtle">Requested {formatDateTime(v.createdAt)}</span>
                </div>
                <Link href={propertyHref({ slug, listingCode: code })} className="mt-2 block font-bold hover:text-accent">
                  {title}
                </Link>
                <p className="mt-1 flex items-center gap-2 text-sm font-semibold">
                  <CalendarDays size={16} className="text-accent" />
                  {formatDate(v.visitDate)} · {slotLabel(v.timeSlot)} · {v.visitorsCount} visitor{v.visitorsCount > 1 ? "s" : ""}
                </p>
                {v.previousDate && v.status === "rescheduled" && (
                  <p className="mt-1 text-xs text-subtle">
                    Originally {formatDate(v.previousDate)}, {slotLabel(v.previousSlot ?? "")}
                  </p>
                )}
                {v.ownerNote && <p className="mt-2 rounded-xl bg-s2 px-3 py-2 text-sm text-muted">Owner: {v.ownerNote}</p>}
                {v.cancelReason && <p className="mt-2 text-sm text-muted">Cancelled{v.cancelledBy ? ` by ${v.cancelledBy}` : ""}: {v.cancelReason}</p>}

                {tab === "requests" && (
                  <>
                    <p className="mt-2 text-sm">
                      <b>{v.visitorName}</b>
                      {v.phoneVerified && <span className="ml-2 text-xs font-semibold text-accent">mobile verified</span>}
                    </p>
                    {v.message && <p className="mt-1 text-sm text-muted">“{v.message}”</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a href={`tel:${v.phone}`} className="btn btn-outline btn-sm">
                        <Phone size={14} /> {displayPhone(v.phone)}
                      </a>
                      <a href={whatsappLink(v.phone, `Hi ${v.visitorName}, about your visit to "${title}" (${v.reference}).`)} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                        <MessageCircle size={14} /> WhatsApp
                      </a>
                    </div>
                    {active && (
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                        {v.status !== "confirmed" && (
                          <ApiButton url={`/api/visits/${v.id}`} method="PATCH" body={{ action: "confirm" }} success="Visit confirmed — the visitor has been notified." className="btn btn-primary btn-sm">
                            Confirm
                          </ApiButton>
                        )}
                        <RescheduleButton visitId={v.id} propertyId={propertyId} />
                        {v.visitDate <= today && v.status !== "pending" && (
                          <ApiButton url={`/api/visits/${v.id}`} method="PATCH" body={{ action: "complete" }} success="Marked as completed.">
                            Mark completed
                          </ApiButton>
                        )}
                        <NoteActionButton
                          label="Decline"
                          title="Decline this visit request"
                          description="The visitor will be notified."
                          url={`/api/visits/${v.id}`}
                          body={{ action: "cancel" }}
                          className="btn btn-danger btn-sm"
                          submitLabel="Decline visit"
                          success="Visit declined."
                        />
                      </div>
                    )}
                  </>
                )}
                {tab === "mine" && active && (
                  <div className="mt-3 border-t border-line pt-3">
                    <NoteActionButton
                      label="Cancel visit"
                      title="Cancel this visit"
                      description="The owner will be notified."
                      url={`/api/visits/${v.id}`}
                      body={{ action: "cancel" }}
                      className="btn btn-danger btn-sm"
                      submitLabel="Cancel visit"
                      success="Visit cancelled."
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
