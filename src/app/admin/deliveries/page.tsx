import { desc } from "drizzle-orm";
import { PageHeader, StatusPill } from "@/components/ui/misc";
import { pageAdmin } from "@/lib/auth/page";
import { db, t } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { integrations } from "@/lib/server/env";

export const metadata = { title: "Notification log" };

export default async function AdminDeliveriesPage() {
  await pageAdmin("/admin/deliveries");
  const rows = await db.select().from(t.notificationDeliveries).orderBy(desc(t.notificationDeliveries.createdAt)).limit(150);
  const status = [
    ["Email (Resend)", integrations.email(), "RESEND_API_KEY, EMAIL_FROM"],
    ["SMS", integrations.sms(), "SMS_PROVIDER + Twilio or MSG91 credentials"],
    ["WhatsApp Business", integrations.whatsapp(), "WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE_NAME"],
    ["Google login", integrations.google(), "GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET"],
    ["Cloud storage (Supabase)", integrations.supabaseStorage(), "STORAGE_DRIVER=supabase, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (local disk used otherwise)"],
    ["Database", Boolean(process.env.DATABASE_URL), "DATABASE_URL (embedded PGlite used otherwise)"],
  ] as const;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Platform" title="Integrations & notification log">
        In-app notifications always work. External channels are attempted only when configured — attempts that couldn&apos;t be sent are logged here as “not configured”.
      </PageHeader>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {status.map(([name, ok, env]) => (
          <div key={name} className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold">{name}</p>
              <StatusPill tone={ok ? "mint" : "warn"}>{ok ? "Configured" : "Not configured"}</StatusPill>
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-subtle">{env}</p>
          </div>
        ))}
      </section>
      <div className="overflow-x-auto rounded-2xl border border-line bg-s1">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-s2 text-left text-xs uppercase tracking-wide text-subtle">
            <tr>
              <th className="p-3">When</th>
              <th className="p-3">Channel</th>
              <th className="p-3">Recipient</th>
              <th className="p-3">Subject</th>
              <th className="p-3">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-muted">
                  No outbound notifications attempted yet.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="whitespace-nowrap p-3 text-xs">{formatDateTime(r.createdAt)}</td>
                <td className="p-3 uppercase">{r.channel}</td>
                <td className="p-3 font-mono text-xs">{r.recipient}</td>
                <td className="p-3">{r.subject}</td>
                <td className="p-3">
                  <StatusPill tone={r.status === "sent" ? "mint" : r.status === "failed" ? "danger" : "warn"}>{r.status.replace("_", " ")}</StatusPill>
                  {r.error && <p className="mt-1 max-w-xs truncate text-xs text-subtle" title={r.error}>{r.error}</p>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
