import { and, count, desc, eq, gte, inArray, or } from "drizzle-orm";
import { ArrowRight, Bell, CalendarDays, ClipboardList, Heart, Inbox, Plus } from "lucide-react";
import Link from "next/link";
import { pageUser } from "@/lib/auth/page";
import { slotLabel } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { formatDate, timeAgo } from "@/lib/format";
import { istToday } from "@/lib/server/time";

function Stat({ href, label, value, icon: Icon }: { href: string; label: string; value: number; icon: typeof Heart }) {
  return (
    <Link href={href} className="card group flex items-center gap-4 p-5 transition hover:shadow-[var(--shadow-soft)]">
      <span className="grid size-12 place-items-center rounded-2xl bg-mint/40 text-accent dark:bg-s3">
        <Icon size={21} />
      </span>
      <span>
        <span className="block text-2xl font-extrabold tabular-nums">{value}</span>
        <span className="text-sm text-muted">{label}</span>
      </span>
      <ArrowRight size={16} className="ml-auto text-subtle transition group-hover:translate-x-0.5" />
    </Link>
  );
}

export default async function DashboardHome() {
  const user = await pageUser("/dashboard");
  const mine = user.phoneVerified && user.phone ? or(eq(t.visitBookings.userId, user.id), eq(t.visitBookings.phone, user.phone)) : eq(t.visitBookings.userId, user.id);
  const today = istToday();
  const [[saved], [sentEnq], upcoming, [live], [pending], [newEnq], [visitReq], notes] = await Promise.all([
    db.select({ n: count() }).from(t.favourites).where(eq(t.favourites.userId, user.id)),
    db.select({ n: count() }).from(t.enquiries).where(eq(t.enquiries.userId, user.id)),
    db
      .select({ ref: t.visitBookings.reference, date: t.visitBookings.visitDate, slot: t.visitBookings.timeSlot, status: t.visitBookings.status, title: t.properties.title })
      .from(t.visitBookings)
      .innerJoin(t.properties, eq(t.visitBookings.propertyId, t.properties.id))
      .where(and(mine, gte(t.visitBookings.visitDate, today), inArray(t.visitBookings.status, ["pending", "confirmed", "rescheduled"])))
      .orderBy(t.visitBookings.visitDate)
      .limit(3),
    db.select({ n: count() }).from(t.properties).where(and(eq(t.properties.ownerId, user.id), eq(t.properties.status, "approved"))),
    db.select({ n: count() }).from(t.properties).where(and(eq(t.properties.ownerId, user.id), eq(t.properties.status, "pending"))),
    db.select({ n: count() }).from(t.enquiries).where(and(eq(t.enquiries.ownerId, user.id), eq(t.enquiries.status, "new"))),
    db.select({ n: count() }).from(t.visitBookings).where(and(eq(t.visitBookings.ownerId, user.id), eq(t.visitBookings.status, "pending"))),
    db.select().from(t.notifications).where(eq(t.notifications.userId, user.id)).orderBy(desc(t.notifications.createdAt)).limit(5),
  ]);
  const lister = live.n + pending.n > 0 || user.roles.some((r) => r === "owner" || r === "agent");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Dashboard</p>
          <h1 className="text-3xl font-extrabold">Hello, {user.name.split(" ")[0]}</h1>
          {!user.phoneVerified && (
            <p className="mt-1 text-sm text-muted">
              Tip: <Link href="/dashboard/settings" className="font-semibold text-accent underline">verify your mobile number</Link> to book visits and send enquiries without an OTP each time.
            </p>
          )}
        </div>
        <Link href="/list-property" className="btn btn-cta">
          <Plus size={17} /> List a property
        </Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat href="/dashboard/saved" label="Saved properties" value={saved.n} icon={Heart} />
        <Stat href="/dashboard/enquiries" label="Enquiries sent" value={sentEnq.n} icon={Inbox} />
        <Stat href="/dashboard/visits" label="Upcoming visits" value={upcoming.length} icon={CalendarDays} />
        {lister && (
          <>
            <Stat href="/dashboard/listings" label={`Live listings${pending.n ? ` · ${pending.n} pending` : ""}`} value={live.n} icon={ClipboardList} />
            <Stat href="/dashboard/enquiries?tab=received" label="New enquiries received" value={newEnq.n} icon={Inbox} />
            <Stat href="/dashboard/visits?tab=requests" label="Visit requests awaiting reply" value={visitReq.n} icon={CalendarDays} />
          </>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-bold">Upcoming visits</h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted">
              No upcoming visits. <Link href="/search" className="font-semibold text-accent underline">Find a property</Link> and schedule one.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.map((v) => (
                <li key={v.ref} className="py-3 text-sm">
                  <p className="font-semibold">{v.title}</p>
                  <p className="text-muted">
                    {formatDate(v.date)} · {slotLabel(v.slot)} · <span className="capitalize">{v.status}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Recent notifications</h2>
            <Link href="/dashboard/notifications" className="text-sm font-semibold text-accent">
              View all
            </Link>
          </div>
          {notes.length === 0 ? (
            <p className="text-sm text-muted">You&apos;re all caught up.</p>
          ) : (
            <ul className="divide-y divide-line">
              {notes.map((n) => (
                <li key={n.id} className="flex gap-3 py-3 text-sm">
                  <Bell size={16} className={n.readAt ? "mt-0.5 text-subtle" : "mt-0.5 text-coral"} />
                  <div>
                    <p className="font-semibold">{n.title}</p>
                    <p className="line-clamp-2 text-muted">{n.body}</p>
                    <p className="mt-0.5 text-xs text-subtle">{timeAgo(n.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
