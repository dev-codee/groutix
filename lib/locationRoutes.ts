import { CONSOLIDATED_SUBURBS } from "./consolidatedSuburbs";

// Groutix central location routing.
// Shared source for suburb allowlists, canonical location links
// and XML sitemap location routes.

// =====================================================
// MELBOURNE
// =====================================================

export const MELBOURNE_SUBURB_SLUGS = [
  "carnegie", "carlton", "carlton-north", "collingwood",
  "docklands", "east-melbourne", "fitzroy",
  "fitzroy-north", "footscray", "melbourne-cbd",
  "north-melbourne", "parkville", "richmond",
  "south-melbourne", "south-yarra", "southbank",
  "west-melbourne", "abbotsford", "camberwell",
  "canterbury", "caulfield", "armadale",
  "cremorne", "glen-iris", "hawthorn", "hawthorn-east",
  "kew", "kew-east", "malvern", "malvern-east",
  "toorak", "windsor", "brunswick", "brunswick-east",
  "brunswick-west", "coburg", "coburg-north",
  "northcote", "princes-hill", "thornbury",
  "clifton-hill", "albert-park", "balaclava",
  "elwood", "middle-park", "port-melbourne",
  "prahran", "st-kilda", "st-kilda-east",
  "st-kilda-west", "broadmeadows", "bundoora",
  "campbellfield", "coolaroo", "craigieburn",
  "dallas", "epping", "fawkner", "glenroy",
  "greenvale", "lalor", "macleod", "meadow-heights",
  "mill-park", "reservoir", "south-morang",
  "thomastown", "wollert", "balwyn", "balwyn-north",
  "box-hill", "box-hill-north", "bulleen",
  "doncaster", "doncaster-east", "donvale",
  "eltham", "eltham-north", "forest-hill",
  "greensborough", "heidelberg", "lower-plenty",
  "montmorency", "nunawading", "research",
  "rosanna", "templestowe", "templestowe-lower",
  "warrandyte", "airport-west", "ascot-vale",
  "avondale-heights", "essendon", "essendon-north",
  "essendon-west", "flemington", "gladstone-park",
  "keilor", "keilor-downs", "keilor-east",
  "maribyrnong", "moonee-ponds", "niddrie",
  "oak-park", "strathmore", "tullamarine",
  "bentleigh", "bentleigh-east", "brighton",
  "brighton-east", "cheltenham", "hampton",
  "highett", "mckinnon", "mentone", "moorabbin",
  "ormond", "sandringham", "carrum-downs",
  "chelsea", "clayton", "dandenong",
  "glen-waverley", "keysborough", "mount-waverley",
  "mulgrave", "noble-park", "oakleigh",
  "patterson-lakes", "springvale", "wheelers-hill",
  "altona", "altona-meadows", "altona-north",
  "brooklyn", "hobsons-bay", "hoppers-crossing",
  "laverton", "point-cook", "truganina",
  "werribee", "williams-landing", "williamstown",
  "williamstown-north", "bayswater", "boronia",
  "croydon", "croydon-hills", "croydon-north",
  "croydon-south", "ferntree-gully", "kilsyth",
  "knox", "ringwood", "ringwood-east",
  "ringwood-north", "vermont", "vermont-south",
  "wantirna", "wantirna-south", "caroline-springs",
  "deer-park", "derrimut", "melton", "melton-south",
  "plumpton", "st-albans", "sunbury", "sydenham",
  "tarneit", "wyndham-vale",
] as const;

// =====================================================
// GEELONG
// =====================================================

export const GEELONG_SUBURB_SLUGS = [
  "geelong-west", "south-geelong", "newtown",
  "drumcondra", "manifold-heights", "herne-hill",
  "belmont", "east-geelong", "grovedale",
  "highton", "marshall", "wandana-heights",
  "waurn-ponds", "fyansford", "bell-park",
  "bell-post-hill", "corio", "norlane",
  "north-geelong", "north-shore", "anakie",
  "lara", "lovely-banks", "wallington",
  "breakwater", "hamlyn-heights", "newcomb",
  "st-albans-park", "thomson", "whittington",
  "aireys-inlet", "anglesea", "fairhaven",
  "jan-juc", "lorne", "torquay", "barwon-heads",
  "clifton-springs", "drysdale", "indented-head",
  "leopold", "ocean-grove", "point-lonsdale",
  "portarlington", "queenscliff", "st-leonards",
] as const;

// =====================================================
// BALLARAT
// =====================================================

export const BALLARAT_SUBURB_SLUGS = [
  "alfredton", "ballarat-central", "ballarat-east",
  "ballarat-north", "black-hill", "buninyong",
  "delacombe", "eureka", "mount-clear",
  "mount-helen", "redan", "sebastopol",
  "wendouree", "creswick", "daylesford",
  "newlyn", "clarendon", "elaine",
] as const;

// =====================================================
// FRANKSTON
// =====================================================

export const FRANKSTON_SUBURB_SLUGS = [
  "frankston-central", "frankston-north",
  "frankston-south", "karingal", "langwarrin",
  "seaford", "beaconsfield", "clyde",
  "harkaway", "officer",
] as const;

// =====================================================
// CASEY
// =====================================================

export const CASEY_SUBURB_SLUGS = [
  "berwick", "cranbourne", "hallam",
  "hampton-park", "narre-warren", "pakenham",
] as const;

// =====================================================
// YARRA GLEN
// =====================================================

export const YARRA_GLEN_SUBURB_SLUGS = [
  "christmas-hills", "dixons-creek",
  "steels-creek", "tarrawarra",
  "yarra-glen-central",
] as const;

// =====================================================
// KILMORE
// =====================================================

export const KILMORE_SUBURB_SLUGS = [
  "bylands", "hidden-valley", "kilmore-central",
  "kilmore-east", "wandong", "willowmavin",
  "eden-park", "wallan", "whittlesea",
  "yan-yean", "hesket", "lancefield",
  "romsey", "tylden", "woodend",
] as const;

// =====================================================
// LILYDALE
// =====================================================

export const LILYDALE_SUBURB_SLUGS = [
  "chirnside-park", "coldstream", "lilydale-central",
  "mooroolbark", "mount-evelyn", "emerald",
  "macclesfield", "monbulk", "silvan",
  "doreen", "hurstbridge", "kangaroo-ground",
  "nutfield", "watsons-creek",
] as const;

// =====================================================
// CENTRAL REGION CONFIGURATION
// =====================================================

export const LOCATION_REGIONS = [
  {
    name: "Melbourne",
    slug: "melbourne",
    suburbs: MELBOURNE_SUBURB_SLUGS,
  },
  {
    name: "Geelong",
    slug: "geelong",
    suburbs: GEELONG_SUBURB_SLUGS,
  },
  {
    name: "Ballarat",
    slug: "ballarat",
    suburbs: BALLARAT_SUBURB_SLUGS,
  },
  {
    name: "Frankston",
    slug: "frankston",
    suburbs: FRANKSTON_SUBURB_SLUGS,
  },
  {
    name: "Casey",
    slug: "casey",
    suburbs: CASEY_SUBURB_SLUGS,
  },
  {
    name: "Kilmore",
    slug: "kilmore",
    suburbs: KILMORE_SUBURB_SLUGS,
  },
  {
    name: "Lilydale",
    slug: "lilydale",
    suburbs: LILYDALE_SUBURB_SLUGS,
  },
  {
    name: "Yarra Glen",
    slug: "yarra-glen",
    suburbs: YARRA_GLEN_SUBURB_SLUGS,
  },
] as const;

// =====================================================
// CANONICAL LOCATION REDIRECT MAPPINGS
// Keep aligned with next.config.ts.
// =====================================================

export const LOCATION_REDIRECTS: Readonly<
  Record<string, string>
> = {
  ...CONSOLIDATED_SUBURBS,

  "/locations/melbourne/st-kilda-east":
    "/locations/melbourne/st-kilda",

  "/locations/melbourne/st-kilda-west":
    "/locations/melbourne/st-kilda",

  "/locations/melbourne/brighton-east":
    "/locations/melbourne/brighton",

  "/locations/melbourne/hampton-east":
    "/locations/melbourne/hampton",

  "/locations/melbourne/sandringham":
    "/locations/melbourne/brighton",

  "/locations/melbourne/black-rock":
    "/locations/melbourne/brighton",

  "/locations/melbourne/beaumaris":
    "/locations/melbourne/brighton",

  "/locations/melbourne/highett":
    "/locations/melbourne/brighton",

  "/locations/melbourne/malvern-east":
    "/locations/melbourne/malvern",

  "/locations/melbourne/glen-iris":
    "/locations/melbourne/malvern",

  "/locations/melbourne/prahran":
    "/locations/melbourne/south-yarra",

  "/locations/melbourne/berwick":
    "/locations/casey/berwick",

  "/locations/frankston/berwick":
    "/locations/casey/berwick",

  "/locations/melbourne/cranbourne":
    "/locations/casey/cranbourne",

  "/locations/frankston/cranbourne":
    "/locations/casey/cranbourne",

  "/locations/melbourne/narre-warren":
    "/locations/casey/narre-warren",

  "/locations/melbourne/hallam":
    "/locations/casey/hallam",

  "/locations/melbourne/hampton-park":
    "/locations/casey/hampton-park",

  "/locations/melbourne/pakenham":
    "/locations/casey/pakenham",

  "/locations/melbourne/seaford":
    "/locations/frankston/seaford",

  "/locations/melbourne/lilydale":
    "/locations/lilydale",

  "/locations/melbourne/mooroolbark":
    "/locations/lilydale/mooroolbark",

  "/locations/melbourne/mount-evelyn":
    "/locations/lilydale/mount-evelyn",

  "/locations/melbourne/frankston":
    "/locations/frankston",

  "/locations/geelong/geelong":
    "/locations/geelong",
};

// =====================================================
// LOCATION SITEMAP ROUTES
// Only canonical location URLs are included.
// =====================================================

export const LOCATION_ROUTES: string[] = [
  ...new Set(
    LOCATION_REGIONS.flatMap((region) => [
      `/locations/${region.slug}`,
      ...region.suburbs.map(
        (suburb) => `/locations/${region.slug}/${suburb}`
      ),
    ])
  ),
].filter(
  (route) =>
    !Object.prototype.hasOwnProperty.call(
      LOCATION_REDIRECTS,
      route
    )
);

const VALID_LOCATION_ROUTES = new Set(LOCATION_ROUTES);

// =====================================================
// LOCATION SLUG NORMALISATION
// =====================================================

export function toLocationSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// =====================================================
// CANONICAL LOCATION URL RESOLVER
// Returns a valid canonical route or null.
// =====================================================

export function getCanonicalLocationHref(
  region: string,
  suburb?: string
): string | null {
  const regionSlug = toLocationSlug(region);

  const suburbSlug = suburb
    ? toLocationSlug(suburb)
    : "";

  const requestedPath = suburbSlug
    ? `/locations/${regionSlug}/${suburbSlug}`
    : `/locations/${regionSlug}`;

  const canonicalPath =
    LOCATION_REDIRECTS[requestedPath] ?? requestedPath;

  return VALID_LOCATION_ROUTES.has(canonicalPath)
    ? canonicalPath
    : null;
}

// =====================================================
// CANONICAL LOCATION VALIDATION
// =====================================================

export function isCanonicalLocationRoute(
  path: string
): boolean {
  const normalisedPath = path.replace(/\/+$/, "");

  return VALID_LOCATION_ROUTES.has(normalisedPath);
}

// =====================================================
// LOCATION DISPLAY NAME
// =====================================================

export function formatLocationName(slug: string): string {
  return slug
    .split("-")
    .map((word) =>
      word === "cbd"
        ? "CBD"
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
}
