"use client";

import { Bus, GraduationCap, Landmark, ShoppingBag, Stethoscope } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/format";
import { SinglePropertyMap } from "../map/dynamic";
import type { NearbyPoint } from "../map/single-property-map";

interface Place extends NearbyPoint {
  kind: string;
  distanceKm: number;
}

const GROUPS = [
  { id: "education", label: "Schools & colleges", Icon: GraduationCap },
  { id: "health", label: "Hospitals & clinics", Icon: Stethoscope },
  { id: "shopping", label: "Shopping", Icon: ShoppingBag },
  { id: "transport", label: "Public transport", Icon: Bus },
  { id: "landmark", label: "Landmarks & parks", Icon: Landmark },
] as const;

export function PropertyLocation({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const [state, setState] = useState<{ status: "loading" | "ok" | "error"; places: Place[] }>({ status: "loading", places: [] });
  const [active, setActive] = useState<string | null>(null);
  const [group, setGroup] = useState<string>("all");

  useEffect(() => {
    let alive = true;
    fetch(`/api/nearby?lat=${lat}&lng=${lng}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { places: Place[] }) => alive && setState({ status: "ok", places: d.places }))
      .catch(() => alive && setState({ status: "error", places: [] }));
    return () => {
      alive = false;
    };
  }, [lat, lng]);

  const shown = state.places.filter((p) => group === "all" || p.group === group);

  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="h-[320px] overflow-hidden rounded-3xl border border-line sm:h-[380px]">
        <SinglePropertyMap lat={lat} lng={lng} label={label} nearby={shown} highlight={active} />
      </div>
      <div className="card flex max-h-[380px] flex-col overflow-hidden">
        <div className="scrollbar-none flex gap-1.5 overflow-x-auto border-b border-line p-3">
          <button className="chip h-8 shrink-0 text-xs" data-active={group === "all"} onClick={() => setGroup("all")}>
            All
          </button>
          {GROUPS.map((g) => (
            <button key={g.id} className="chip h-8 shrink-0 text-xs" data-active={group === g.id} onClick={() => setGroup(g.id)}>
              <g.Icon size={13} /> {g.label.split(" ")[0]}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {state.status === "loading" && (
            <div className="space-y-2 p-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton h-10" />
              ))}
            </div>
          )}
          {state.status === "error" && <p className="p-3 text-sm text-muted">Nearby places couldn&apos;t be loaded right now. The property location on the map is still accurate.</p>}
          {state.status === "ok" && shown.length === 0 && <p className="p-3 text-sm text-muted">No mapped places of this type within 2.5 km.</p>}
          <ul>
            {shown.map((p) => {
              const g = GROUPS.find((x) => x.id === p.group)!;
              return (
                <li key={p.id}>
                  <button
                    className={cn("flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm transition hover:bg-s2", active === p.id && "bg-s2")}
                    onMouseEnter={() => setActive(p.id)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(p.id)}
                    onBlur={() => setActive(null)}
                  >
                    <g.Icon size={16} className="shrink-0 text-accent" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="text-xs capitalize text-subtle">{p.kind}</span>
                    </span>
                    <span className="shrink-0 text-xs font-bold tabular-nums text-muted">
                      {p.distanceKm < 1 ? `${Math.round(p.distanceKm * 1000)} m` : `${p.distanceKm.toFixed(1)} km`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="border-t border-line px-3 py-2 text-[11px] text-subtle">Places data © OpenStreetMap contributors. Straight-line distances.</p>
      </div>
    </div>
  );
}

export function ViewTracker({ id }: { id: string }) {
  useEffect(() => {
    const key = `mvp-viewed-${id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    fetch(`/api/properties/${id}/view`, { method: "POST" }).catch(() => {});
  }, [id]);
  return null;
}
