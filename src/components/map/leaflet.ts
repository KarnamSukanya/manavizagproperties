"use client";

import type * as Leaflet from "leaflet";
import { useEffect, useState, type RefObject } from "react";
import { VIZAG_CENTER } from "@/lib/constants";

export type LeafletNS = typeof Leaflet;

let loader: Promise<LeafletNS> | null = null;

/** Load Leaflet (+ markercluster plugin, which extends the global `L`) once, client-side only. */
export function loadLeaflet(): Promise<LeafletNS> {
  if (!loader) {
    loader = (async () => {
      const mod = (await import("leaflet")) as unknown as { default?: LeafletNS } & LeafletNS;
      const L = (mod.default ?? mod) as LeafletNS;
      (window as unknown as { L: LeafletNS }).L = L;
      await import("leaflet.markercluster");
      return L;
    })();
  }
  return loader;
}

export const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export interface MapHandle {
  L: LeafletNS;
  map: Leaflet.Map;
}

/** Create a Leaflet map in `ref` and return it once ready. The map is removed on unmount. */
export function useLeafletMap(
  ref: RefObject<HTMLDivElement | null>,
  opts: { center?: { lat: number; lng: number }; zoom?: number; scrollWheelZoom?: boolean; zoomControl?: boolean } = {},
): MapHandle | null {
  const [handle, setHandle] = useState<MapHandle | null>(null);
  useEffect(() => {
    let cancelled = false;
    let map: Leaflet.Map | null = null;
    let ro: ResizeObserver | null = null;
    loadLeaflet().then((L) => {
      if (cancelled || !ref.current) return;
      const c = opts.center ?? VIZAG_CENTER;
      map = L.map(ref.current, { zoomControl: false, scrollWheelZoom: opts.scrollWheelZoom ?? true, attributionControl: true }).setView(
        [c.lat, c.lng],
        opts.zoom ?? 12,
      );
      if (opts.zoomControl !== false) L.control.zoom({ position: "topright" }).addTo(map);
      L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19, className: "mvp-tiles" }).addTo(map);
      ro = new ResizeObserver(() => map?.invalidateSize());
      ro.observe(ref.current);
      setHandle({ L, map });
    });
    return () => {
      cancelled = true;
      ro?.disconnect();
      map?.remove();
      setHandle(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return handle;
}
