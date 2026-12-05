"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useRef } from "react";
import { useLeafletMap } from "./leaflet";

export interface NearbyPoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  group: string;
}

const GROUP_COLOR: Record<string, string> = {
  education: "#7CC4FF",
  health: "#FF9C8A",
  shopping: "#E9C46A",
  transport: "#A8E0D6",
  landmark: "#C8B6FF",
};

export default function SinglePropertyMap({
  lat,
  lng,
  label,
  nearby = [],
  highlight,
}: {
  lat: number;
  lng: number;
  label: string;
  nearby?: NearbyPoint[];
  highlight?: string | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const handle = useLeafletMap(ref, { center: { lat, lng }, zoom: 15, scrollWheelZoom: false });
  const nearbyLayer = useRef<Leaflet.LayerGroup | null>(null);
  const nearbyIndex = useRef(new Map<string, Leaflet.CircleMarker>());

  useEffect(() => {
    if (!handle) return;
    const { L, map } = handle;
    const m = L.marker([lat, lng], {
      icon: L.divIcon({ className: "", html: '<div class="mvp-drop-pin"></div>', iconSize: [26, 26], iconAnchor: [13, 26] }),
      title: label,
      zIndexOffset: 1000,
    }).addTo(map);
    return () => {
      m.remove();
    };
  }, [handle, lat, lng, label]);

  useEffect(() => {
    if (!handle) return;
    const { L, map } = handle;
    nearbyLayer.current?.remove();
    nearbyIndex.current.clear();
    if (!nearby.length) return;
    const group = L.layerGroup(
      nearby.map((p) => {
        const c = L.circleMarker([p.lat, p.lng], {
          radius: 6,
          color: "#fff",
          weight: 2,
          fillColor: GROUP_COLOR[p.group] ?? "#A8E0D6",
          fillOpacity: 1,
        }).bindTooltip(p.name, { direction: "top", offset: [0, -6] });
        nearbyIndex.current.set(p.id, c);
        return c;
      }),
    ).addTo(map);
    nearbyLayer.current = group;
    const b = L.latLngBounds([[lat, lng], ...nearby.map((p) => [p.lat, p.lng] as [number, number])]);
    map.fitBounds(b.pad(0.1), { maxZoom: 16 });
  }, [handle, nearby, lat, lng]);

  useEffect(() => {
    for (const [id, c] of nearbyIndex.current) {
      if (id === highlight) {
        c.setStyle({ radius: 10 } as Leaflet.CircleMarkerOptions).openTooltip();
        c.bringToFront();
      } else {
        c.setStyle({ radius: 6 } as Leaflet.CircleMarkerOptions).closeTooltip();
      }
    }
  }, [highlight, nearby]);

  return <div ref={ref} className="h-full w-full" role="application" aria-label={`Map showing ${label}`} />;
}
