"use client";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import type * as Leaflet from "leaflet";
import { useEffect, useRef } from "react";
import type { MapMarker } from "@/lib/data/properties";
import { VIZAG_CENTER } from "@/lib/constants";
import { cn, formatPriceShort } from "@/lib/format";
import { useLeafletMap } from "./leaflet";

export type BBox = [number, number, number, number];

export interface PropertyMapProps {
  markers: MapMarker[];
  /** Changing this re-fits the map to the current markers / focus. */
  fitKey: string;
  focus?: { lat: number; lng: number; zoom?: number } | null;
  boundaries?: { slug: string; name: string; boundary: Record<string, unknown> }[];
  radius?: { lat: number; lng: number; km: number } | null;
  userLocation?: { lat: number; lng: number } | null;
  activeId?: string | null;
  selectedId?: string | null;
  pickMode?: boolean;
  onSelect?: (id: string | null) => void;
  onMove?: (bbox: BBox, byUser: boolean) => void;
  onPick?: (lat: number, lng: number) => void;
  className?: string;
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export default function PropertyMap(props: PropertyMapProps) {
  const { markers, fitKey, focus, boundaries, radius, userLocation, activeId, selectedId, pickMode, className } = props;
  const ref = useRef<HTMLDivElement>(null);
  const handle = useLeafletMap(ref);
  const cb = useRef(props);
  cb.current = props;

  const cluster = useRef<Leaflet.MarkerClusterGroup | null>(null);
  const index = useRef(new Map<string, Leaflet.Marker>());
  /** Time of the last real user gesture on the map — moves shortly after one count as user moves. */
  const gestureAt = useRef(0);
  const layers = useRef<{ boundaries?: Leaflet.Layer; radius?: Leaflet.Layer; user?: Leaflet.Layer }>({});

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mark = () => (gestureAt.current = Date.now());
    const events = ["pointerdown", "pointerup", "wheel", "keydown", "touchend"] as const;
    events.forEach((ev) => el.addEventListener(ev, mark, { passive: true }));
    return () => events.forEach((ev) => el.removeEventListener(ev, mark));
  }, []);

  // Base wiring: cluster group + events
  useEffect(() => {
    if (!handle) return;
    const { L, map } = handle;
    const group = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 44,
      disableClusteringAtZoom: 15,
      spiderfyOnMaxZoom: true,
      chunkedLoading: true,
      iconCreateFunction: (c) => {
        const n = c.getChildCount();
        return L.divIcon({ html: `<div>${n}</div>`, className: cn("mvp-cluster", n >= 20 && "mvp-cluster--lg"), iconSize: L.point(46, 46) });
      },
    });
    map.addLayer(group);
    cluster.current = group;
    const onMoveEnd = () => {
      const b = map.getBounds();
      const byUser = Date.now() - gestureAt.current < 1500;
      cb.current.onMove?.([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], byUser);
    };
    const onClick = (e: Leaflet.LeafletMouseEvent) => {
      if (cb.current.pickMode && cb.current.onPick) cb.current.onPick(e.latlng.lat, e.latlng.lng);
      else cb.current.onSelect?.(null);
    };
    map.on("moveend", onMoveEnd);
    map.on("click", onClick);
    return () => {
      map.off("moveend", onMoveEnd);
      map.off("click", onClick);
      map.removeLayer(group);
    };
  }, [handle]);

  // Property markers (price labels, coloured by Buy / Rent / Lease)
  useEffect(() => {
    if (!handle || !cluster.current) return;
    const { L } = handle;
    const group = cluster.current;
    group.clearLayers();
    index.current.clear();
    const list = markers.map((m) => {
      const label = `${formatPriceShort(m.price)}${m.purpose === "sale" ? "" : "/mo"}`;
      const marker = L.marker([m.lat, m.lng], {
        icon: L.divIcon({
          className: "mvp-pin-icon",
          html: `<span class="mvp-pin mvp-pin--${m.purpose}" data-id="${m.id}">${escapeHtml(label)}</span>`,
          iconSize: [0, 0],
        }),
        keyboard: true,
        title: `${m.title} — ${label}`,
        alt: m.title,
        riseOnHover: true,
      });
      marker.on("click", () => cb.current.onSelect?.(m.id));
      index.current.set(m.id, marker);
      return marker;
    });
    group.addLayers(list);
  }, [handle, markers]);

  // Fit the view whenever the search (not the map position) changes
  useEffect(() => {
    if (!handle) return;
    const { L, map } = handle;
    gestureAt.current = 0;
    if (radius) {
      map.fitBounds(L.latLng(radius.lat, radius.lng).toBounds(radius.km * 2000), { maxZoom: 15 });
    } else if (markers.length) {
      const b = L.latLngBounds(markers.map((m) => [m.lat, m.lng] as [number, number]));
      map.fitBounds(b.pad(0.15), { maxZoom: 16 });
    } else if (focus) {
      map.setView([focus.lat, focus.lng], focus.zoom ?? 14);
    } else {
      map.setView([VIZAG_CENTER.lat, VIZAG_CENTER.lng], 12);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handle, fitKey]);

  // Highlight the hovered / selected listing
  useEffect(() => {
    if (!handle) return;
    for (const [id, marker] of index.current) {
      const on = id === activeId || id === selectedId;
      const el = marker.getElement();
      el?.querySelector(".mvp-pin")?.classList.toggle("is-active", on);
      el?.classList.toggle("is-front", on);
    }
  }, [handle, activeId, selectedId, markers]);

  // Locality boundaries (only where boundary data exists)
  useEffect(() => {
    if (!handle) return;
    const { L, map } = handle;
    layers.current.boundaries?.remove();
    if (boundaries?.length) {
      layers.current.boundaries = L.geoJSON(boundaries.map((b) => b.boundary) as never, {
        style: { color: "#0E6B5C", weight: 2, dashArray: "6 5", fillColor: "#A8E0D6", fillOpacity: 0.1 },
        interactive: false,
      }).addTo(map);
    }
  }, [handle, boundaries]);

  // Radius search circle
  useEffect(() => {
    if (!handle) return;
    const { L, map } = handle;
    layers.current.radius?.remove();
    if (radius) {
      layers.current.radius = L.layerGroup([
        L.circle([radius.lat, radius.lng], { radius: radius.km * 1000, color: "#D9826F", weight: 2, fillColor: "#D9826F", fillOpacity: 0.06, interactive: false }),
        L.marker([radius.lat, radius.lng], {
          icon: L.divIcon({ className: "", html: '<div class="mvp-drop-pin"></div>', iconSize: [26, 26], iconAnchor: [13, 26] }),
          interactive: false,
        }),
      ]).addTo(map);
    }
  }, [handle, radius]);

  // User location (only after the browser granted permission)
  useEffect(() => {
    if (!handle) return;
    const { L, map } = handle;
    layers.current.user?.remove();
    if (userLocation) {
      layers.current.user = L.marker([userLocation.lat, userLocation.lng], {
        icon: L.divIcon({ className: "", html: '<div class="mvp-userloc" title="Your location"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }),
        interactive: false,
        zIndexOffset: 500,
      }).addTo(map);
    }
  }, [handle, userLocation]);

  useEffect(() => {
    if (ref.current) ref.current.style.cursor = pickMode ? "crosshair" : "";
  }, [pickMode]);

  return <div ref={ref} className={cn("h-full w-full", className)} role="application" aria-label="Map of matching properties" />;
}
