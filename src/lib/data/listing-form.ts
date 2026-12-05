import "server-only";
import { asc, eq } from "drizzle-orm";
import type { WizardData } from "@/components/listing/listing-wizard";
import { db, t } from "@/lib/db";
import type { Property } from "@/lib/db/schema";

/** Options needed by the listing wizard (active categories, localities, amenities). */
export async function wizardOptions() {
  const [categories, localities, amenities] = await Promise.all([
    db
      .select({ slug: t.propertyCategories.slug, name: t.propertyCategories.name, group: t.propertyCategories.group, hasBedrooms: t.propertyCategories.hasBedrooms })
      .from(t.propertyCategories)
      .where(eq(t.propertyCategories.isActive, true))
      .orderBy(asc(t.propertyCategories.sortOrder)),
    db
      .select({ slug: t.localities.slug, name: t.localities.name, lat: t.localities.lat, lng: t.localities.lng, pinCode: t.localities.pinCode })
      .from(t.localities)
      .where(eq(t.localities.isActive, true))
      .orderBy(asc(t.localities.name)),
    db.select({ slug: t.amenities.slug, name: t.amenities.name }).from(t.amenities).orderBy(asc(t.amenities.sortOrder)),
  ]);
  return { categories, localities, amenities };
}

/** Convert a stored listing into wizard state for editing. */
export async function wizardDataFor(p: Property): Promise<WizardData> {
  const [cat, loc, images, ams, docs] = await Promise.all([
    db.select({ slug: t.propertyCategories.slug }).from(t.propertyCategories).where(eq(t.propertyCategories.id, p.categoryId)).limit(1),
    db.select({ slug: t.localities.slug }).from(t.localities).where(eq(t.localities.id, p.localityId)).limit(1),
    db.select().from(t.propertyImages).where(eq(t.propertyImages.propertyId, p.id)).orderBy(asc(t.propertyImages.sortOrder)),
    db
      .select({ slug: t.amenities.slug })
      .from(t.propertyAmenities)
      .innerJoin(t.amenities, eq(t.propertyAmenities.amenityId, t.amenities.id))
      .where(eq(t.propertyAmenities.propertyId, p.id)),
    db.select().from(t.propertyDocuments).where(eq(t.propertyDocuments.propertyId, p.id)),
  ]);
  const media = images.map((i) => ({ key: i.storageKey ?? i.url, url: i.url, kind: i.kind, caption: i.caption }));
  return {
    purpose: p.purpose,
    saleType: p.saleType ?? "",
    categorySlug: cat[0]?.slug ?? "",
    title: p.title,
    description: p.description,
    bhk: p.bhk,
    bathrooms: p.bathrooms,
    balconies: p.balconies,
    builtUpArea: p.builtUpArea,
    carpetArea: p.carpetArea,
    plotArea: p.plotArea,
    plotAreaUnit: p.plotAreaUnit ?? "sqyd",
    floorNumber: p.floorNumber,
    totalFloors: p.totalFloors,
    furnishing: p.furnishing ?? "",
    facing: p.facing ?? "",
    parking: p.parking ?? "",
    parkingCount: p.parkingCount,
    possessionStatus: p.possessionStatus ?? "",
    possessionDate: p.possessionDate ?? "",
    ageYears: p.ageYears,
    gatedCommunity: p.gatedCommunity,
    amenities: ams.map((a) => a.slug),
    price: p.price || null,
    priceNegotiable: p.priceNegotiable,
    securityDeposit: p.securityDeposit,
    maintenanceCharges: p.maintenanceCharges,
    availableFrom: p.availableFrom ?? "",
    leaseDurationMonths: p.leaseDurationMonths,
    advanceAmount: p.advanceAmount,
    propertyUsage: p.propertyUsage ?? "",
    localitySlug: loc[0]?.slug ?? "",
    addressLine: p.addressLine ?? "",
    pinCode: p.pinCode ?? "",
    lat: p.lat,
    lng: p.lng,
    showExactAddress: p.showExactAddress,
    photos: media.filter((m) => m.kind !== "floor_plan"),
    floorPlans: media.filter((m) => m.kind === "floor_plan"),
    videoUrl: p.videoUrl,
    virtualTourUrl: p.virtualTourUrl ?? "",
    documents: docs.map((x) => ({ key: x.storageKey, fileName: x.fileName, docType: x.docType })),
    contactName: p.contactName,
    contactPhone: p.contactPhone.replace(/^\+91/, ""),
    contactEmail: p.contactEmail ?? "",
    listedBy: p.listedBy,
    showPhone: p.showPhone,
  };
}
