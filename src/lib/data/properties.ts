import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, isNotNull, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { cache } from "react";
import { PAGE_SIZE, type SortValue } from "@/lib/constants";
import { db, t } from "@/lib/db";
import type { SearchFilters } from "@/lib/search/params";

const P = t.properties;
const C = t.propertyCategories;
const L = t.localities;

// Correlated subqueries use explicit table names: Drizzle omits the table qualifier in single-table selects.
const coverUrl = sql<string | null>`(select pi.url from property_images pi where pi.property_id = "properties"."id" and pi.kind <> 'floor_plan' order by pi.sort_order asc, pi.created_at asc limit 1)`;

export const cardColumns = {
  id: P.id,
  listingCode: P.listingCode,
  slug: P.slug,
  title: P.title,
  excerpt: sql<string>`left(${P.description}, 200)`,
  purpose: P.purpose,
  saleType: P.saleType,
  status: P.status,
  price: P.price,
  priceNegotiable: P.priceNegotiable,
  bhk: P.bhk,
  bedrooms: P.bedrooms,
  bathrooms: P.bathrooms,
  builtUpArea: P.builtUpArea,
  plotArea: P.plotArea,
  plotAreaUnit: P.plotAreaUnit,
  furnishing: P.furnishing,
  possessionStatus: P.possessionStatus,
  isVerified: P.isVerified,
  isFeatured: P.isFeatured,
  isSample: P.isSample,
  lat: P.lat,
  lng: P.lng,
  viewCount: P.viewCount,
  address: sql<string | null>`case when ${P.showExactAddress} then ${P.addressLine} else null end`,
  listedAt: sql<Date>`coalesce(${P.approvedAt}, ${P.createdAt})`.mapWith(P.createdAt),
  categoryName: C.name,
  categorySlug: C.slug,
  hasBedrooms: C.hasBedrooms,
  localityName: L.name,
  localitySlug: L.slug,
  coverUrl,
  imageCount: sql<number>`(select count(*)::int from property_images pi where pi.property_id = "properties"."id")`,
};

const markerColumns = {
  id: P.id,
  listingCode: P.listingCode,
  slug: P.slug,
  title: P.title,
  purpose: P.purpose,
  saleType: P.saleType,
  price: P.price,
  lat: P.lat,
  lng: P.lng,
  bhk: P.bhk,
  builtUpArea: P.builtUpArea,
  plotArea: P.plotArea,
  plotAreaUnit: P.plotAreaUnit,
  isSample: P.isSample,
  isVerified: P.isVerified,
  categoryName: C.name,
  hasBedrooms: C.hasBedrooms,
  localityName: L.name,
  coverUrl,
};

function cardsQuery() {
  return db.select(cardColumns).from(P).innerJoin(C, eq(P.categoryId, C.id)).innerJoin(L, eq(P.localityId, L.id));
}

export type PropertyCard = Awaited<ReturnType<ReturnType<typeof cardsQuery>["execute"]>>[number];
export type MapMarker = {
  id: string;
  listingCode: string;
  slug: string;
  title: string;
  purpose: "sale" | "rent" | "lease";
  saleType: "new" | "resale" | null;
  price: number;
  lat: number;
  lng: number;
  bhk: number | null;
  builtUpArea: number | null;
  plotArea: number | null;
  plotAreaUnit: "sqft" | "sqyd" | "sqm" | "acre" | null;
  isSample: boolean;
  isVerified: boolean;
  categoryName: string;
  hasBedrooms: boolean;
  localityName: string;
  coverUrl: string | null;
};

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** SQL conditions for public search. Only approved listings are ever returned. */
export function buildConditions(f: SearchFilters): SQL[] {
  const c: SQL[] = [eq(P.status, "approved")];
  if (f.purpose) c.push(eq(P.purpose, f.purpose));
  if (f.sale) c.push(eq(P.saleType, f.sale));
  if (f.type.length) c.push(inArray(C.slug, f.type));
  if (f.group) c.push(eq(C.group, f.group));
  if (f.loc.length) c.push(inArray(L.slug, f.loc));
  if (f.q) {
    const like = `%${escapeLike(f.q)}%`;
    c.push(or(ilike(P.title, like), ilike(P.description, like), ilike(L.name, like), ilike(P.addressLine, like), ilike(P.listingCode, like))!);
  }
  if (f.minPrice != null) c.push(gte(P.price, f.minPrice));
  if (f.maxPrice != null) c.push(lte(P.price, f.maxPrice));
  if (f.bhk.length) {
    const exact = f.bhk.filter((b) => b < 5);
    const parts: SQL[] = [];
    if (exact.length) parts.push(inArray(P.bhk, exact));
    if (f.bhk.includes(5)) parts.push(gte(P.bhk, 5));
    c.push(or(...parts)!);
  }
  if (f.beds) c.push(gte(P.bedrooms, f.beds));
  if (f.baths) c.push(gte(P.bathrooms, f.baths));
  const area = sql`coalesce(${P.builtUpArea}, ${P.plotAreaSqft})`;
  if (f.minArea != null) c.push(sql`${area} >= ${f.minArea}`);
  if (f.maxArea != null) c.push(sql`${area} <= ${f.maxArea}`);
  if (f.furnishing.length) c.push(inArray(P.furnishing, f.furnishing));
  if (f.possession) c.push(eq(P.possessionStatus, f.possession));
  if (f.maxAge != null) c.push(sql`coalesce(${P.ageYears}, 0) <= ${f.maxAge}`);
  if (f.minFloor != null) c.push(gte(P.floorNumber, f.minFloor));
  if (f.maxFloor != null) c.push(lte(P.floorNumber, f.maxFloor));
  if (f.maxTotalFloors != null) c.push(lte(P.totalFloors, f.maxTotalFloors));
  if (f.parking) c.push(and(isNotNull(P.parking), ne(P.parking, "none"))!);
  if (f.facing.length) c.push(inArray(P.facing, f.facing));
  if (f.gated) c.push(eq(P.gatedCommunity, true));
  if (f.amenities.length) {
    const sub = db
      .select({ id: t.propertyAmenities.propertyId })
      .from(t.propertyAmenities)
      .innerJoin(t.amenities, eq(t.propertyAmenities.amenityId, t.amenities.id))
      .where(inArray(t.amenities.slug, f.amenities))
      .groupBy(t.propertyAmenities.propertyId)
      .having(sql`count(*) = ${f.amenities.length}`);
    c.push(inArray(P.id, sub));
  }
  if (f.listedBy) c.push(eq(P.listedBy, f.listedBy));
  if (f.verified) c.push(eq(P.isVerified, true));
  if (f.maxDeposit != null) c.push(sql`coalesce(${P.securityDeposit}, 0) <= ${f.maxDeposit}`);
  if (f.maxMaintenance != null) c.push(sql`coalesce(${P.maintenanceCharges}, 0) <= ${f.maxMaintenance}`);
  if (f.availableBy) c.push(sql`coalesce(${P.availableFrom}, current_date) <= ${f.availableBy}::date`);
  if (f.minLease != null) c.push(gte(P.leaseDurationMonths, f.minLease));
  if (f.maxLease != null) c.push(lte(P.leaseDurationMonths, f.maxLease));
  if (f.maxAdvance != null) c.push(sql`coalesce(${P.advanceAmount}, 0) <= ${f.maxAdvance}`);
  if (f.usage) c.push(or(eq(P.propertyUsage, f.usage), eq(P.propertyUsage, "any"))!);
  if (f.lat != null && f.lng != null && f.radius) {
    const dLat = f.radius / 111;
    const dLng = f.radius / (111 * Math.cos((f.lat * Math.PI) / 180));
    c.push(sql`${P.lat} between ${f.lat - dLat} and ${f.lat + dLat}`);
    c.push(sql`${P.lng} between ${f.lng - dLng} and ${f.lng + dLng}`);
    c.push(sql`${distanceKm(f.lat, f.lng)} <= ${f.radius}`);
  }
  if (f.bbox) {
    const [w, s, e, n] = f.bbox;
    c.push(sql`${P.lat} between ${s} and ${n}`);
    c.push(sql`${P.lng} between ${w} and ${e}`);
  }
  return c;
}

export function distanceKm(lat: number, lng: number): SQL {
  return sql`(6371 * acos(least(1, greatest(-1,
    cos(radians(${lat}::float8)) * cos(radians(${P.lat})) * cos(radians(${P.lng}) - radians(${lng}::float8))
    + sin(radians(${lat}::float8)) * sin(radians(${P.lat}))))))`;
}

function orderFor(sort: SortValue): SQL[] {
  switch (sort) {
    case "price_asc":
      return [asc(P.price), desc(P.createdAt)];
    case "price_desc":
      return [desc(P.price), desc(P.createdAt)];
    case "views":
      return [desc(P.viewCount), desc(P.createdAt)];
    case "area_desc":
      return [sql`coalesce(${P.builtUpArea}, ${P.plotAreaSqft}) desc nulls last`, desc(P.createdAt)];
    default:
      return [sql`coalesce(${P.approvedAt}, ${P.createdAt}) desc`, desc(P.id)];
  }
}

export interface SearchResult {
  items: PropertyCard[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export async function searchProperties(f: SearchFilters, pageSize = PAGE_SIZE): Promise<SearchResult> {
  const where = and(...buildConditions(f));
  const [items, totals] = await Promise.all([
    cardsQuery()
      .where(where)
      .orderBy(...orderFor(f.sort))
      .limit(pageSize)
      .offset((f.page - 1) * pageSize),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(P)
      .innerJoin(C, eq(P.categoryId, C.id))
      .innerJoin(L, eq(P.localityId, L.id))
      .where(where),
  ]);
  const total = totals[0]?.total ?? 0;
  return { items, total, page: f.page, pageSize, pages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function searchMarkers(f: SearchFilters, limit = 800): Promise<MapMarker[]> {
  return db
    .select(markerColumns)
    .from(P)
    .innerJoin(C, eq(P.categoryId, C.id))
    .innerJoin(L, eq(P.localityId, L.id))
    .where(and(...buildConditions(f)))
    .orderBy(...orderFor(f.sort))
    .limit(limit);
}

export async function getFeaturedProperties(limit = 6): Promise<PropertyCard[]> {
  return cardsQuery()
    .where(and(eq(P.status, "approved"), eq(P.isFeatured, true)))
    .orderBy(sql`coalesce(${P.approvedAt}, ${P.createdAt}) desc`)
    .limit(limit);
}

export async function getRecentProperties(sort: SortValue = "recent", limit = 8): Promise<PropertyCard[]> {
  return cardsQuery().where(eq(P.status, "approved")).orderBy(...orderFor(sort)).limit(limit);
}

/** Cards by id, preserving the given order. `publicOnly` restricts to approved listings. */
export async function getCardsByIds(ids: string[], publicOnly = true): Promise<PropertyCard[]> {
  const valid = ids.filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (!valid.length) return [];
  const rows = await cardsQuery().where(and(inArray(P.id, valid), publicOnly ? eq(P.status, "approved") : undefined));
  const byId = new Map(rows.map((r) => [r.id, r]));
  return valid.map((id) => byId.get(id)).filter((r): r is PropertyCard => Boolean(r));
}

export async function getSimilarProperties(p: { id: string; purpose: "sale" | "rent" | "lease"; price: number; categoryId: string; localityId: string; bhk: number | null }, limit = 6) {
  return cardsQuery()
    .where(
      and(
        eq(P.status, "approved"),
        ne(P.id, p.id),
        eq(P.purpose, p.purpose),
        or(eq(P.categoryId, p.categoryId), eq(P.localityId, p.localityId)),
        sql`${P.price} between ${Math.floor(p.price * 0.5)} and ${Math.ceil(p.price * 1.6)}`,
      ),
    )
    .orderBy(
      sql`(case when ${P.localityId} = ${p.localityId} then 0 else 1 end)`,
      sql`(case when ${P.categoryId} = ${p.categoryId} then 0 else 1 end)`,
      sql`(case when ${P.bhk} is not distinct from ${p.bhk} then 0 else 1 end)`,
      sql`abs(${P.price} - ${p.price})`,
    )
    .limit(limit);
}

/** Categories, localities (with live listing counts) and amenities for search UIs. */
export const getFilterOptions = cache(async () => {
  const [categories, localities, amenities] = await Promise.all([
    db
      .select({
        id: C.id,
        slug: C.slug,
        name: C.name,
        pluralName: C.pluralName,
        group: C.group,
        hasBedrooms: C.hasBedrooms,
        imageUrl: C.imageUrl,
        count: sql<number>`(select count(*)::int from properties p where p.category_id = "property_categories"."id" and p.status = 'approved')`,
      })
      .from(C)
      .where(eq(C.isActive, true))
      .orderBy(asc(C.sortOrder), asc(C.name)),
    db
      .select({
        id: L.id,
        slug: L.slug,
        name: L.name,
        zone: L.zone,
        lat: L.lat,
        lng: L.lng,
        isPopular: L.isPopular,
        count: sql<number>`(select count(*)::int from properties p where p.locality_id = "localities"."id" and p.status = 'approved')`,
      })
      .from(L)
      .where(eq(L.isActive, true))
      .orderBy(asc(L.sortOrder), asc(L.name)),
    db.select({ slug: t.amenities.slug, name: t.amenities.name }).from(t.amenities).orderBy(asc(t.amenities.sortOrder), asc(t.amenities.name)),
  ]);
  return { categories, localities, amenities };
});

export type FilterOptions = Awaited<ReturnType<typeof getFilterOptions>>;
export type CategoryOption = FilterOptions["categories"][number];
export type LocalityOption = FilterOptions["localities"][number];

export async function getLocalityBoundaries(slugs: string[]) {
  if (!slugs.length) return [];
  const rows = await db
    .select({ slug: L.slug, name: L.name, boundary: L.boundary })
    .from(L)
    .where(and(inArray(L.slug, slugs), isNotNull(L.boundary)));
  return rows.filter((r) => r.boundary) as { slug: string; name: string; boundary: Record<string, unknown> }[];
}

/** Record locality searches for the "most searched locations" report. Never throws. */
export async function logSearch(f: SearchFilters): Promise<void> {
  try {
    if (f.page > 1 || f.bbox) return;
    if (f.loc.length) {
      const ids = await db.select({ id: L.id }).from(L).where(inArray(L.slug, f.loc));
      if (ids.length) await db.insert(t.searchLogs).values(ids.map((r) => ({ localityId: r.id, purpose: f.purpose ?? null, query: f.q ?? null })));
    } else if (f.q) {
      await db.insert(t.searchLogs).values({ query: f.q, purpose: f.purpose ?? null });
    }
  } catch (e) {
    console.error("[search] log failed", e);
  }
}

/** Full property row with joins — callers must sanitise before sending to the browser. */
export async function getPropertyRowByCode(code: string) {
  const [row] = await db
    .select({
      p: P,
      categoryName: C.name,
      categorySlug: C.slug,
      categoryGroup: C.group,
      hasBedrooms: C.hasBedrooms,
      localityName: L.name,
      localitySlug: L.slug,
      ownerName: t.users.name,
    })
    .from(P)
    .innerJoin(C, eq(P.categoryId, C.id))
    .innerJoin(L, eq(P.localityId, L.id))
    .innerJoin(t.users, eq(P.ownerId, t.users.id))
    .where(eq(P.listingCode, code.toUpperCase()))
    .limit(1);
  if (!row) return null;
  const [images, amenityRows] = await Promise.all([
    db
      .select({ id: t.propertyImages.id, url: t.propertyImages.url, kind: t.propertyImages.kind, caption: t.propertyImages.caption })
      .from(t.propertyImages)
      .where(eq(t.propertyImages.propertyId, row.p.id))
      .orderBy(asc(t.propertyImages.sortOrder), asc(t.propertyImages.createdAt)),
    db
      .select({ slug: t.amenities.slug, name: t.amenities.name })
      .from(t.propertyAmenities)
      .innerJoin(t.amenities, eq(t.propertyAmenities.amenityId, t.amenities.id))
      .where(eq(t.propertyAmenities.propertyId, row.p.id))
      .orderBy(asc(t.amenities.sortOrder)),
  ]);
  return { ...row, images, amenities: amenityRows };
}

export type PropertyRow = NonNullable<Awaited<ReturnType<typeof getPropertyRowByCode>>>;

/** Extract the listing code from /property/{slug}-{code} */
export function codeFromSlug(slug: string): string | null {
  const m = slug.match(/(?:^|-)(mv\d{6})$/i);
  return m ? m[1].toUpperCase() : null;
}
