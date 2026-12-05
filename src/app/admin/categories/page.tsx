import { asc, sql } from "drizzle-orm";
import { CategoryEditor } from "@/components/admin/admin-actions";
import { PageHeader } from "@/components/ui/misc";
import { pageAdmin } from "@/lib/auth/page";
import { db, t } from "@/lib/db";

export const metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  await pageAdmin("/admin/categories");
  const C = t.propertyCategories;
  const rows = await db
    .select({ c: C, n: sql<number>`(select count(*)::int from properties p where p.category_id = "property_categories"."id")` })
    .from(C)
    .orderBy(asc(C.sortOrder));
  return (
    <div>
      <PageHeader eyebrow="Platform" title="Property categories" actions={<CategoryEditor label="Add category" />}>
        New categories appear automatically in search filters, the listing form and landing pages — no code changes needed.
      </PageHeader>
      <div className="overflow-x-auto rounded-2xl border border-line bg-s1">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-s2 text-left text-xs uppercase tracking-wide text-subtle">
            <tr>
              <th className="p-3">Category</th>
              <th className="p-3">Group</th>
              <th className="p-3">Bedrooms</th>
              <th className="p-3">Listings</th>
              <th className="p-3">Status</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ c, n }) => (
              <tr key={c.id} className="border-t border-line">
                <td className="p-3">
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-xs text-subtle">
                    {c.pluralName} · /{c.slug}
                  </p>
                </td>
                <td className="p-3 capitalize">{c.group}</td>
                <td className="p-3">{c.hasBedrooms ? "Yes" : "No"}</td>
                <td className="p-3 font-bold">{n}</td>
                <td className="p-3">{c.isActive ? "Active" : "Hidden"}</td>
                <td className="p-3 text-right">
                  <CategoryEditor
                    label="Edit"
                    value={{
                      id: c.id,
                      name: c.name,
                      pluralName: c.pluralName,
                      slug: c.slug,
                      group: c.group,
                      hasBedrooms: c.hasBedrooms,
                      description: c.description ?? "",
                      imageUrl: c.imageUrl ?? "",
                      isActive: c.isActive,
                      sortOrder: c.sortOrder,
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
