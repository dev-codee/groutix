// Melbourne suburb pages that used one shared template and are now covered
// inside a full area page. Imported by next.config.ts (301/308 redirects) and by
// lib/locationRoutes.ts (menu, hub links, sitemap), so there is one list to edit.
// To bring a suburb page back, build its dedicated page and delete its line here.

export const CONSOLIDATED_SUBURBS: Readonly<Record<string, string>> = {
  // Covered on /locations/melbourne/melbourne-cbd
  "/locations/melbourne/carlton": "/locations/melbourne/melbourne-cbd",
  "/locations/melbourne/carlton-north": "/locations/melbourne/melbourne-cbd",
  "/locations/melbourne/docklands": "/locations/melbourne/melbourne-cbd",
  "/locations/melbourne/east-melbourne": "/locations/melbourne/melbourne-cbd",
  "/locations/melbourne/north-melbourne": "/locations/melbourne/melbourne-cbd",
  "/locations/melbourne/parkville": "/locations/melbourne/melbourne-cbd",
  "/locations/melbourne/princes-hill": "/locations/melbourne/melbourne-cbd",
  "/locations/melbourne/southbank": "/locations/melbourne/melbourne-cbd",
  "/locations/melbourne/west-melbourne": "/locations/melbourne/melbourne-cbd",

  // Covered on /locations/melbourne/fitzroy
  "/locations/melbourne/abbotsford": "/locations/melbourne/fitzroy",
  "/locations/melbourne/clifton-hill": "/locations/melbourne/fitzroy",
  "/locations/melbourne/collingwood": "/locations/melbourne/fitzroy",
  "/locations/melbourne/fitzroy-north": "/locations/melbourne/fitzroy",

  // Covered on /locations/melbourne/richmond
  "/locations/melbourne/cremorne": "/locations/melbourne/richmond",

  // Covered on /locations/melbourne/south-melbourne
  "/locations/melbourne/port-melbourne": "/locations/melbourne/south-melbourne",

  // Covered on /locations/melbourne/camberwell
  "/locations/melbourne/balwyn": "/locations/melbourne/camberwell",
  "/locations/melbourne/balwyn-north": "/locations/melbourne/camberwell",
  "/locations/melbourne/canterbury": "/locations/melbourne/camberwell",

  // Covered on /locations/melbourne/hawthorn
  "/locations/melbourne/hawthorn-east": "/locations/melbourne/hawthorn",
  "/locations/melbourne/kew": "/locations/melbourne/hawthorn",
  "/locations/melbourne/kew-east": "/locations/melbourne/hawthorn",

  // Covered on /locations/melbourne/brunswick
  "/locations/melbourne/brunswick-east": "/locations/melbourne/brunswick",
  "/locations/melbourne/brunswick-west": "/locations/melbourne/brunswick",
  "/locations/melbourne/coburg": "/locations/melbourne/brunswick",
  "/locations/melbourne/coburg-north": "/locations/melbourne/brunswick",
  "/locations/melbourne/fawkner": "/locations/melbourne/brunswick",
  "/locations/melbourne/glenroy": "/locations/melbourne/brunswick",
  "/locations/melbourne/oak-park": "/locations/melbourne/brunswick",

  // Covered on /locations/melbourne/northcote
  "/locations/melbourne/reservoir": "/locations/melbourne/northcote",
  "/locations/melbourne/thornbury": "/locations/melbourne/northcote",

  // Covered on /locations/melbourne/epping
  "/locations/melbourne/bundoora": "/locations/melbourne/epping",
  "/locations/melbourne/lalor": "/locations/melbourne/epping",
  "/locations/melbourne/mill-park": "/locations/melbourne/epping",
  "/locations/melbourne/south-morang": "/locations/melbourne/epping",
  "/locations/melbourne/thomastown": "/locations/melbourne/epping",
  "/locations/melbourne/wollert": "/locations/melbourne/epping",

  // Covered on /locations/melbourne/broadmeadows
  "/locations/melbourne/campbellfield": "/locations/melbourne/broadmeadows",
  "/locations/melbourne/coolaroo": "/locations/melbourne/broadmeadows",
  "/locations/melbourne/dallas": "/locations/melbourne/broadmeadows",
  "/locations/melbourne/gladstone-park": "/locations/melbourne/broadmeadows",
  "/locations/melbourne/meadow-heights": "/locations/melbourne/broadmeadows",
  "/locations/melbourne/tullamarine": "/locations/melbourne/broadmeadows",

  // Covered on /locations/melbourne/craigieburn
  "/locations/melbourne/greenvale": "/locations/melbourne/craigieburn",

  // Covered on /locations/melbourne/heidelberg
  "/locations/melbourne/eltham": "/locations/melbourne/heidelberg",
  "/locations/melbourne/eltham-north": "/locations/melbourne/heidelberg",
  "/locations/melbourne/greensborough": "/locations/melbourne/heidelberg",
  "/locations/melbourne/lower-plenty": "/locations/melbourne/heidelberg",
  "/locations/melbourne/macleod": "/locations/melbourne/heidelberg",
  "/locations/melbourne/montmorency": "/locations/melbourne/heidelberg",
  "/locations/melbourne/research": "/locations/melbourne/heidelberg",
  "/locations/melbourne/rosanna": "/locations/melbourne/heidelberg",

  // Covered on /locations/melbourne/box-hill
  "/locations/melbourne/box-hill-north": "/locations/melbourne/box-hill",
  "/locations/melbourne/forest-hill": "/locations/melbourne/box-hill",
  "/locations/melbourne/nunawading": "/locations/melbourne/box-hill",
  "/locations/melbourne/vermont": "/locations/melbourne/box-hill",
  "/locations/melbourne/vermont-south": "/locations/melbourne/box-hill",

  // Covered on /locations/melbourne/doncaster
  "/locations/melbourne/bulleen": "/locations/melbourne/doncaster",
  "/locations/melbourne/doncaster-east": "/locations/melbourne/doncaster",
  "/locations/melbourne/donvale": "/locations/melbourne/doncaster",
  "/locations/melbourne/templestowe": "/locations/melbourne/doncaster",
  "/locations/melbourne/templestowe-lower": "/locations/melbourne/doncaster",
  "/locations/melbourne/warrandyte": "/locations/melbourne/doncaster",

  // Covered on /locations/melbourne/essendon
  "/locations/melbourne/airport-west": "/locations/melbourne/essendon",
  "/locations/melbourne/ascot-vale": "/locations/melbourne/essendon",
  "/locations/melbourne/avondale-heights": "/locations/melbourne/essendon",
  "/locations/melbourne/essendon-north": "/locations/melbourne/essendon",
  "/locations/melbourne/essendon-west": "/locations/melbourne/essendon",
  "/locations/melbourne/flemington": "/locations/melbourne/essendon",
  "/locations/melbourne/keilor-east": "/locations/melbourne/essendon",
  "/locations/melbourne/moonee-ponds": "/locations/melbourne/essendon",
  "/locations/melbourne/niddrie": "/locations/melbourne/essendon",
  "/locations/melbourne/strathmore": "/locations/melbourne/essendon",

  // Covered on /locations/melbourne/st-albans
  "/locations/melbourne/deer-park": "/locations/melbourne/st-albans",
  "/locations/melbourne/derrimut": "/locations/melbourne/st-albans",
  "/locations/melbourne/keilor": "/locations/melbourne/st-albans",
  "/locations/melbourne/keilor-downs": "/locations/melbourne/st-albans",
  "/locations/melbourne/sydenham": "/locations/melbourne/st-albans",

  // Covered on /locations/melbourne/caroline-springs
  "/locations/melbourne/plumpton": "/locations/melbourne/caroline-springs",

  // Covered on /locations/melbourne/bentleigh
  "/locations/melbourne/bentleigh-east": "/locations/melbourne/bentleigh",
  "/locations/melbourne/mckinnon": "/locations/melbourne/bentleigh",
  "/locations/melbourne/moorabbin": "/locations/melbourne/bentleigh",
  "/locations/melbourne/ormond": "/locations/melbourne/bentleigh",

  // Covered on /locations/melbourne/chelsea
  "/locations/melbourne/cheltenham": "/locations/melbourne/chelsea",
  "/locations/melbourne/mentone": "/locations/melbourne/chelsea",
  "/locations/melbourne/patterson-lakes": "/locations/melbourne/chelsea",

  // Covered on /locations/melbourne/glen-waverley
  "/locations/melbourne/clayton": "/locations/melbourne/glen-waverley",
  "/locations/melbourne/mount-waverley": "/locations/melbourne/glen-waverley",
  "/locations/melbourne/mulgrave": "/locations/melbourne/glen-waverley",
  "/locations/melbourne/oakleigh": "/locations/melbourne/glen-waverley",
  "/locations/melbourne/wheelers-hill": "/locations/melbourne/glen-waverley",

  // Covered on /locations/melbourne/dandenong
  "/locations/melbourne/keysborough": "/locations/melbourne/dandenong",
  "/locations/melbourne/noble-park": "/locations/melbourne/dandenong",
  "/locations/melbourne/springvale": "/locations/melbourne/dandenong",

  // Covered on /locations/melbourne/hobsons-bay
  "/locations/melbourne/altona": "/locations/melbourne/hobsons-bay",
  "/locations/melbourne/altona-meadows": "/locations/melbourne/hobsons-bay",
  "/locations/melbourne/altona-north": "/locations/melbourne/hobsons-bay",
  "/locations/melbourne/brooklyn": "/locations/melbourne/hobsons-bay",

  // Covered on /locations/melbourne/werribee
  "/locations/melbourne/hoppers-crossing": "/locations/melbourne/werribee",
  "/locations/melbourne/truganina": "/locations/melbourne/werribee",

  // Covered on /locations/melbourne/point-cook
  "/locations/melbourne/williams-landing": "/locations/melbourne/point-cook",

  // Covered on /locations/melbourne/ringwood
  "/locations/melbourne/bayswater": "/locations/melbourne/ringwood",
  "/locations/melbourne/boronia": "/locations/melbourne/ringwood",
  "/locations/melbourne/croydon": "/locations/melbourne/ringwood",
  "/locations/melbourne/croydon-hills": "/locations/melbourne/ringwood",
  "/locations/melbourne/croydon-north": "/locations/melbourne/ringwood",
  "/locations/melbourne/croydon-south": "/locations/melbourne/ringwood",
  "/locations/melbourne/ferntree-gully": "/locations/melbourne/ringwood",
  "/locations/melbourne/kilsyth": "/locations/melbourne/ringwood",
  "/locations/melbourne/knox": "/locations/melbourne/ringwood",
  "/locations/melbourne/ringwood-east": "/locations/melbourne/ringwood",
  "/locations/melbourne/ringwood-north": "/locations/melbourne/ringwood",
  "/locations/melbourne/wantirna": "/locations/melbourne/ringwood",
  "/locations/melbourne/wantirna-south": "/locations/melbourne/ringwood",

  // Covered by the Frankston region page
  "/locations/melbourne/carrum-downs": "/locations/frankston",
};
