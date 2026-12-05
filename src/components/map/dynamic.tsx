"use client";

import dynamic from "next/dynamic";

const Loading = () => <div className="skeleton h-full w-full rounded-none" aria-label="Loading map" />;

// Leaflet touches `window`, so maps are client-only.
export const PropertyMap = dynamic(() => import("./property-map"), { ssr: false, loading: Loading });
export const LocalityMap = dynamic(() => import("./locality-map"), { ssr: false, loading: Loading });
export const LocationPicker = dynamic(() => import("./location-picker"), { ssr: false, loading: Loading });
export const SinglePropertyMap = dynamic(() => import("./single-property-map"), { ssr: false, loading: Loading });
