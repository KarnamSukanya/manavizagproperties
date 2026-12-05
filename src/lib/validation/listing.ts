import { z } from "zod";

// Shared by the listing wizard (client) and the properties API (server).

const optInt = (min = 0, max = 1_000_000) => z.number().int().min(min).max(max).nullable().optional();
const optMoney = z.number().int().min(0).max(100_000_000_000).nullable().optional();

export const mediaItemSchema = z.object({
  key: z.string().min(3).max(300),
  url: z.string().min(3).max(1000),
  kind: z.enum(["exterior", "interior", "floor_plan", "general"]).default("general"),
  caption: z.string().max(160).nullable().optional(),
});

export const documentItemSchema = z.object({
  key: z.string().min(3).max(300),
  fileName: z.string().min(1).max(255),
  docType: z.string().max(80).nullable().optional(),
});

export const listingInputSchema = z.object({
  purpose: z.enum(["sale", "rent", "lease"]),
  saleType: z.enum(["new", "resale"]).nullable().optional(),
  categorySlug: z.string().min(1).max(80),
  listedBy: z.enum(["owner", "agent", "builder"]).default("owner"),

  title: z.string().trim().max(150).default(""),
  description: z.string().trim().max(5000).default(""),
  bhk: optInt(0, 20),
  bedrooms: optInt(0, 50),
  bathrooms: optInt(0, 50),
  balconies: optInt(0, 20),
  builtUpArea: optInt(1, 5_000_000),
  carpetArea: optInt(1, 5_000_000),
  plotArea: z.number().positive().max(1_000_000).nullable().optional(),
  plotAreaUnit: z.enum(["sqft", "sqyd", "sqm", "acre"]).nullable().optional(),
  floorNumber: optInt(-3, 200),
  totalFloors: optInt(1, 200),
  furnishing: z.enum(["furnished", "semi_furnished", "unfurnished"]).nullable().optional(),
  facing: z.enum(["north", "south", "east", "west", "north_east", "north_west", "south_east", "south_west"]).nullable().optional(),
  parking: z.enum(["none", "two_wheeler", "four_wheeler", "both"]).nullable().optional(),
  parkingCount: optInt(0, 500),
  ageYears: optInt(0, 200),
  possessionStatus: z.enum(["ready", "under_construction"]).nullable().optional(),
  possessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  gatedCommunity: z.boolean().default(false),
  amenities: z.array(z.string().max(80)).max(60).default([]),

  price: z.number().int().min(0).max(100_000_000_000).default(0),
  priceNegotiable: z.boolean().default(false),
  securityDeposit: optMoney,
  maintenanceCharges: optInt(0, 10_000_000),
  availableFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  leaseDurationMonths: optInt(1, 1200),
  advanceAmount: optMoney,
  propertyUsage: z.enum(["residential", "commercial", "industrial", "agricultural", "any"]).nullable().optional(),

  localitySlug: z.string().min(1, "Choose a locality").max(80),
  addressLine: z.string().trim().max(255).nullable().optional(),
  pinCode: z
    .string()
    .regex(/^\d{6}$/, "PIN code must be 6 digits")
    .nullable()
    .optional()
    .or(z.literal("")),
  lat: z.number().min(17.2).max(18.5).nullable().optional(),
  lng: z.number().min(82.7).max(84.0).nullable().optional(),
  showExactAddress: z.boolean().default(false),

  images: z.array(mediaItemSchema).max(30).default([]),
  videoUrl: z.string().max(1000).nullable().optional(),
  virtualTourUrl: z.url().max(1000).nullable().optional().or(z.literal("")),
  documents: z.array(documentItemSchema).max(10).default([]),

  contactName: z.string().trim().max(120).default(""),
  contactPhone: z.string().max(20).default(""),
  contactEmail: z.email().max(255).nullable().optional().or(z.literal("")),
  showPhone: z.boolean().default(false),
  contactVerificationToken: z.string().max(1000).nullable().optional(),
});

export type ListingInput = z.infer<typeof listingInputSchema>;

/** Plots and land are simply "for sale" — new/resale only applies to buildings. */
export function isLandCategory(c: { slug: string; group: string }): boolean {
  return c.group === "land" || c.slug.endsWith("plot");
}

/** Which wizard step a field belongs to (for routing server errors back to the right step). */
export const FIELD_STEP: Record<string, number> = {
  purpose: 0,
  saleType: 0,
  categorySlug: 1,
  title: 2,
  description: 2,
  bhk: 2,
  builtUpArea: 2,
  plotArea: 2,
  price: 3,
  securityDeposit: 3,
  leaseDurationMonths: 3,
  localitySlug: 4,
  lat: 4,
  lng: 4,
  pinCode: 4,
  images: 5,
  contactName: 6,
  contactPhone: 6,
  contactEmail: 6,
  contactVerificationToken: 6,
};

/** Requirements for submitting for approval (drafts may be incomplete). */
export function submitErrors(d: ListingInput, hasBedrooms: boolean, isLand = false): Record<string, string> {
  const e: Record<string, string> = {};
  if (d.purpose === "sale" && !d.saleType && !isLand) e.saleType = "Choose new or resale.";
  if (d.title.length < 10) e.title = "Title should be at least 10 characters.";
  if (d.description.length < 40) e.description = "Description should be at least 40 characters.";
  if (hasBedrooms && d.bhk == null) e.bhk = "Select the BHK configuration.";
  if (!d.builtUpArea && !d.plotArea) e.builtUpArea = "Enter the built-up area or plot area.";
  if (d.plotArea && !d.plotAreaUnit) e.plotArea = "Choose a unit for the plot area.";
  if (!d.price || d.price < 1) e.price = d.purpose === "sale" ? "Enter the expected price." : "Enter the monthly amount.";
  if (d.purpose === "lease" && !d.leaseDurationMonths) e.leaseDurationMonths = "Enter the lease duration.";
  if (d.lat == null || d.lng == null) e.lat = "Place the property on the map.";
  if (!d.images.some((i) => i.kind !== "floor_plan")) e.images = "Add at least one photo of the property.";
  if (d.contactName.length < 2) e.contactName = "Enter the contact name.";
  if (!d.contactPhone) e.contactPhone = "Enter a mobile number.";
  return e;
}
