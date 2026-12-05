import { and, count, eq, inArray, isNull } from "drizzle-orm";
import { SideNav, type NavItem } from "@/components/dashboard/nav";
import { pageUser } from "@/lib/auth/page";
import { db, t } from "@/lib/db";

export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await pageUser("/dashboard");
  const [[listings], [newEnquiries], [pendingVisits], [unread]] = await Promise.all([
    db.select({ n: count() }).from(t.properties).where(eq(t.properties.ownerId, user.id)),
    db.select({ n: count() }).from(t.enquiries).where(and(eq(t.enquiries.ownerId, user.id), eq(t.enquiries.status, "new"))),
    db.select({ n: count() }).from(t.visitBookings).where(and(eq(t.visitBookings.ownerId, user.id), inArray(t.visitBookings.status, ["pending"]))),
    db.select({ n: count() }).from(t.notifications).where(and(eq(t.notifications.userId, user.id), isNull(t.notifications.readAt))),
  ]);
  const isLister = listings.n > 0 || user.roles.some((r) => r === "owner" || r === "agent" || r === "admin");

  const items: NavItem[] = [
    { href: "/dashboard", label: "Overview", section: "" },
    { href: "/dashboard/saved", label: "Saved properties", section: "Buying & renting" },
    { href: "/dashboard/recent", label: "Recently viewed", section: "Buying & renting" },
    { href: "/dashboard/enquiries", label: "My enquiries", section: "Buying & renting" },
    { href: "/dashboard/visits", label: "My visits", section: "Buying & renting" },
    { href: "/compare", label: "Compare", section: "Buying & renting" },
    ...(isLister
      ? [
          { href: "/dashboard/listings", label: "My listings", section: "Selling & letting" },
          { href: "/list-property", label: "Add new property", section: "Selling & letting" },
          { href: "/dashboard/enquiries?tab=received", label: "Enquiries received", badge: newEnquiries.n, section: "Selling & letting" },
          { href: "/dashboard/visits?tab=requests", label: "Visit requests", badge: pendingVisits.n, section: "Selling & letting" },
        ]
      : [{ href: "/list-property", label: "List a property", section: "Selling & letting" }]),
    { href: "/dashboard/notifications", label: "Notifications", badge: unread.n, section: "Account" },
    { href: "/dashboard/settings", label: "Account settings", section: "Account" },
  ];

  return (
    <div className="container-page grid gap-6 py-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-10 lg:py-10">
      <aside>
        <SideNav items={items} title="Dashboard" />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
