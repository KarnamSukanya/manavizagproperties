import "server-only";
import { z } from "zod";
import { badRequest } from "@/lib/server/api";

export const localityBody = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(80).optional(),
  zone: z.string().trim().max(80).nullable().optional(),
  pinCode: z.string().regex(/^\d{6}$/).nullable().optional().or(z.literal("")),
  lat: z.number().min(17).max(18.6),
  lng: z.number().min(82.6).max(84),
  description: z.string().trim().max(1000).nullable().optional(),
  boundary: z.string().max(500_000).nullable().optional(),
  isActive: z.boolean().default(true),
  isPopular: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(10000).default(100),
});

export function parseBoundary(raw: string | null | undefined): Record<string, unknown> | null {
  if (!raw?.trim()) return null;
  try {
    const g = JSON.parse(raw);
    const type = g?.type === "Feature" ? g.geometry?.type : g?.type;
    if (!["Polygon", "MultiPolygon", "Feature", "FeatureCollection"].includes(g?.type) || (g.type === "Feature" && !["Polygon", "MultiPolygon"].includes(type)))
      throw new Error();
    return g;
  } catch {
    throw badRequest("Boundary must be valid GeoJSON (Polygon, MultiPolygon, Feature or FeatureCollection).");
  }
}

export const categoryBody = z.object({
  name: z.string().trim().min(2).max(120),
  pluralName: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(80).optional(),
  group: z.enum(["residential", "commercial", "land", "other"]),
  hasBedrooms: z.boolean().default(false),
  description: z.string().trim().max(1000).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(10000).default(100),
});

