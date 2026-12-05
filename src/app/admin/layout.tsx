import { count, eq } from "drizzle-orm";
import { SideNav } from "@/components/dashboard/nav";
import { pageAdmin } from "@/lib/auth/page";
import { db, t } from "@/lib/db";

export const metadata = { title: { default: "Admin", template: "%s · Admin | Mana Vizag Properties" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await pageAdmin("/admin");
  const [[pending], [reports], [messages]] = await Promise.all([
    db.select({ n: count() }).from(t.properties).where(eq(t.properties.status, "pending")),
    db.select({ n: count() }).from(t.listingReports).where(eq(t.listingReports.status, "open")),
    db.select({ n: count() }).from(t.contactMessages).where(eq(t.contactMessages.status, "new")),
  ]);
  return (
    <div className="container-page grid gap-6 py-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10 lg:py-10">
      <aside>
        <p className="mb-3 hidden px-3 text-xs font-extrabold uppercase tracking-[0.16em] text-coral lg:block">Administration</p>
        <SideNav
          title="Admin"
          items={[
            { href: "/admin", label: "Overview", section: "" },
            { href: "/admin/properties?status=pending", label: "Pending approvals", badge: pending.n, section: "Listings" },
            { href: "/admin/properties", label: "All properties", section: "Listings" },
            { href: "/admin/reports", label: "Reports", badge: reports.n, section: "Listings" },
            { href: "/admin/enquiries", label: "Enquiries", section: "Leads" },
            { href: "/admin/visits", label: "Visit bookings", section: "Leads" },
            { href: "/admin/messages", label: "Contact messages", badge: messages.n, section: "Leads" },
            { href: "/admin/users", label: "Users", section: "Platform" },
            { href: "/admin/localities", label: "Localities", section: "Platform" },
            { href: "/admin/categories", label: "Categories", section: "Platform" },
            { href: "/admin/deliveries", label: "Notification log", section: "Platform" },
          ]}
        />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
