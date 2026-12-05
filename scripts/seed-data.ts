/**
 * Reference data + SAMPLE listings used for local testing.
 * Sample listings are flagged `is_sample = true` and labelled "Sample listing" everywhere in the UI.
 * Locality coordinates are approximate neighbourhood centres — adjust them in Admin → Localities.
 */

export const LOCALITIES = [
  // name, slug, lat, lng, pin, zone, popular, description
  ["Madhurawada", "madhurawada", 17.819, 83.3545, "530048", "North", true, "A fast-growing residential hub on the NH-16 corridor, close to the IT SEZ hills near Rushikonda and well connected to the rest of the city."],
  ["MVP Colony", "mvp-colony", 17.741, 83.333, "530017", "Central", true, "One of Vizag's most established residential neighbourhoods, with schools, markets and the beach road within easy reach."],
  ["Yendada", "yendada", 17.777, 83.362, "530045", "North-East", true, "A growing coastal neighbourhood between the beach road and NH-16, popular for new apartment and villa projects."],
  ["Rushikonda", "rushikonda", 17.782, 83.385, "530045", "North-East", true, "A coastal area known for its beach and the nearby IT SEZ, with premium apartments and villas."],
  ["Gajuwaka", "gajuwaka", 17.688, 83.211, "530026", "South-West", true, "A large, well-served residential and commercial area near the steel plant and industrial belt."],
  ["Seethammadhara", "seethammadhara", 17.742, 83.311, "530013", "Central", true, "A central, established residential area with good access to hospitals, schools and shopping."],
  ["Akkayyapalem", "akkayyapalem", 17.733, 83.298, "530016", "Central", true, "A busy central neighbourhood with a mix of homes, shops and offices close to the city centre."],
  ["Dwaraka Nagar", "dwaraka-nagar", 17.729, 83.308, "530016", "Central", true, "Vizag's main commercial district, with offices, showrooms, banks and the RTC complex nearby."],
  ["Siripuram", "siripuram", 17.721, 83.317, "530003", "Central", true, "A premium central locality close to the beach road, with offices, hotels and upscale apartments."],
  ["Pendurthi", "pendurthi", 17.815, 83.211, "531173", "West", true, "A developing suburb on the western side of the city with relatively affordable homes and plots."],
  ["Kommadi", "kommadi", 17.831, 83.34, "530048", "North", true, "A residential area on NH-16 near Madhurawada, with many new apartment and villa projects."],
  ["Anandapuram", "anandapuram", 17.896, 83.377, "531163", "North", true, "A peri-urban area at the NH-16 junction, popular for residential plots and layouts."],
  ["Bheemili", "bheemili", 17.889, 83.452, "531162", "North-East", true, "The historic coastal town of Bheemunipatnam, connected to the city by the scenic beach road."],
  ["Gopalapatnam", "gopalapatnam", 17.752, 83.221, "530027", "West", true, "A residential and commercial area on the western side of the city near NH-16."],
  ["PM Palem", "pm-palem", 17.802, 83.348, "530041", "North", false, "A residential neighbourhood near the cricket stadium on the NH-16 corridor."],
  ["Lawsons Bay Colony", "lawsons-bay-colony", 17.733, 83.336, "530017", "Central", false, "A quiet residential colony near the beach road and MVP Colony."],
  ["Visalakshi Nagar", "visalakshi-nagar", 17.756, 83.344, "530043", "North-East", false, "A residential area between MVP Colony and Yendada, close to the beach road."],
  ["Waltair Uplands", "waltair-uplands", 17.727, 83.324, "530003", "Central", false, "An upscale central locality with established homes and offices."],
  ["Marripalem", "marripalem", 17.746, 83.26, null, "West", false, "A residential area near NAD Junction with good road and rail access."],
  ["Kurmannapalem", "kurmannapalem", 17.693, 83.172, "530046", "South-West", false, "A developing area near the steel plant on the city's south-western edge."],
] as const;

export const CATEGORIES = [
  // slug, name, plural, group, hasBedrooms, image
  ["apartment", "Apartment / Flat", "Apartments & Flats", "residential", true, "/images/categories/apartments.jpg"],
  ["independent-house", "Independent House", "Independent Houses", "residential", true, "/images/categories/independent-house.jpg"],
  ["villa", "Villa", "Villas", "residential", true, "/images/categories/villa.jpg"],
  ["residential-plot", "Residential Plot", "Residential Plots", "land", false, "/images/categories/plots.jpg"],
  ["commercial-plot", "Commercial Plot", "Commercial Plots", "commercial", false, "/images/categories/plots.jpg"],
  ["office-space", "Office Space", "Office Spaces", "commercial", false, "/images/categories/office.jpg"],
  ["commercial-building", "Commercial Building", "Commercial Buildings", "commercial", false, "/images/categories/commercial.jpg"],
  ["shop", "Shop / Retail Space", "Shops & Retail Spaces", "commercial", false, "/images/categories/shop.jpg"],
  ["warehouse", "Warehouse", "Warehouses", "commercial", false, "/images/categories/warehouse.jpg"],
  ["industrial", "Industrial Property", "Industrial Properties", "commercial", false, "/images/categories/warehouse.jpg"],
  ["agricultural-land", "Agricultural Land", "Agricultural Land", "land", false, "/images/categories/agricultural.jpg"],
  ["other", "Other Property", "Other Properties", "other", false, null],
] as const;

export const AMENITIES = [
  ["lift", "Lift"],
  ["power-backup", "Power backup"],
  ["security", "24×7 security"],
  ["cctv", "CCTV surveillance"],
  ["water-supply", "24×7 water supply"],
  ["gym", "Gym"],
  ["swimming-pool", "Swimming pool"],
  ["clubhouse", "Clubhouse"],
  ["play-area", "Children's play area"],
  ["garden", "Landscaped garden"],
  ["jogging-track", "Jogging track"],
  ["visitor-parking", "Visitor parking"],
  ["intercom", "Intercom"],
  ["gas-pipeline", "Piped gas"],
  ["fire-safety", "Fire safety"],
  ["rainwater-harvesting", "Rainwater harvesting"],
  ["community-hall", "Community hall"],
  ["sea-view", "Sea view"],
  ["vastu", "Vastu compliant"],
  ["air-conditioning", "Air conditioning"],
  ["modular-kitchen", "Modular kitchen"],
  ["internet", "Internet / Wi-Fi ready"],
  ["compound-wall", "Compound wall"],
  ["road-access", "Paved road access"],
  ["electricity", "Electricity connection"],
  ["loading-bay", "Loading / unloading bay"],
] as const;

type Owner = "owner" | "agent" | "builder";

export interface SampleListing {
  title: string;
  purpose: "sale" | "rent" | "lease";
  saleType?: "new" | "resale";
  category: string;
  locality: string;
  price: number;
  owner: Owner;
  bhk?: number;
  baths?: number;
  balconies?: number;
  builtUp?: number;
  carpet?: number;
  plot?: [number, "sqft" | "sqyd" | "sqm" | "acre"];
  floor?: number;
  totalFloors?: number;
  furnishing?: "furnished" | "semi_furnished" | "unfurnished";
  possession?: "ready" | "under_construction";
  possessionDate?: string;
  age?: number;
  facing?: "north" | "south" | "east" | "west" | "north_east" | "north_west" | "south_east" | "south_west";
  parking?: "none" | "two_wheeler" | "four_wheeler" | "both";
  parkingCount?: number;
  gated?: boolean;
  amenities: string[];
  images: string[];
  featured?: boolean;
  status?: "approved" | "pending" | "sold" | "draft";
  negotiable?: boolean;
  deposit?: number;
  maintenance?: number;
  availableFrom?: string;
  leaseMonths?: number;
  advance?: number;
  usage?: "residential" | "commercial" | "industrial" | "agricultural" | "any";
  highlight: string;
}

const APT = ["lift", "power-backup", "security", "cctv", "water-supply", "intercom"];
const PREMIUM = [...APT, "gym", "swimming-pool", "clubhouse", "play-area", "garden", "jogging-track", "visitor-parking", "fire-safety"];
const PLOT = ["compound-wall", "road-access", "electricity"];

export const SAMPLE_LISTINGS: SampleListing[] = [
  { title: "3 BHK Apartment in a Gated Community", purpose: "sale", saleType: "new", category: "apartment", locality: "madhurawada", price: 9_200_000, owner: "builder", bhk: 3, baths: 3, balconies: 2, builtUp: 1650, carpet: 1280, floor: 6, totalFloors: 12, furnishing: "semi_furnished", possession: "under_construction", possessionDate: "2027-12-31", facing: "east", parking: "four_wheeler", parkingCount: 1, gated: true, amenities: [...PREMIUM, "gas-pipeline", "vastu"], images: ["apt-1", "living-1", "kitchen-1", "bedroom-1"], featured: true, highlight: "East-facing 3 BHK on the 6th floor of a 12-floor tower with a clubhouse, pool and landscaped open spaces." },
  { title: "2 BHK Flat Near the IT SEZ", purpose: "sale", saleType: "new", category: "apartment", locality: "madhurawada", price: 6_200_000, owner: "builder", bhk: 2, baths: 2, balconies: 1, builtUp: 1180, carpet: 905, floor: 3, totalFloors: 8, furnishing: "unfurnished", possession: "ready", age: 0, facing: "north", parking: "four_wheeler", parkingCount: 1, gated: true, amenities: [...APT, "gym", "play-area"], images: ["apt-2", "living-2", "kitchen-2"], highlight: "Ready-to-move 2 BHK with two bathrooms and covered car parking, suited to professionals working in the IT corridor." },
  { title: "3 BHK Premium Apartment with Sea View", purpose: "sale", saleType: "new", category: "apartment", locality: "yendada", price: 13_500_000, owner: "builder", bhk: 3, baths: 3, balconies: 3, builtUp: 1920, carpet: 1490, floor: 9, totalFloors: 14, furnishing: "semi_furnished", possession: "under_construction", possessionDate: "2027-06-30", facing: "east", parking: "four_wheeler", parkingCount: 2, gated: true, amenities: [...PREMIUM, "sea-view", "gas-pipeline"], images: ["apt-4", "living-5", "kitchen-3", "bedroom-2"], featured: true, highlight: "Large 3 BHK with three balconies and a sea-facing living room on the 9th floor." },
  { title: "2 BHK Apartment in Kommadi", purpose: "sale", saleType: "new", category: "apartment", locality: "kommadi", price: 5_400_000, owner: "builder", bhk: 2, baths: 2, balconies: 1, builtUp: 1100, carpet: 850, floor: 2, totalFloors: 5, furnishing: "unfurnished", possession: "ready", age: 1, facing: "north_east", parking: "two_wheeler", parkingCount: 1, amenities: [...APT], images: ["apt-3", "living-3"], highlight: "Compact, well-ventilated 2 BHK in a 5-floor building close to NH-16." },
  { title: "4 BHK Sky Residence", purpose: "sale", saleType: "new", category: "apartment", locality: "rushikonda", price: 24_000_000, owner: "builder", bhk: 4, baths: 4, balconies: 3, builtUp: 2850, carpet: 2200, floor: 15, totalFloors: 18, furnishing: "semi_furnished", possession: "under_construction", possessionDate: "2028-03-31", facing: "east", parking: "four_wheeler", parkingCount: 2, gated: true, amenities: [...PREMIUM, "sea-view", "air-conditioning", "modular-kitchen"], images: ["apt-2", "living-7", "kitchen-3", "bedroom-1"], featured: true, highlight: "High-floor 4 BHK with wide sea views, two car parks and a private utility area." },
  { title: "3 BHK Apartment Near Gajuwaka Junction", purpose: "sale", saleType: "new", category: "apartment", locality: "gajuwaka", price: 6_800_000, owner: "builder", bhk: 3, baths: 2, balconies: 2, builtUp: 1450, carpet: 1120, floor: 4, totalFloors: 7, furnishing: "unfurnished", possession: "ready", age: 0, facing: "west", parking: "four_wheeler", parkingCount: 1, amenities: [...APT, "play-area"], images: ["apt-3", "living-4", "kitchen-1"], highlight: "Newly completed 3 BHK in a 7-floor building a short drive from Gajuwaka junction." },
  { title: "3 BHK Resale Flat in MVP Colony", purpose: "sale", saleType: "resale", category: "apartment", locality: "mvp-colony", price: 11_200_000, owner: "owner", bhk: 3, baths: 3, balconies: 2, builtUp: 1600, carpet: 1250, floor: 3, totalFloors: 5, furnishing: "semi_furnished", possession: "ready", age: 8, facing: "east", parking: "four_wheeler", parkingCount: 1, negotiable: true, amenities: [...APT], images: ["apt-2", "living-4", "kitchen-2", "bedroom-2"], featured: true, highlight: "Well-maintained east-facing 3 BHK with wardrobes and a modular kitchen in an established colony." },
  { title: "2 BHK Resale Apartment in Seethammadhara", purpose: "sale", saleType: "resale", category: "apartment", locality: "seethammadhara", price: 7_200_000, owner: "owner", bhk: 2, baths: 2, balconies: 1, builtUp: 1150, carpet: 880, floor: 2, totalFloors: 5, furnishing: "semi_furnished", possession: "ready", age: 10, facing: "west", parking: "two_wheeler", parkingCount: 1, negotiable: true, amenities: ["lift", "power-backup", "water-supply"], images: ["apt-1", "living-3"], highlight: "Resale 2 BHK on the 2nd floor, close to schools and hospitals." },
  { title: "3 BHK Flat in Akkayyapalem", purpose: "sale", saleType: "resale", category: "apartment", locality: "akkayyapalem", price: 8_500_000, owner: "owner", bhk: 3, baths: 2, balconies: 2, builtUp: 1500, carpet: 1160, floor: 5, totalFloors: 6, furnishing: "semi_furnished", possession: "ready", age: 6, facing: "north", parking: "four_wheeler", parkingCount: 1, amenities: [...APT, "vastu"], images: ["apt-3", "living-6", "kitchen-1"], highlight: "Spacious 3 BHK with a large living area, minutes from the city centre." },
  { title: "2 BHK Flat in Dwaraka Nagar", purpose: "sale", saleType: "resale", category: "apartment", locality: "dwaraka-nagar", price: 7_800_000, owner: "agent", bhk: 2, baths: 2, balconies: 1, builtUp: 1200, carpet: 930, floor: 4, totalFloors: 6, furnishing: "unfurnished", possession: "ready", age: 12, facing: "south", parking: "two_wheeler", parkingCount: 1, amenities: ["lift", "power-backup", "security"], images: ["apt-2", "living-2"], highlight: "Centrally located 2 BHK within walking distance of shops, banks and offices." },
  { title: "3 BHK Apartment in Siripuram", purpose: "sale", saleType: "resale", category: "apartment", locality: "siripuram", price: 14_800_000, owner: "agent", bhk: 3, baths: 3, balconies: 2, builtUp: 1850, carpet: 1440, floor: 7, totalFloors: 9, furnishing: "furnished", possession: "ready", age: 5, facing: "east", parking: "four_wheeler", parkingCount: 2, gated: true, amenities: [...APT, "gym", "air-conditioning", "modular-kitchen"], images: ["apt-4", "living-7", "bedroom-1"], highlight: "Fully furnished 3 BHK in a premium central location near the beach road." },
  { title: "1 BHK Flat in Pendurthi", purpose: "sale", saleType: "resale", category: "apartment", locality: "pendurthi", price: 2_800_000, owner: "agent", bhk: 1, baths: 1, balconies: 1, builtUp: 620, carpet: 470, floor: 1, totalFloors: 4, furnishing: "unfurnished", possession: "ready", age: 7, facing: "north", parking: "two_wheeler", parkingCount: 1, amenities: ["water-supply", "power-backup"], images: ["apt-3", "living-3"], highlight: "Affordable 1 BHK, a practical first home or rental investment." },
  { title: "2 BHK Resale Flat in Gopalapatnam", purpose: "sale", saleType: "resale", category: "apartment", locality: "gopalapatnam", price: 4_500_000, owner: "agent", bhk: 2, baths: 2, balconies: 1, builtUp: 1020, carpet: 790, floor: 2, totalFloors: 4, furnishing: "semi_furnished", possession: "ready", age: 9, facing: "east", parking: "two_wheeler", parkingCount: 1, negotiable: true, amenities: ["water-supply", "power-backup", "security"], images: ["apt-1", "kitchen-2"], highlight: "East-facing 2 BHK with good road connectivity to NH-16." },
  { title: "Independent House (G+1) in Gajuwaka", purpose: "sale", saleType: "resale", category: "independent-house", locality: "gajuwaka", price: 10_500_000, owner: "owner", bhk: 4, baths: 4, balconies: 2, builtUp: 2200, plot: [200, "sqyd"], totalFloors: 2, furnishing: "semi_furnished", possession: "ready", age: 12, facing: "east", parking: "four_wheeler", parkingCount: 2, negotiable: true, amenities: ["water-supply", "compound-wall", "vastu"], images: ["house-4", "living-4", "kitchen-2"], highlight: "Ground + first floor house on a 200 sq. yd plot — live in one floor and rent the other." },
  { title: "East-Facing Duplex House in Madhurawada", purpose: "sale", saleType: "new", category: "independent-house", locality: "madhurawada", price: 14_500_000, owner: "builder", bhk: 4, baths: 4, balconies: 3, builtUp: 2400, plot: [167, "sqyd"], totalFloors: 2, furnishing: "semi_furnished", possession: "ready", age: 0, facing: "east", parking: "four_wheeler", parkingCount: 2, amenities: ["water-supply", "compound-wall", "vastu", "modular-kitchen"], images: ["house-6", "living-5", "kitchen-3", "bedroom-2"], featured: true, highlight: "Newly built duplex with a double-height living room and a terrace garden." },
  { title: "3 BHK Independent House in Pendurthi", purpose: "sale", saleType: "resale", category: "independent-house", locality: "pendurthi", price: 7_200_000, owner: "owner", bhk: 3, baths: 3, balconies: 1, builtUp: 1500, plot: [150, "sqyd"], totalFloors: 1, furnishing: "unfurnished", possession: "ready", age: 8, facing: "north", parking: "four_wheeler", parkingCount: 1, amenities: ["water-supply", "compound-wall"], images: ["house-1", "living-2"], highlight: "Single-floor 3 BHK house with an open courtyard and room to extend." },
  { title: "3 BHK Row House in PM Palem", purpose: "sale", saleType: "new", category: "independent-house", locality: "pm-palem", price: 11_800_000, owner: "builder", bhk: 3, baths: 3, balconies: 2, builtUp: 1950, plot: [133, "sqyd"], totalFloors: 2, furnishing: "unfurnished", possession: "under_construction", possessionDate: "2027-09-30", facing: "west", parking: "four_wheeler", parkingCount: 1, gated: true, amenities: ["security", "cctv", "garden", "play-area", "clubhouse"], images: ["apt-5", "living-1", "kitchen-1"], highlight: "Row house in a gated community with a private car porch." },
  { title: "4 BHK Villa with Private Pool in Rushikonda", purpose: "sale", saleType: "new", category: "villa", locality: "rushikonda", price: 36_000_000, owner: "builder", bhk: 4, baths: 5, balconies: 3, builtUp: 4200, plot: [400, "sqyd"], totalFloors: 2, furnishing: "semi_furnished", possession: "under_construction", possessionDate: "2027-12-31", facing: "east", parking: "four_wheeler", parkingCount: 3, gated: true, amenities: [...PREMIUM, "sea-view", "modular-kitchen", "air-conditioning"], images: ["villa-1", "villa-2", "living-7", "bedroom-1"], featured: true, highlight: "Contemporary villa with a private pool, home theatre room and sea-facing terrace." },
  { title: "Gated Community Villa in Yendada", purpose: "sale", saleType: "resale", category: "villa", locality: "yendada", price: 27_500_000, owner: "agent", bhk: 4, baths: 4, balconies: 2, builtUp: 3500, plot: [300, "sqyd"], totalFloors: 2, furnishing: "furnished", possession: "ready", age: 4, facing: "north_east", parking: "four_wheeler", parkingCount: 2, gated: true, amenities: [...PREMIUM, "air-conditioning"], images: ["house-5", "living-5", "kitchen-3"], highlight: "Furnished 4 BHK villa with a pool deck and landscaped garden." },
  { title: "3 BHK Villa in Bheemili", purpose: "sale", saleType: "new", category: "villa", locality: "bheemili", price: 16_500_000, owner: "builder", bhk: 3, baths: 3, balconies: 2, builtUp: 2600, plot: [240, "sqyd"], totalFloors: 2, furnishing: "unfurnished", possession: "ready", age: 0, facing: "east", parking: "four_wheeler", parkingCount: 2, gated: true, amenities: ["security", "garden", "clubhouse", "swimming-pool"], images: ["villa-3", "living-6", "bedroom-2"], highlight: "Coastal villa a short drive from the beach road." },
  { title: "Luxury Villa in Kommadi", purpose: "sale", saleType: "new", category: "villa", locality: "kommadi", price: 21_000_000, owner: "builder", bhk: 4, baths: 4, balconies: 3, builtUp: 3100, plot: [267, "sqyd"], totalFloors: 2, furnishing: "semi_furnished", possession: "ready", age: 0, facing: "north", parking: "four_wheeler", parkingCount: 2, gated: true, amenities: [...PREMIUM], images: ["villa-4", "house-7", "living-1"], highlight: "Corner villa with a home office and a private garden." },
  { title: "Residential Plot in Anandapuram Layout", purpose: "sale", saleType: "new", category: "residential-plot", locality: "anandapuram", price: 5_400_000, owner: "builder", plot: [200, "sqyd"], facing: "east", gated: true, amenities: [...PLOT, "security"], images: ["land-1"], highlight: "200 sq. yd east-facing plot in a gated layout with internal roads." },
  { title: "East-Facing Plot near Bheemili Beach Road", purpose: "sale", saleType: "resale", category: "residential-plot", locality: "bheemili", price: 4_800_000, owner: "agent", plot: [160, "sqyd"], facing: "east", amenities: PLOT, images: ["land-1"], negotiable: true, highlight: "160 sq. yd plot a short distance from the beach road." },
  { title: "Corner Plot in Madhurawada", purpose: "sale", saleType: "resale", category: "residential-plot", locality: "madhurawada", price: 11_000_000, owner: "owner", plot: [267, "sqyd"], facing: "north_east", amenities: PLOT, images: ["land-1"], highlight: "North-east corner plot with roads on two sides." },
  { title: "Residential Plot in Pendurthi", purpose: "sale", saleType: "resale", category: "residential-plot", locality: "pendurthi", price: 3_600_000, owner: "agent", plot: [180, "sqyd"], facing: "west", amenities: ["road-access", "electricity"], images: ["land-1"], highlight: "Affordable 180 sq. yd plot in a developing residential area." },
  { title: "Commercial Plot on Main Road, Gajuwaka", purpose: "sale", saleType: "resale", category: "commercial-plot", locality: "gajuwaka", price: 22_000_000, owner: "agent", plot: [500, "sqyd"], facing: "south", amenities: PLOT, images: ["land-1"], highlight: "500 sq. yd plot with main-road frontage, suited to retail or a showroom." },
  { title: "Agricultural Land near Anandapuram", purpose: "sale", saleType: "resale", category: "agricultural-land", locality: "anandapuram", price: 18_000_000, owner: "agent", plot: [3, "acre"], amenities: ["road-access", "electricity"], images: ["land-2"], highlight: "3 acres of farmland with road access and an electricity connection." },
  { title: "2 BHK Flat for Rent in MVP Colony", purpose: "rent", category: "apartment", locality: "mvp-colony", price: 22_000, owner: "owner", bhk: 2, baths: 2, balconies: 1, builtUp: 1150, carpet: 880, floor: 3, totalFloors: 5, furnishing: "semi_furnished", possession: "ready", age: 7, facing: "east", parking: "four_wheeler", parkingCount: 1, deposit: 100_000, maintenance: 2_000, availableFrom: "2026-12-15", amenities: [...APT], images: ["apt-2", "living-2", "kitchen-1"], featured: true, highlight: "Semi-furnished 2 BHK with wardrobes, available for families." },
  { title: "3 BHK Furnished Apartment for Rent in Siripuram", purpose: "rent", category: "apartment", locality: "siripuram", price: 38_000, owner: "agent", bhk: 3, baths: 3, balconies: 2, builtUp: 1700, carpet: 1320, floor: 6, totalFloors: 9, furnishing: "furnished", possession: "ready", age: 5, facing: "east", parking: "four_wheeler", parkingCount: 1, gated: true, deposit: 200_000, maintenance: 3_500, availableFrom: "2026-12-10", amenities: [...APT, "gym", "air-conditioning"], images: ["apt-4", "living-7", "bedroom-1", "kitchen-3"], highlight: "Fully furnished 3 BHK with ACs, appliances and a modular kitchen." },
  { title: "1 BHK for Rent in Madhurawada near IT Park", purpose: "rent", category: "apartment", locality: "madhurawada", price: 12_000, owner: "agent", bhk: 1, baths: 1, balconies: 1, builtUp: 650, carpet: 500, floor: 2, totalFloors: 5, furnishing: "semi_furnished", possession: "ready", age: 3, facing: "north", parking: "two_wheeler", parkingCount: 1, deposit: 50_000, maintenance: 1_000, availableFrom: "2026-12-05", amenities: ["lift", "power-backup", "water-supply"], images: ["apt-3", "living-3"], highlight: "Compact 1 BHK suited to working professionals." },
  { title: "Independent House for Rent in Seethammadhara", purpose: "rent", category: "independent-house", locality: "seethammadhara", price: 30_000, owner: "owner", bhk: 3, baths: 3, balconies: 1, builtUp: 1800, plot: [180, "sqyd"], totalFloors: 2, furnishing: "semi_furnished", possession: "ready", age: 15, facing: "north", parking: "four_wheeler", parkingCount: 1, deposit: 150_000, availableFrom: "2027-01-01", amenities: ["water-supply", "compound-wall"], images: ["house-2", "living-4"], highlight: "Ground floor of an independent house with a private entrance and car parking." },
  { title: "2 BHK Flat for Rent in Gajuwaka", purpose: "rent", category: "apartment", locality: "gajuwaka", price: 14_000, owner: "owner", bhk: 2, baths: 2, balconies: 1, builtUp: 1050, carpet: 800, floor: 1, totalFloors: 4, furnishing: "unfurnished", possession: "ready", age: 6, facing: "west", parking: "two_wheeler", parkingCount: 1, deposit: 60_000, maintenance: 1_000, availableFrom: "2026-12-20", amenities: ["water-supply", "power-backup"], images: ["apt-1", "living-6"], highlight: "Unfurnished 2 BHK close to schools and the bus stop." },
  { title: "Furnished Office Space for Rent in Dwaraka Nagar", purpose: "rent", category: "office-space", locality: "dwaraka-nagar", price: 65_000, owner: "agent", builtUp: 1100, carpet: 950, floor: 3, totalFloors: 5, furnishing: "furnished", possession: "ready", age: 6, facing: "east", parking: "four_wheeler", parkingCount: 2, deposit: 390_000, maintenance: 4_000, availableFrom: "2026-12-15", usage: "commercial", baths: 2, amenities: ["lift", "power-backup", "security", "cctv", "air-conditioning", "internet", "fire-safety"], images: ["office-1", "office-3"], highlight: "Plug-and-play office with 18 workstations, a cabin and a meeting room." },
  { title: "Retail Shop for Rent in Akkayyapalem", purpose: "rent", category: "shop", locality: "akkayyapalem", price: 35_000, owner: "agent", builtUp: 450, floor: 0, totalFloors: 3, furnishing: "unfurnished", possession: "ready", age: 10, facing: "south", parking: "two_wheeler", deposit: 200_000, availableFrom: "2026-12-01", usage: "commercial", amenities: ["power-backup", "cctv"], images: ["shop-1"], highlight: "Ground-floor shop with main-road frontage and good footfall." },
  { title: "3 BHK Villa for Rent in Yendada", purpose: "rent", category: "villa", locality: "yendada", price: 55_000, owner: "agent", bhk: 3, baths: 4, balconies: 2, builtUp: 2800, plot: [240, "sqyd"], totalFloors: 2, furnishing: "furnished", possession: "ready", age: 4, facing: "east", parking: "four_wheeler", parkingCount: 2, gated: true, deposit: 300_000, maintenance: 5_000, availableFrom: "2027-01-01", amenities: [...PREMIUM], images: ["villa-4", "living-5"], highlight: "Furnished villa in a gated community with clubhouse access." },
  { title: "Commercial Building for Lease in Dwaraka Nagar", purpose: "lease", category: "commercial-building", locality: "dwaraka-nagar", price: 280_000, owner: "agent", builtUp: 9000, totalFloors: 5, furnishing: "unfurnished", possession: "ready", age: 9, facing: "north", parking: "four_wheeler", parkingCount: 8, leaseMonths: 60, advance: 1_680_000, usage: "commercial", baths: 10, amenities: ["lift", "power-backup", "security", "cctv", "fire-safety"], images: ["building-1", "office-2"], highlight: "Entire G+4 building in the commercial district, suitable for offices, a bank or a training centre." },
  { title: "Warehouse for Lease near Gajuwaka", purpose: "lease", category: "warehouse", locality: "gajuwaka", price: 160_000, owner: "agent", builtUp: 12000, plot: [2000, "sqyd"], totalFloors: 1, possession: "ready", age: 7, parking: "four_wheeler", parkingCount: 4, leaseMonths: 36, advance: 960_000, usage: "industrial", amenities: ["security", "cctv", "loading-bay", "road-access", "fire-safety"], images: ["warehouse-1"], highlight: "12,000 sq. ft warehouse with a 30 ft clear height and truck access." },
  { title: "Office Floor for Lease in Siripuram", purpose: "lease", category: "office-space", locality: "siripuram", price: 110_000, owner: "agent", builtUp: 3200, carpet: 2800, floor: 4, totalFloors: 7, furnishing: "semi_furnished", possession: "ready", age: 5, facing: "east", parking: "four_wheeler", parkingCount: 4, leaseMonths: 36, advance: 660_000, usage: "commercial", baths: 4, amenities: ["lift", "power-backup", "security", "cctv", "air-conditioning", "fire-safety", "internet"], images: ["office-2", "office-3"], highlight: "Full office floor with a reception, server room and pantry." },
  { title: "Showroom Space for Lease in MVP Colony", purpose: "lease", category: "shop", locality: "mvp-colony", price: 85_000, owner: "agent", builtUp: 1800, floor: 0, totalFloors: 3, furnishing: "unfurnished", possession: "ready", age: 8, facing: "west", parking: "four_wheeler", parkingCount: 3, leaseMonths: 60, advance: 510_000, usage: "commercial", amenities: ["power-backup", "cctv", "fire-safety"], images: ["shop-1", "building-1"], highlight: "Ground-floor showroom with a double-height glass frontage." },
  { title: "Independent House for Lease in Gopalapatnam", purpose: "lease", category: "independent-house", locality: "gopalapatnam", price: 18_000, owner: "owner", bhk: 2, baths: 2, builtUp: 1100, plot: [120, "sqyd"], totalFloors: 1, furnishing: "unfurnished", possession: "ready", age: 11, facing: "east", parking: "two_wheeler", leaseMonths: 24, advance: 108_000, usage: "residential", amenities: ["water-supply", "compound-wall"], images: ["house-3"], highlight: "2 BHK independent house offered on a 2-year lease." },
  { title: "Industrial Shed for Lease in Pendurthi", purpose: "lease", category: "industrial", locality: "pendurthi", price: 95_000, owner: "agent", builtUp: 8000, plot: [1500, "sqyd"], totalFloors: 1, possession: "ready", age: 6, parking: "four_wheeler", parkingCount: 3, leaseMonths: 60, advance: 570_000, usage: "industrial", amenities: ["security", "loading-bay", "road-access", "electricity"], images: ["warehouse-1"], highlight: "Industrial shed with a three-phase power connection and a loading bay." },
  // Not public — used to demonstrate the approval workflow and owner dashboard
  { title: "2 BHK Apartment in Visalakshi Nagar", purpose: "sale", saleType: "new", category: "apartment", locality: "visalakshi-nagar", price: 7_500_000, owner: "owner", bhk: 2, baths: 2, balconies: 2, builtUp: 1250, carpet: 960, floor: 5, totalFloors: 8, furnishing: "unfurnished", possession: "under_construction", possessionDate: "2027-08-31", facing: "east", parking: "four_wheeler", parkingCount: 1, gated: true, amenities: [...APT, "gym"], images: ["apt-1", "living-1"], status: "pending", highlight: "New 2 BHK near the beach road, awaiting review." },
  { title: "Office Space for Rent in Waltair Uplands", purpose: "rent", category: "office-space", locality: "waltair-uplands", price: 48_000, owner: "agent", builtUp: 900, floor: 2, totalFloors: 4, furnishing: "semi_furnished", possession: "ready", age: 4, parking: "four_wheeler", parkingCount: 1, deposit: 288_000, maintenance: 3_000, usage: "commercial", baths: 1, amenities: ["lift", "power-backup", "air-conditioning"], images: ["office-1"], status: "pending", highlight: "Semi-furnished office space, awaiting review." },
  { title: "3 BHK Flat in Lawsons Bay Colony", purpose: "sale", saleType: "resale", category: "apartment", locality: "lawsons-bay-colony", price: 12_500_000, owner: "owner", bhk: 3, baths: 3, balconies: 2, builtUp: 1700, carpet: 1320, floor: 4, totalFloors: 6, furnishing: "semi_furnished", possession: "ready", age: 9, facing: "east", parking: "four_wheeler", parkingCount: 1, amenities: [...APT], images: ["apt-4"], status: "sold", highlight: "Marked as sold by the owner — not shown in search." },
  { title: "Plot in Kurmannapalem", purpose: "sale", saleType: "resale", category: "residential-plot", locality: "kurmannapalem", price: 3_000_000, owner: "owner", plot: [150, "sqyd"], facing: "north", amenities: ["road-access"], images: ["land-1"], status: "draft", highlight: "Draft listing that has not been submitted yet." },
];

export const SAMPLE_USERS = {
  owner: { name: "Sample Owner", email: "owner@sample.manavizag.local", password: "Owner@12345", roles: ["owner", "buyer"] as const },
  agent: { name: "Sample Agent", email: "agent@sample.manavizag.local", password: "Agent@12345", roles: ["agent"] as const },
  builder: { name: "Sample Builder", email: "builder@sample.manavizag.local", password: "Builder@12345", roles: ["owner"] as const },
  buyer: { name: "Sample Buyer", email: "buyer@sample.manavizag.local", password: "Buyer@12345", roles: ["buyer", "tenant"] as const },
};
