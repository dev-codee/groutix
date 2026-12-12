// Groutix location routes for XML sitemap.
// Keep suburb allowlists aligned with the actual location page templates.
// Exclude permanently redirected URLs from the sitemap output.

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
// REDIRECTED LOCATION URLS
// Keep this list aligned with next.config.ts.
// These URLs must not appear in the XML sitemap.
// Existing redirects and suburb allowlists remain intact.
// =====================================================

const REDIRECTED_LOCATION_ROUTES = new Set<string>([
  "/locations/melbourne/st-kilda-east",
  "/locations/melbourne/st-kilda-west",
  "/locations/melbourne/brighton-east",
  "/locations/melbourne/sandringham",
  "/locations/melbourne/highett",
  "/locations/melbourne/malvern-east",
  "/locations/melbourne/glen-iris",
  "/locations/melbourne/prahran",
]);

// =====================================================
// LOCATION SITEMAP ROUTES
// The main /locations index is included in STATIC_ROUTES.
// =====================================================

export const LOCATION_ROUTES: string[] = [
  "/locations/melbourne",

  ...MELBOURNE_SUBURB_SLUGS.map(
    (s) => `/locations/melbourne/${s}`
  ),

  "/locations/geelong",

  ...GEELONG_SUBURB_SLUGS.map(
    (s) => `/locations/geelong/${s}`
  ),

  "/locations/ballarat",

  ...BALLARAT_SUBURB_SLUGS.map(
    (s) => `/locations/ballarat/${s}`
  ),

  "/locations/frankston",

  ...FRANKSTON_SUBURB_SLUGS.map(
    (s) => `/locations/frankston/${s}`
  ),

  "/locations/casey",

  ...CASEY_SUBURB_SLUGS.map(
    (s) => `/locations/casey/${s}`
  ),

  "/locations/kilmore",

  ...KILMORE_SUBURB_SLUGS.map(
    (s) => `/locations/kilmore/${s}`
  ),

  "/locations/lilydale",

  "/locations/yarra-glen",

  ...YARRA_GLEN_SUBURB_SLUGS.map(
    (s) => `/locations/yarra-glen/${s}`
  ),

  ...LILYDALE_SUBURB_SLUGS.map(
    (s) => `/locations/lilydale/${s}`
  ),

].filter(
  (route) => !REDIRECTED_LOCATION_ROUTES.has(route)
);
