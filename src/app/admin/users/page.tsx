import { desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { UserControls } from "@/components/admin/admin-actions";
import { PageHeader, StatusPill } from "@/components/ui/misc";
import { pageAdmin } from "@/lib/auth/page";
import { ROLE_LABEL } from "@/lib/constants";
import { db, t } from "@/lib/db";
import type { UserRole } from "@/lib/db/schema";
import { displayPhone, formatDate } from "@/lib/format";

export const metadata = { title: "Users" };

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string }> }) {
  const me = await pageAdmin("/admin/users");
  const { q, role } = await searchParams;
  const U = t.users;
  const conds: SQL[] = [];
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    conds.push(or(ilike(U.name, like), ilike(U.email, like), ilike(U.phone, like))!);
  }
  if (role && role in ROLE_LABEL) conds.push(inArray(U.id, db.select({ id: t.userRoles.userId }).from(t.userRoles).where(eq(t.userRoles.role, role as UserRole))));
  const users = await db
    .select({
      u: U,
      roles: sql<string[]>`coalesce((select array_agg(role::text) from user_roles r where r.user_id = "users"."id"), '{}')`,
      listings: sql<number>`(select count(*)::int from properties p where p.owner_id = "users"."id")`,
    })
    .from(U)
    .where(conds.length ? sql.join(conds, sql` and `) : undefined)
    .orderBy(desc(U.createdAt))
    .limit(200);

  return (
    <div>
      <PageHeader eyebrow="Platform" title="Users">
        Manage owners, agents and buyers. Suspended or blocked users are signed out immediately.
      </PageHeader>
      <form className="mb-5 flex flex-wrap gap-2" method="get">
        <input name="q" defaultValue={q} className="input h-9 w-64 text-sm" placeholder="Search name, email or phone" />
        <select name="role" defaultValue={role ?? ""} className="input h-9 w-auto text-sm">
          <option value="">All roles</option>
          {Object.entries(ROLE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button className="btn btn-dark btn-sm h-9">Filter</button>
      </form>
      <ul className="space-y-3">
        {users.map(({ u, roles, listings }) => (
          <li key={u.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-bold">
                  {u.name} {u.id === me.id && <span className="text-xs text-subtle">(you)</span>}
                </p>
                <p className="text-sm text-muted">
                  {u.email ?? "no email"} {u.email && (u.emailVerifiedAt ? "✓" : "(unverified)")} · {u.phone ? displayPhone(u.phone) : "no phone"}{" "}
                  {u.phone && (u.phoneVerifiedAt ? "✓" : "(unverified)")}
                </p>
                <p className="mt-1 text-xs text-subtle">
                  {roles.map((r) => ROLE_LABEL[r as UserRole] ?? r).join(", ") || "no roles"} · {listings} listing{listings === 1 ? "" : "s"} · joined {formatDate(u.createdAt)}
                  {u.lastLoginAt && ` · last login ${formatDate(u.lastLoginAt)}`}
                </p>
              </div>
              <StatusPill tone={u.status === "active" ? "mint" : "danger"}>{u.status}</StatusPill>
            </div>
            <div className="mt-3 border-t border-line pt-3">
              <UserControls id={u.id} status={u.status} roles={roles} emailVerified={Boolean(u.emailVerifiedAt)} phoneVerified={Boolean(u.phoneVerifiedAt)} isSelf={u.id === me.id} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
