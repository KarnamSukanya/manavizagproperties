import { desc } from "drizzle-orm";
import { SimpleStatusSelect } from "@/components/admin/admin-actions";
import { PageHeader } from "@/components/ui/misc";
import { pageAdmin } from "@/lib/auth/page";
import { db, t } from "@/lib/db";
import { displayPhone, formatDateTime } from "@/lib/format";

export const metadata = { title: "Contact messages" };

export default async function AdminMessagesPage() {
  await pageAdmin("/admin/messages");
  const rows = await db.select().from(t.contactMessages).orderBy(desc(t.contactMessages.createdAt)).limit(200);
  return (
    <div>
      <PageHeader eyebrow="Leads" title="Contact messages" />
      {rows.length === 0 ? (
        <p className="card p-8 text-center text-muted">No messages yet.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((m) => (
            <li key={m.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold">{m.subject || "(no subject)"}</p>
                  <p className="text-sm text-muted">
                    {m.name} · <a href={`mailto:${m.email}`} className="text-accent hover:underline">{m.email}</a>
                    {m.phone && ` · ${displayPhone(m.phone)}`} · {formatDateTime(m.createdAt)}
                  </p>
                </div>
                <SimpleStatusSelect
                  url={`/api/admin/messages/${m.id}`}
                  value={m.status}
                  options={[
                    ["new", "New"],
                    ["read", "Read"],
                    ["closed", "Closed"],
                  ]}
                />
              </div>
              <p className="mt-2 whitespace-pre-line text-sm">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
