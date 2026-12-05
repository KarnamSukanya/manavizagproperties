"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/format";

export interface NavItem {
  href: string;
  label: string;
  badge?: number;
  section?: string;
}

export function SideNav({ items, title }: { items: NavItem[]; title: string }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const sections = [...new Set(items.map((i) => i.section ?? ""))];
  return (
    <nav aria-label={title} className="lg:sticky lg:top-24">
      <div className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-2 lg:mx-0 lg:block lg:space-y-5 lg:overflow-visible lg:p-0">
        {sections.map((s) => (
          <div key={s} className="contents lg:block">
            {s && <p className="mb-1.5 hidden px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-subtle lg:block">{s}</p>}
            <ul className="contents lg:block lg:space-y-0.5">
              {items
                .filter((i) => (i.section ?? "") === s)
                .map((i) => {
                  const [path, query] = i.href.split("?");
                  const tab = new URLSearchParams(query ?? "").get("tab");
                  const samePath = path === pathname || (path !== "/dashboard" && path !== "/admin" && pathname.startsWith(`${path}/`));
                  const active = samePath && (tab ?? null) === (search.get("tab") ?? null);
                  return (
                    <li key={i.href} className="shrink-0">
                      <Link
                        href={i.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center justify-between gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition",
                          active ? "bg-fg text-bg" : "text-muted hover:bg-s2 hover:text-fg",
                        )}
                      >
                        {i.label}
                        {i.badge ? <span className={cn("rounded-full px-2 text-[11px] font-bold", active ? "bg-bg/20" : "bg-coral text-on")}>{i.badge}</span> : null}
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
