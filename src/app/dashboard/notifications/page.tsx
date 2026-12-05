import { desc, eq } from "drizzle-orm";
import { Bell } from "lucide-react";
import Link from "next/link";
import { ApiButton, MarkAllRead } from "@/components/dashboard/actions";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { pageUser } from "@/lib/auth/page";
import { db, t } from "@/lib/db";
import { cn, timeAgo } from "@/lib/format";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await pageUser("/dashboard/notifications");
  const rows = await db.select().from(t.notifications).where(eq(t.notifications.userId, user.id)).orderBy(desc(t.notifications.createdAt)).limit(100);
  const unread = rows.filter((r) => !r.readAt).length;
  return (
    <div>
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        actions={
          <>
            {unread > 0 && <MarkAllRead />}
            <Link href="/dashboard/settings#notifications" className="btn btn-outline btn-sm">
              Preferences
            </Link>
          </>
        }
      >
        {unread} unread
      </PageHeader>
      {rows.length === 0 ? (
        <EmptyState icon={<Bell size={26} />} title="No notifications yet">
          Updates about your enquiries, visits and listings will show up here.
        </EmptyState>
      ) : (
        <ul className="card divide-y divide-line">
          {rows.map((n) => (
            <li key={n.id} className={cn("flex gap-3 p-4", !n.readAt && "bg-mint/10")}>
              <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", n.readAt ? "bg-s3" : "bg-coral")} aria-label={n.readAt ? "Read" : "Unread"} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{n.title}</p>
                {n.body && <p className="mt-0.5 text-sm text-muted">{n.body}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  <span className="text-subtle">{timeAgo(n.createdAt)}</span>
                  {n.link && (
                    <Link href={n.link} className="font-semibold text-accent hover:underline">
                      Open
                    </Link>
                  )}
                  {!n.readAt && (
                    <ApiButton url="/api/notifications" method="PATCH" body={{ ids: [n.id] }} className="font-semibold text-subtle hover:text-fg">
                      Mark as read
                    </ApiButton>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
