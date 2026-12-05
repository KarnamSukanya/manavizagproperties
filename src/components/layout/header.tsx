"use client";

import {
  Bell,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  X,
  ClipboardList,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client/api";
import { cn } from "@/lib/format";
import { useSession, useToast } from "../providers";
import { Logo } from "../ui/misc";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/buy-properties-in-vizag", label: "Buy" },
  { href: "/rent-properties-in-vizag", label: "Rent" },
  { href: "/lease-properties-in-vizag", label: "Lease" },
  { href: "/commercial-properties-in-vizag", label: "Commercial" },
  { href: "/map", label: "Explore Map" },
];

export function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("mvp-theme", next ? "dark" : "light");
    } catch {}
    setDark(next);
    window.dispatchEvent(new Event("mvp-theme"));
  };
  return (
    <button type="button" className="btn btn-ghost btn-icon" onClick={toggle} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>
      {dark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
}

function UserMenu({ unread }: { unread: number }) {
  const user = useSession()!;
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    toast("You have been logged out.", "success");
    router.push("/");
    router.refresh();
  };

  const isAdmin = user.roles.includes("admin");
  const item = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-s2";
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className="btn btn-ghost h-10 gap-2 pl-1.5 pr-2.5"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="relative grid size-8 place-items-center rounded-full bg-mint text-xs font-extrabold text-on">
          {initials(user.name)}
          {unread > 0 && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-bg bg-coral" />}
        </span>
        <span className="hidden max-w-[8rem] truncate text-sm font-semibold md:inline">{user.name.split(" ")[0]}</span>
        <ChevronDown size={16} className="text-subtle" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-50 w-64 animate-fade-up rounded-2xl border border-line bg-s1 p-2 shadow-[var(--shadow-lift)]">
          <div className="px-3 pb-2 pt-1.5">
            <p className="truncate text-sm font-bold">{user.name}</p>
            <p className="truncate text-xs text-subtle">{user.email ?? user.phone}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link role="menuitem" className={item} href="/dashboard">
            <LayoutDashboard size={17} /> Dashboard
          </Link>
          <Link role="menuitem" className={item} href="/dashboard/listings">
            <ClipboardList size={17} /> My listings
          </Link>
          <Link role="menuitem" className={item} href="/wishlist">
            <Heart size={17} /> Wishlist
          </Link>
          <Link role="menuitem" className={item} href="/dashboard/notifications">
            <Bell size={17} /> Notifications
            {unread > 0 && <span className="ml-auto rounded-full bg-coral px-2 py-0.5 text-[11px] font-bold text-on">{unread}</span>}
          </Link>
          <Link role="menuitem" className={item} href="/dashboard/settings">
            <Settings size={17} /> Account settings
          </Link>
          {isAdmin && (
            <Link role="menuitem" className={item} href="/admin">
              <ShieldCheck size={17} /> Admin dashboard
            </Link>
          )}
          <div className="my-1 h-px bg-line" />
          <button role="menuitem" className={cn(item, "w-full text-danger")} onClick={logout}>
            <LogOut size={17} /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

export function Header({ unread }: { unread: number }) {
  const user = useSession();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => setMobileOpen(false), [pathname]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-[1100] border-b border-line/70 bg-bg/85 backdrop-blur-md supports-[backdrop-filter]:bg-bg/75">
      <div className="container-page flex h-16 items-center gap-3">
        <Link href="/" aria-label="Mana Vizag Properties — home" className="shrink-0 rounded-xl">
          <Logo />
        </Link>
        <nav aria-label="Main" className="mx-auto hidden items-center gap-0.5 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              className={cn(
                "rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors",
                isActive(n.href) ? "bg-s2 text-fg" : "text-muted hover:bg-s2 hover:text-fg",
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <ThemeToggle />
          {user ? (
            <UserMenu unread={unread} />
          ) : (
            <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="btn btn-ghost btn-sm hidden sm:inline-flex">
              Login / Register
            </Link>
          )}
          <Link href="/list-property" className="btn btn-cta btn-sm hidden sm:inline-flex">
            List Your Property
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-icon lg:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <div className="animate-fade-up border-t border-line bg-bg lg:hidden">
          <nav aria-label="Mobile" className="container-page grid gap-1 py-3">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cn("rounded-xl px-3 py-3 text-base font-semibold", isActive(n.href) ? "bg-s2" : "hover:bg-s2")}
              >
                {n.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              {!user && (
                <Link href="/login" className="btn btn-outline">
                  Login / Register
                </Link>
              )}
              <Link href="/list-property" className={cn("btn btn-cta", user && "col-span-2")}>
                List Your Property
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
