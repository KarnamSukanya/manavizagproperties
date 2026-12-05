"use client";

import "leaflet/dist/leaflet.css";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useLeafletMap } from "./leaflet";

export interface LocalityPoint {
  slug: string;
  name: string;
  lat: number;
  lng: number;
  count: number;
}

/** Overview map of Vizag localities with live listing counts. Clicking one opens its search page. */
export default function LocalityMap({ localities }: { localities: LocalityPoint[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const handle = useLeafletMap(ref, { zoom: 11, scrollWheelZoom: false });

  useEffect(() => {
    if (!handle) return;
    const { L, map } = handle;
    const markers = localities.map((l) => {
      const m = L.marker([l.lat, l.lng], {
        icon: L.divIcon({
          className: "",
          html: `<span class="mvp-locality-pin">${l.name.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)}<b>${l.count}</b></span>`,
          iconSize: [0, 0],
        }),
        keyboard: true,
        title: `${l.name}: ${l.count} listing${l.count === 1 ? "" : "s"}`,
      });
      m.on("click", () => router.push(`/properties-in-${l.slug}`));
      return m.addTo(map);
    });
    if (localities.length) map.fitBounds(L.latLngBounds(localities.map((l) => [l.lat, l.lng] as [number, number])).pad(0.08));
    return () => markers.forEach((m) => m.remove());
  }, [handle, localities, router]);

  return <div ref={ref} className="h-full w-full" role="application" aria-label="Map of Vizag localities" />;
}
