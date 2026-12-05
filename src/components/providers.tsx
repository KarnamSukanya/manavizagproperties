"use client";

import { CircleCheck, Info, TriangleExclamationPoint, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MAX_COMPARE } from "@/lib/constants";
import { api, errorMessage } from "@/lib/client/api";
import { cn } from "@/lib/format";

export interface ClientUser {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  phoneVerified: boolean;
  emailVerified: boolean;
  hasPassword: boolean;
  roles: string[];
}

/* ── Session ─────────────────────────────────────────────────────────────── */
const SessionCtx = createContext<ClientUser | null>(null);
export const useSession = () => useContext(SessionCtx);

/* ── Toasts ──────────────────────────────────────────────────────────────── */
type ToastKind = "success" | "error" | "info";
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}
const ToastCtx = createContext<(message: string, kind?: ToastKind) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

function Toaster({ items, dismiss }: { items: ToastItem[]; dismiss: (id: number) => void }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[2000] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-5 sm:items-end"
    >
      {items.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          className="pointer-events-auto flex w-full max-w-sm animate-fade-up items-start gap-3 rounded-2xl border border-line bg-s1 p-3.5 pr-2 text-sm shadow-[var(--shadow-lift)]"
        >
          <span
            className={cn(
              "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full",
              t.kind === "success" && "bg-mint text-on",
              t.kind === "error" && "bg-error text-on",
              t.kind === "info" && "bg-s3 text-fg",
            )}
          >
            {t.kind === "success" ? <CircleCheck size={15} /> : t.kind === "error" ? <TriangleExclamationPoint size={14} /> : <Info size={14} />}
          </span>
          <p className="flex-1 pt-0.5 font-medium leading-snug">{t.message}</p>
          <button className="btn btn-ghost btn-icon size-7 rounded-lg" onClick={() => dismiss(t.id)} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ── Wishlist + comparison ───────────────────────────────────────────────── */
interface Shortlist {
  favourites: Set<string>;
  toggleFavourite: (id: string) => Promise<void>;
  compare: string[];
  toggleCompare: (id: string) => void;
  clearCompare: () => void;
}
const ShortlistCtx = createContext<Shortlist | null>(null);
export function useShortlist(): Shortlist {
  const ctx = useContext(ShortlistCtx);
  if (!ctx) throw new Error("useShortlist must be used inside <Providers>");
  return ctx;
}

const COMPARE_KEY = "mvp-compare";

function ShortlistProvider({
  user,
  initialFavourites,
  initialCompare,
  children,
}: {
  user: ClientUser | null;
  initialFavourites: string[];
  initialCompare: string[];
  children: ReactNode;
}) {
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const [favourites, setFavourites] = useState(() => new Set(initialFavourites));
  const [compare, setCompare] = useState<string[]>(initialCompare);
  const merged = useRef(false);

  // Guests keep their comparison list in localStorage; it is merged into the account after login.
  useEffect(() => {
    let stored: string[] = [];
    try {
      stored = JSON.parse(localStorage.getItem(COMPARE_KEY) ?? "[]");
    } catch {}
    if (!Array.isArray(stored)) stored = [];
    if (!user) {
      setCompare(stored.slice(0, MAX_COMPARE));
    } else if (stored.length && !merged.current) {
      merged.current = true;
      const toAdd = stored.filter((id) => !initialCompare.includes(id)).slice(0, MAX_COMPARE - initialCompare.length);
      Promise.allSettled(toAdd.map((propertyId) => api("/api/compare", { body: { propertyId } }))).then(() => {
        localStorage.removeItem(COMPARE_KEY);
        setCompare([...initialCompare, ...toAdd].slice(0, MAX_COMPARE));
      });
    }
  }, [user, initialCompare]);

  const toggleFavourite = useCallback(
    async (id: string) => {
      if (!user) {
        toast("Log in to save properties to your wishlist.", "info");
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }
      const wasSaved = favourites.has(id);
      setFavourites((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.delete(id);
        else next.add(id);
        return next;
      });
      try {
        await api("/api/favourites", { method: wasSaved ? "DELETE" : "POST", body: { propertyId: id } });
        toast(wasSaved ? "Removed from your wishlist." : "Saved to your wishlist.", "success");
      } catch (e) {
        setFavourites((prev) => {
          const next = new Set(prev);
          if (wasSaved) next.add(id);
          else next.delete(id);
          return next;
        });
        toast(errorMessage(e), "error");
      }
    },
    [user, favourites, toast, router, pathname],
  );

  const persistGuest = (ids: string[]) => {
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(ids));
    } catch {}
  };

  const toggleCompare = useCallback(
    (id: string) => {
      const has = compare.includes(id);
      if (!has && compare.length >= MAX_COMPARE) {
        toast(`You can compare up to ${MAX_COMPARE} properties. Remove one first.`, "error");
        return;
      }
      const next = has ? compare.filter((x) => x !== id) : [...compare, id];
      setCompare(next);
      if (user) {
        api("/api/compare", { method: has ? "DELETE" : "POST", body: { propertyId: id } }).catch((e) => {
          setCompare(compare);
          toast(errorMessage(e), "error");
        });
      } else persistGuest(next);
      if (!has) toast(`Added to comparison (${next.length}/${MAX_COMPARE}).`, "success");
    },
    [compare, user, toast],
  );

  const clearCompare = useCallback(() => {
    const prev = compare;
    setCompare([]);
    if (user) Promise.allSettled(prev.map((propertyId) => api("/api/compare", { method: "DELETE", body: { propertyId } })));
    else persistGuest([]);
  }, [compare, user]);

  const value = useMemo(
    () => ({ favourites, toggleFavourite, compare, toggleCompare, clearCompare }),
    [favourites, toggleFavourite, compare, toggleCompare, clearCompare],
  );
  return <ShortlistCtx.Provider value={value}>{children}</ShortlistCtx.Provider>;
}

export function Providers({
  user,
  favourites,
  compare,
  children,
}: {
  user: ClientUser | null;
  favourites: string[];
  compare: string[];
  children: ReactNode;
}) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idRef = useRef(0);
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const toast = useCallback(
    (message: string, kind: ToastKind = "info") => {
      const id = ++idRef.current;
      setToasts((all) => [...all.slice(-3), { id, kind, message }]);
      setTimeout(() => dismiss(id), kind === "error" ? 6000 : 3800);
    },
    [dismiss],
  );

  return (
    <SessionCtx.Provider value={user}>
      <ToastCtx.Provider value={toast}>
        <ShortlistProvider key={user?.id ?? "guest"} user={user} initialFavourites={favourites} initialCompare={compare}>
          {children}
        </ShortlistProvider>
        <Toaster items={toasts} dismiss={dismiss} />
      </ToastCtx.Provider>
    </SessionCtx.Provider>
  );
}
