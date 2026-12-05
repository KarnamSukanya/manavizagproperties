"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useRef } from "react";
import { useLeafletMap } from "./leaflet";

/** Click or drag to place the property marker. */
export default function LocationPicker({
  value,
  center,
  onChange,
}: {
  value: { lat: number; lng: number } | null;
  center: { lat: number; lng: number; zoom?: number };
  onChange: (v: { lat: number; lng: number }) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const handle = useLeafletMap(ref, { center, zoom: center.zoom ?? 15 });
  const marker = useRef<Leaflet.Marker | null>(null);
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    if (!handle) return;
    const { map } = handle;
    const onClick = (e: Leaflet.LeafletMouseEvent) => cb.current({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) });
    map.on("click", onClick);
    return () => {
      map.off("click", onClick);
    };
  }, [handle]);

  useEffect(() => {
    if (!handle) return;
    const { L, map } = handle;
    if (!value) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (!marker.current) {
      marker.current = L.marker([value.lat, value.lng], {
        draggable: true,
        autoPan: true,
        icon: L.divIcon({ className: "", html: '<div class="mvp-drop-pin"></div>', iconSize: [26, 26], iconAnchor: [13, 26] }),
        title: "Property location — drag to adjust",
      }).addTo(map);
      marker.current.on("dragend", () => {
        const ll = marker.current!.getLatLng();
        cb.current({ lat: +ll.lat.toFixed(6), lng: +ll.lng.toFixed(6) });
      });
    } else {
      marker.current.setLatLng([value.lat, value.lng]);
    }
    if (!map.getBounds().contains([value.lat, value.lng])) map.panTo([value.lat, value.lng]);
  }, [handle, value]);

  // Re-centre when the selected locality changes
  useEffect(() => {
    if (!handle || value) return;
    handle.map.setView([center.lat, center.lng], center.zoom ?? 15);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handle, center.lat, center.lng]);

  return <div ref={ref} className="h-full w-full" role="application" aria-label="Pick the property location on the map" />;
}
