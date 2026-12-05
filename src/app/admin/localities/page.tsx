import { asc, sql } from "drizzle-orm";
import { LocalityEditor } from "@/components/admin/admin-actions";
import { ApiButton } from "@/components/dashboard/actions";
import { PageHeader } from "@/components/ui/misc";
import { pageAdmin } from "@/lib/auth/page";
import { db, t } from "@/lib/db";

export const metadata = { title: "Localities" };

export default async function AdminLocalitiesPage() {
  await pageAdmin("/admin/localities");
  const L = t.localities;
  const rows = await db
    .select({ l: L, n: sql<number>`(select count(*)::int from properties p where p.locality_id = "localities"."id")` })
    .from(L)
    .orderBy(asc(L.sortOrder), asc(L.name));
  return (
    <div>
      <PageHeader eyebrow="Platform" title="Localities & city areas" actions={<LocalityEditor label="Add locality" />}>
        Locality names, map centres and listing counts power search, landing pages and the homepage map.
      </PageHeader>
      <div className="overflow-x-auto rounded-2xl border border-line bg-s1">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="bg-s2 text-left text-xs uppercase tracking-wide text-subtle">
            <tr>
              <th className="p-3">Locality</th>
              <th className="p-3">Zone / PIN</th>
              <th className="p-3">Centre</th>
              <th className="p-3">Listings</th>
              <th className="p-3">Flags</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ l, n }) => (
              <tr key={l.id} className="border-t border-line">
                <td className="p-3">
                  <p className="font-semibold">{l.name}</p>
                  <p className="font-mono text-xs text-subtle">/{l.slug}</p>
                </td>
                <td className="p-3">
                  {l.zone ?? "—"} · {l.pinCode ?? "—"}
                </td>
                <td className="p-3 font-mono text-xs">
                  {l.lat.toFixed(4)}, {l.lng.toFixed(4)}
                </td>
                <td className="p-3 font-bold">{n}</td>
                <td className="p-3 text-xs">
                  {l.isActive ? "Active" : "Hidden"}
                  {l.isPopular && " · Homepage"}
                  {l.boundary && " · Boundary"}
                </td>
                <td className="p-3">
                  <div className="flex justify-end gap-2">
                    <LocalityEditor
                      label="Edit"
                      value={{
                        id: l.id,
                        name: l.name,
                        slug: l.slug,
                        zone: l.zone ?? "",
                        pinCode: l.pinCode ?? "",
                        lat: l.lat,
                        lng: l.lng,
                        description: l.description ?? "",
                        boundary: l.boundary ? JSON.stringify(l.boundary) : "",
                        isActive: l.isActive,
                        isPopular: l.isPopular,
                        sortOrder: l.sortOrder,
                      }}
                    />
                    {n === 0 && (
                      <ApiButton url={`/api/admin/localities/${l.id}`} method="DELETE" confirm={`Delete ${l.name}?`} success="Locality deleted." className="btn btn-danger btn-sm">
                        Delete
                      </ApiButton>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
