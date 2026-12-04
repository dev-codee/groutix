import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MELBOURNE_SUBURB_SLUGS } from "@/lib/locationRoutes";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CityPageClient from "@/app/locations/CityPageClient";
import type { SuburbGroup } from "@/app/locations/CityPageClient";
import { getReviews, getBusinessRating } from "@/lib/reviews";
import { formatRating, formatReviewCount } from "@/lib/googleRating";
import StKildaPage from "@/components/StKildaPage";
import ElwoodPage from "@/components/ElwoodPage";
import BrightonPage from "@/components/BrightonPage";
import HamptonPage from "@/components/HamptonPage";
import SouthYarraPage from "@/components/SouthYarraPage";
import AlbertParkPage from "@/components/AlbertParkPage";
import MalvernPage from "@/components/MalvernPage";
import WerribeePage from "@/components/WerribeePage";
import PointCookPage from "@/components/PointCookPage";
import CarolineSpringsPage from "@/components/CarolineSpringsPage";
import StAlbansPage from "@/components/StAlbansPage";
import FootscrayPage from "@/components/FootscrayPage";
import HobsonsBayPage from "@/components/HobsonsBayPage";
import EssendonPage from "@/components/EssendonPage";
import BroadmeadowsPage from "@/components/BroadmeadowsPage";
import SunburyPage from "@/components/SunburyPage";
import CraigieburnPage from "@/components/CraigieburnPage";
import EppingPage from "@/components/EppingPage";
import NorthcotePage from "@/components/NorthcotePage";
import FitzroyPage from "@/components/FitzroyPage";
import HeidelbergPage from "@/components/HeidelbergPage";
import CamberwellPage from "@/components/CamberwellPage";
import DoncasterPage from "@/components/DoncasterPage";
import BoxHillPage from "@/components/BoxHillPage";
import RingwoodPage from "@/components/RingwoodPage";
import GlenWaverleyPage from "@/components/GlenWaverleyPage";
import ToorakPage from "@/components/ToorakPage";
import CaulfieldPage from "@/components/CaulfieldPage";
import ArmadalePage from "@/components/ArmadalePage";
import MaribyrnongPage from "@/components/MaribyrnongPage";
import TarneitPage from "@/components/TarneitPage";
import LavertonPage from "@/components/LavertonPage";
import MeltonPage from "@/components/MeltonPage";
import MeltonSouthPage from "@/components/MeltonSouthPage";
import WilliamstownNorthPage from "@/components/WilliamstownNorthPage";
import WilliamstownPage from "@/components/WilliamstownPage";
import WyndhamValePage from "@/components/WyndhamValePage";
import SouthMelbournePage from "@/components/SouthMelbournePage";
import HawthornPage from "@/components/HawthornPage";
import BalaclavaPage from "@/components/BalaclavaPage";
import BentleighPage from "@/components/BentleighPage";
import WindsorPage from "@/components/WindsorPage";
import CarnegiePage from "@/components/CarnegiePage";
import MiddleParkPage from "@/components/MiddleParkPage";
import RichmondPage from "@/components/RichmondPage";
import MelbourneCbdPage from "@/components/MelbourneCbdPage";
import DandenongPage from "@/components/DandenongPage";
import ChelseaPage from "@/components/ChelseaPage";
import BrunswickPage from "@/components/BrunswickPage";
// Helper to format suburb slug to readable name (e.g. fitzroy-north -> Fitzroy North)
function formatSuburbName(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

type Props = {
  params: Promise<{ suburb: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { suburb } = await params;
  if (!(MELBOURNE_SUBURB_SLUGS as readonly string[]).includes(suburb)) notFound();
  const liveRating = await getBusinessRating();
  const reviewsText = `${formatRating(liveRating.value)} from ${formatReviewCount(liveRating.count)} reviews`;
  if (suburb === "st-kilda") {  return {    title: "Shower & Balcony Regrouting St Kilda | Free Quote",    description: `Shower and balcony regrouting in St Kilda, Elwood and St Kilda East. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/st-kilda" },    openGraph: {      title: "Shower & Balcony Regrouting in St Kilda | Groutix",      description: `Shower and balcony regrouting in St Kilda, Elwood and St Kilda East. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/st-kilda",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "elwood") {  return {    title: "Shower & Balcony Regrouting Elwood | Free Quote",    description: `Shower, tile and balcony regrouting and leaking shower repairs in Elwood. Flats, art deco apartments and homes, no tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/elwood" },    openGraph: {      title: "Shower & Balcony Regrouting in Elwood | Groutix",      description: `Shower, tile and balcony regrouting and leaking shower repairs in Elwood. Flats, art deco apartments and homes, no tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/elwood",      type: "website",    },    robots: "index, follow",  };}
if (suburb === "brighton") {  return {    title: "Shower & Balcony Regrouting Brighton | Free Quote",    description: `Shower, tile and balcony regrouting in Brighton, No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/brighton" },    openGraph: {      title: "Shower & Balcony Regrouting in Brighton | Groutix",      description: `Shower, tile and balcony regrouting in Brighton, Hampton and Sandringham. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/brighton",      type: "website",    },    robots: "index, follow",  };}
  const name = formatSuburbName(suburb);
  if (suburb === "hampton") {  return {    title: "Shower & Balcony Regrouting Hampton | Leak Repairs",    description: `Shower, tile and balcony regrouting plus balcony leak repairs in Hampton and Hampton East. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/hampton" },    openGraph: {      title: "Regrouting & Leak Repairs in Hampton | Groutix",      description: `Shower, tile and balcony regrouting plus balcony leak repairs in Hampton and Hampton East. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/hampton",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "south-yarra") {  return {    title: "Shower & Balcony Regrouting South Yarra | Free Quote",    description: `Balcony and shower regrouting in South Yarra and Prahran apartments. Epoxy or cement grout, no tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/south-yarra" },    openGraph: {      title: "Balcony & Shower Regrouting in South Yarra | Groutix",      description: `Balcony and shower regrouting in South Yarra and Prahran apartments. Epoxy or cement grout, no tile removal, 10-year waterproof warranty. ${reviewsText}.`,      url: "/locations/melbourne/south-yarra",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "albert-park") {  return {    title: "Shower & Balcony Regrouting Albert Park | Free Quote",    description: `Balcony, verandah and shower regrouting for Albert Park terraces and apartments. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/albert-park" },    openGraph: {      title: "Balcony & Shower Regrouting in Albert Park | Groutix",      description: `Balcony, verandah and shower regrouting for Albert Park terraces and apartments. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/albert-park",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "malvern") {  return {    title: "Regrouting Malvern | Shower, Tile & Balcony",    description: `Shower, floor, tile and balcony regrouting in Malvern, Armadale and Glen Iris homes. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/malvern" },    openGraph: {      title: "Regrouting in Malvern | Groutix",      description: `Shower, floor, tile and balcony regrouting in Malvern, Armadale and Glen Iris homes. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/malvern",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "northcote") {  return {    title: "Regrouting Northcote | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Northcote, Thornbury and Preston. Period tiles kept, no tile removal, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/northcote" },    openGraph: {      title: "Regrouting in Northcote | Groutix",      description: `Shower, bathroom and balcony regrouting in Northcote, Thornbury and Preston. Period tiles kept, no tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/northcote",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "fitzroy") {  return {    title: "Regrouting Fitzroy | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Fitzroy, Collingwood and Abbotsford. Heritage tiles kept, no tile removal, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/fitzroy" },    openGraph: {      title: "Regrouting in Fitzroy | Groutix",      description: `Shower, bathroom and balcony regrouting in Fitzroy, Collingwood and Abbotsford. Heritage tiles kept, no tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/fitzroy",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "heidelberg") {  return {    title: "Regrouting Heidelberg | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Heidelberg, Ivanhoe and Eltham. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/heidelberg" },    openGraph: {      title: "Regrouting in Heidelberg | Groutix",      description: `Shower, bathroom and balcony regrouting in Heidelberg, Ivanhoe and Eltham. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/heidelberg",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "camberwell") {  return {    title: "Regrouting Camberwell | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Camberwell, Balwyn and Canterbury. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/camberwell" },    openGraph: {      title: "Regrouting in Camberwell | Groutix",      description: `Shower, bathroom and balcony regrouting in Camberwell, Balwyn and Canterbury. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/camberwell",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "doncaster") {  return {    title: "Regrouting Doncaster | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Doncaster, Templestowe and Bulleen. Multi-bathroom homes done in one visit, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/doncaster" },    openGraph: {      title: "Regrouting in Doncaster | Groutix",      description: `Shower, bathroom and balcony regrouting in Doncaster, Templestowe and Bulleen. Multi-bathroom homes done in one visit, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/doncaster",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "box-hill") {  return {    title: "Regrouting Box Hill | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Box Hill, Blackburn and Mitcham. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/box-hill" },    openGraph: {      title: "Regrouting in Box Hill | Groutix",      description: `Shower, bathroom and balcony regrouting in Box Hill, Blackburn and Mitcham. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/box-hill",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "ringwood") {  return {    title: "Regrouting Ringwood | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Ringwood, Croydon and Wantirna. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/ringwood" },    openGraph: {      title: "Regrouting in Ringwood | Groutix",      description: `Shower, bathroom and balcony regrouting in Ringwood, Croydon and Wantirna. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/ringwood",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "glen-waverley") {  return {    title: "Regrouting Glen Waverley | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Glen Waverley, Mount Waverley and Wheelers Hill. No tile removal, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/glen-waverley" },    openGraph: {      title: "Regrouting in Glen Waverley | Groutix",      description: `Shower, bathroom and balcony regrouting in Glen Waverley, Mount Waverley and Wheelers Hill. No tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/glen-waverley",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "toorak") {  return {    title: "Shower & Balcony Regrouting Toorak | Free Quote",    description: `Shower, bathroom and balcony regrouting in Toorak and Kooyong. Quality tiles kept, no tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/toorak" },    openGraph: {      title: "Regrouting in Toorak | Groutix",      description: `Shower, bathroom and balcony regrouting in Toorak and Kooyong. Quality tiles kept, no tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/toorak",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "caulfield") {  return {    title: "Regrouting Caulfield | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Caulfield, Caulfield North and Elsternwick. No tile removal, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/caulfield" },    openGraph: {      title: "Regrouting in Caulfield | Groutix",      description: `Shower, bathroom and balcony regrouting in Caulfield, Caulfield North and Elsternwick. No tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/caulfield",      type: "website",    },    robots: "index, follow",  }}
if (suburb === "armadale") {  return {    title: "Shower & Balcony Regrouting Armadale | Free Quote",    description: `Shower, bathroom and balcony regrouting in Armadale, Toorak and Prahran. Period tiles kept, no tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/armadale" },    openGraph: {      title: "Regrouting in Armadale | Groutix",      description: `Shower, bathroom and balcony regrouting in Armadale, Toorak and Prahran. Period tiles kept, no tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/armadale",      type: "website",    },    robots: "index, follow",  }}
if (suburb === "maribyrnong") {  return {    title: "Shower & Balcony Regrouting Maribyrnong | Free Quote",    description: `Shower, bathroom and balcony regrouting in Maribyrnong, Maidstone and Braybrook. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/maribyrnong" },    openGraph: {      title: "Regrouting in Maribyrnong | Groutix",      description: `Shower, bathroom and balcony regrouting in Maribyrnong, Maidstone and Braybrook. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/maribyrnong",      type: "website",    },    robots: "index, follow",  }}
if (suburb === "tarneit") {  return {    title: "Shower & Balcony Regrouting Tarneit | Free Quote",    description: `Shower, bathroom and balcony regrouting in Tarneit, Truganina and Hoppers Crossing. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/tarneit" },    openGraph: {      title: "Regrouting in Tarneit | Groutix",      description: `Shower, bathroom and balcony regrouting in Tarneit, Truganina and Hoppers Crossing. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/tarneit",      type: "website",    },    robots: "index, follow",  }}
if (suburb === "laverton") {  return {    title: "Shower & Balcony Regrouting Laverton | Free Quote",    description: `Shower, bathroom and balcony regrouting in Laverton, Altona Meadows and Point Cook. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/laverton" },    openGraph: {      title: "Regrouting in Laverton | Groutix",      description: `Shower, bathroom and balcony regrouting in Laverton, Altona Meadows and Point Cook. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/laverton",      type: "website",    },    robots: "index, follow",  }}
if (suburb === "melton") {  return {    title: "Shower & Balcony Regrouting Melton | Free Quote",    description: `Shower, bathroom and balcony regrouting in Melton, Melton South and Brookfield. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/melton" },    openGraph: {      title: "Regrouting in Melton | Groutix",      description: `Shower, bathroom and balcony regrouting in Melton, Melton South and Brookfield. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/melton",      type: "website",    },    robots: "index, follow",  }}
if (suburb === "melton-south") {  return {    title: "Shower & Balcony Regrouting Melton South | Free Quote",    description: `Shower, bathroom and balcony regrouting in Melton South, Brookfield and Melton. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/melton-south" },    openGraph: {      title: "Regrouting in Melton South | Groutix",      description: `Shower, bathroom and balcony regrouting in Melton South, Brookfield and Melton. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/melton-south",      type: "website",    },    robots: "index, follow",  }}
if (suburb === "williamstown-north") {  return {    title: "Shower Regrouting Williamstown North | Free Quote",    description: `Shower, bathroom and balcony regrouting in Williamstown North, Williamstown and Altona North. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/williamstown-north" },    openGraph: {      title: "Regrouting in Williamstown North | Groutix",      description: `Shower, bathroom and balcony regrouting in Williamstown North, Williamstown and Altona North. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/williamstown-north",      type: "website",    },    robots: "index, follow",  }}
if (suburb === "williamstown") {  return {    title: "Shower Regrouting Williamstown | Free Quote",    description: `Shower, bathroom and balcony regrouting in Williamstown, Williamstown Beach and Williamstown North. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/williamstown" },    openGraph: {      title: "Regrouting in Williamstown | Groutix",      description: `Shower, bathroom and balcony regrouting in Williamstown, Williamstown Beach and Williamstown North. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/williamstown",      type: "website",    },    robots: "index, follow",  }}
if (suburb === "wyndham-vale") {  return {    title: "Shower & Balcony Regrouting Wyndham Vale | Free Quote",    description: `Shower, bathroom and balcony regrouting in Wyndham Vale, Werribee and Tarneit. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/wyndham-vale" },    openGraph: {      title: "Regrouting in Wyndham Vale | Groutix",      description: `Shower, bathroom and balcony regrouting in Wyndham Vale, Werribee and Tarneit. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/wyndham-vale",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "south-melbourne") {  return {    title: "Regrouting South Melbourne | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in South Melbourne and Port Melbourne. Balcony specialists, no tile removal, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/south-melbourne" },    openGraph: {      title: "Regrouting in South Melbourne | Groutix",      description: `Shower, bathroom and balcony regrouting in South Melbourne and Port Melbourne. Balcony specialists, no tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/south-melbourne",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "hawthorn") {  return {    title: "Regrouting Hawthorn | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Hawthorn, Hawthorn East and Kew. Period tiles kept, no tile removal, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/hawthorn" },    openGraph: {      title: "Regrouting in Hawthorn | Groutix",      description: `Shower, bathroom and balcony regrouting in Hawthorn, Hawthorn East and Kew. Period tiles kept, no tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/hawthorn",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "balaclava") {  return {    title: "Regrouting Balaclava | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Balaclava and Ripponlea. Period and Art Deco tiles kept, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/balaclava" },    openGraph: {      title: "Regrouting in Balaclava | Groutix",      description: `Shower, bathroom and balcony regrouting in Balaclava and Ripponlea. Period and Art Deco tiles kept, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/balaclava",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "bentleigh") {  return {    title: "Regrouting Bentleigh | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Bentleigh, Bentleigh East and McKinnon. No tile removal, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/bentleigh" },    openGraph: {      title: "Regrouting in Bentleigh | Groutix",      description: `Shower, bathroom and balcony regrouting in Bentleigh, Bentleigh East and McKinnon. No tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/bentleigh",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "windsor") {  return {    title: "Shower & Balcony Regrouting Windsor | Free Quote",    description: `Shower, bathroom and balcony regrouting in Windsor. Terrace and apartment bathrooms, no tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/windsor" },    openGraph: {      title: "Regrouting in Windsor | Groutix",      description: `Shower, bathroom and balcony regrouting in Windsor. Terrace and apartment bathrooms, no tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/windsor",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "carnegie") {  return {    title: "Regrouting Carnegie | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Carnegie, Murrumbeena and Glen Huntly. No tile removal, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/carnegie" },    openGraph: {      title: "Regrouting in Carnegie | Groutix",      description: `Shower, bathroom and balcony regrouting in Carnegie, Murrumbeena and Glen Huntly. No tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/carnegie",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "middle-park") {  return {    title: "Shower & Balcony Regrouting Middle Park | Free Quote",    description: `Shower, bathroom and balcony regrouting in Middle Park. Period tiles kept, no tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/middle-park" },    openGraph: {      title: "Regrouting in Middle Park | Groutix",      description: `Shower, bathroom and balcony regrouting in Middle Park. Period tiles kept, no tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/middle-park",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "richmond") {  return {    title: "Regrouting Richmond | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Richmond, Cremorne and Burnley. Terrace tiles kept, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/richmond" },    openGraph: {      title: "Regrouting in Richmond | Groutix",      description: `Shower, bathroom and balcony regrouting in Richmond, Cremorne and Burnley. Terrace tiles kept, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/richmond",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "melbourne-cbd") {  return {    title: "Regrouting Melbourne CBD | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Melbourne CBD, Southbank and Docklands. Apartment specialists, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/melbourne-cbd" },    openGraph: {      title: "Regrouting in Melbourne CBD | Groutix",      description: `Shower, bathroom and balcony regrouting in Melbourne CBD, Southbank and Docklands. Apartment specialists, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/melbourne-cbd",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "dandenong") {  return {    title: "Regrouting Dandenong | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Dandenong, Noble Park and Springvale. No tile removal, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/dandenong" },    openGraph: {      title: "Regrouting in Dandenong | Groutix",      description: `Shower, bathroom and balcony regrouting in Dandenong, Noble Park and Springvale. No tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/dandenong",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "chelsea") {  return {    title: "Regrouting Chelsea | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Chelsea, Mentone and Cheltenham. Bayside homes, no tile removal, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/chelsea" },    openGraph: {      title: "Regrouting in Chelsea | Groutix",      description: `Shower, bathroom and balcony regrouting in Chelsea, Mentone and Cheltenham. Bayside homes, no tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/chelsea",      type: "website",    },    robots: "index, follow",  }}
  if (suburb === "brunswick") {  return {    title: "Regrouting Brunswick | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Brunswick, Coburg and Pascoe Vale. Period tiles kept, no tile removal, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/brunswick" },    openGraph: {      title: "Regrouting in Brunswick | Groutix",      description: `Shower, bathroom and balcony regrouting in Brunswick, Coburg and Pascoe Vale. Period tiles kept, no tile removal, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/brunswick",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "epping") {  return {    title: "Regrouting Epping | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Epping, South Morang and Mill Park. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/epping" },    openGraph: {      title: "Regrouting in Epping | Groutix",      description: `Shower, bathroom and balcony regrouting in Epping, South Morang and Mill Park. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/epping",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "craigieburn") {  return {    title: "Regrouting Craigieburn | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Craigieburn, Greenvale and Mickleham. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/craigieburn" },    openGraph: {      title: "Regrouting in Craigieburn | Groutix",      description: `Shower, bathroom and balcony regrouting in Craigieburn, Greenvale and Mickleham. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/craigieburn",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "sunbury") {  return {    title: "Regrouting Sunbury | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Sunbury, Diggers Rest and Gisborne. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/sunbury" },    openGraph: {      title: "Regrouting in Sunbury | Groutix",      description: `Shower, bathroom and balcony regrouting in Sunbury, Diggers Rest and Gisborne. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/sunbury",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "broadmeadows") {  return {    title: "Regrouting Broadmeadows | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Broadmeadows, Tullamarine and Gladstone Park — minutes from our Gowanbrae base. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/broadmeadows" },    openGraph: {      title: "Regrouting in Broadmeadows | Groutix",      description: `Shower, bathroom and balcony regrouting in Broadmeadows, Tullamarine and Gladstone Park — minutes from our Gowanbrae base. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/broadmeadows",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "essendon") {  return {    title: "Regrouting Essendon | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Essendon, Moonee Ponds and Strathmore. Based in Gowanbrae, no tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/essendon" },    openGraph: {      title: "Regrouting in Essendon | Groutix",      description: `Shower, bathroom and balcony regrouting in Essendon, Moonee Ponds and Strathmore. Based in Gowanbrae, no tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/essendon",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "hobsons-bay") {  return {    title: "Regrouting Hobsons Bay | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting across Hobsons Bay — Williamstown, Altona and Newport. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/hobsons-bay" },    openGraph: {      title: "Regrouting in Hobsons Bay | Groutix",      description: `Shower, bathroom and balcony regrouting across Hobsons Bay — Williamstown, Altona and Newport. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/hobsons-bay",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "footscray") {  return {    title: "Regrouting Footscray | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Footscray, Yarraville and Maribyrnong homes. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/footscray" },    openGraph: {      title: "Regrouting in Footscray | Groutix",      description: `Shower, bathroom and balcony regrouting in Footscray, Yarraville and Maribyrnong homes. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/footscray",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "st-albans") {  return {    title: "Regrouting St Albans | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in St Albans, Keilor and Taylors Lakes homes. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/st-albans" },    openGraph: {      title: "Regrouting in St Albans | Groutix",      description: `Shower, bathroom and balcony regrouting in St Albans, Keilor and Taylors Lakes homes. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/st-albans",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "caroline-springs") {  return {    title: "Regrouting Caroline Springs | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Caroline Springs, Melton and Burnside homes. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/caroline-springs" },    openGraph: {      title: "Regrouting in Caroline Springs | Groutix",      description: `Shower, bathroom and balcony regrouting in Caroline Springs, Melton and Burnside homes. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/caroline-springs",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "point-cook") {  return {    title: "Regrouting Point Cook | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Point Cook, Williams Landing and Sanctuary Lakes homes. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/point-cook" },    openGraph: {      title: "Regrouting in Point Cook | Groutix",      description: `Shower, bathroom and balcony regrouting in Point Cook, Williams Landing and Sanctuary Lakes homes. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/point-cook",      type: "website",    },    robots: "index, follow",  };}
  if (suburb === "werribee") {  return {    title: "Regrouting Werribee | Shower, Tile & Balcony",    description: `Shower, bathroom and balcony regrouting in Werribee, Hoppers Crossing and Tarneit homes. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,    alternates: { canonical: "/locations/melbourne/werribee" },    openGraph: {      title: "Regrouting in Werribee | Groutix",      description: `Shower, bathroom and balcony regrouting in Werribee, Hoppers Crossing and Tarneit homes. No tile removal, 10-year waterproof warranty, ${reviewsText}. Free quote.`,      url: "/locations/melbourne/werribee",      type: "website",    },    robots: "index, follow",  };}
  return {
    title: `Shower Regrouting ${name} | Melbourne | GROUTIX`,
    description: `Specialist shower regrouting, grout repair and leaking shower services in ${name}, Melbourne. Professional wet-area repairs backed by a 10-year waterproof warranty.`,
    alternates: { canonical: `/locations/melbourne/${suburb}` },
    openGraph: {
      title: `Shower Regrouting ${name} | Melbourne | GROUTIX`,
      description: `Local shower regrouting, grout repair and leaking shower solutions in ${name}, Melbourne. Free quotes and specialist workmanship.`,
      url: `/locations/melbourne/${suburb}`,
      type: "website",
    },
  };
}

const melbourneSuburbs: SuburbGroup[] = [
  {
    title: "Central Melbourne & Inner Suburbs",
    suburbs: [
      "Carlton", "Carlton North", "Collingwood", "Docklands", "East Melbourne",
      "Fitzroy", "Fitzroy North", "Melbourne CBD", "North Melbourne", "Parkville",
      "Richmond", "South Melbourne", "South Yarra", "Southbank", "West Melbourne",
    ],
  },
  {
    title: "Inner Eastern Suburbs",
    suburbs: [
      "Abbotsford", "Camberwell", "Canterbury", "Cremorne", "Glen Iris",
      "Hawthorn", "Hawthorn East", "Kew", "Kew East", "Malvern",
      "Malvern East", "Toorak", "Windsor",
    ],
  },
  {
    title: "Inner Northern Suburbs",
    suburbs: [
      "Brunswick", "Brunswick East", "Brunswick West", "Coburg", "Coburg North",
      "Northcote", "Princes Hill", "Thornbury", "Clifton Hill", "Fitzroy North",
    ],
  },
  {
    title: "Inner Southern Suburbs",
    suburbs: [
      "Albert Park", "Balaclava", "Elwood", "Middle Park", "Port Melbourne",
      "Prahran", "St Kilda", "St Kilda East", "St Kilda West",
    ],
  },
  {
    title: "Northern Suburbs",
    suburbs: [
      "Broadmeadows", "Bundoora", "Campbellfield", "Coolaroo", "Craigieburn",
      "Dallas", "Epping", "Fawkner", "Glenroy", "Greenvale",
      "Lalor", "Macleod", "Meadow Heights", "Mill Park", "Reservoir",
      "South Morang", "Thomastown", "Wollert",
    ],
  },
  {
    title: "North-Eastern Suburbs",
    suburbs: [
      "Balwyn", "Balwyn North", "Box Hill", "Box Hill North", "Bulleen",
      "Doncaster", "Doncaster East", "Donvale", "Eltham", "Eltham North",
      "Forest Hill", "Greensborough", "Heidelberg", "Lower Plenty", "Montmorency",
      "Nunawading", "Research", "Rosanna", "Templestowe", "Templestowe Lower",
      "Warrandyte",
    ],
  },
  {
    title: "North-Western Suburbs",
    suburbs: [
      "Airport West", "Ascot Vale", "Avondale Heights", "Essendon", "Essendon North",
      "Essendon West", "Flemington", "Gladstone Park", "Keilor", "Keilor Downs",
      "Keilor East", "Maribyrnong", "Moonee Ponds", "Niddrie", "Oak Park",
      "Strathmore", "Tullamarine",
    ],
  },
  {
    title: "Southern Suburbs",
    suburbs: [
      "Bentleigh", "Bentleigh East", "Brighton", "Brighton East", "Cheltenham",
      "Hampton", "Highett", "McKinnon", "Mentone", "Moorabbin",
      "Ormond", "Sandringham",
    ],
  },
  {
    title: "South-Eastern Suburbs",
    suburbs: [
      "Berwick", "Carrum Downs", "Chelsea", "Clayton", "Cranbourne",
      "Dandenong", "Frankston", "Glen Waverley", "Hallam", "Hampton Park",
      "Keysborough", "Mount Waverley", "Mulgrave", "Narre Warren", "Noble Park",
      "Oakleigh", "Pakenham", "Patterson Lakes", "Seaford", "Springvale",
      "Wheelers Hill",
    ],
  },
  {
    title: "South-Western Suburbs",
    suburbs: [
      "Altona", "Altona Meadows", "Altona North", "Brooklyn", "Hoppers Crossing",
      "Laverton", "Point Cook", "Truganina", "Werribee", "Williams Landing",
      "Williamstown", "Williamstown North",
    ],
  },
  {
    title: "Eastern Suburbs",
    suburbs: [
      "Bayswater", "Boronia", "Croydon", "Croydon Hills", "Croydon North",
      "Croydon South", "Ferntree Gully", "Kilsyth", "Knox", "Lilydale",
      "Mooroolbark", "Mount Evelyn", "Ringwood", "Ringwood East", "Ringwood North",
      "Vermont", "Vermont South", "Wantirna", "Wantirna South",
    ],
  },
  {
    title: "Western Suburbs",
    suburbs: [
      "Caroline Springs", "Deer Park", "Derrimut", "Melton", "Melton South",
      "Plumpton", "Sunbury", "Sydenham", "Tarneit", "Truganina",
      "Wyndham Vale",
    ],
  },
];

function getSuburbExplanation(suburb: string): string {
  if (suburb === "Docklands") {
    return `Docklands is a high-density waterfront suburb where apartment living, regular bathroom use and limited ventilation can accelerate grout wear and shower sealing failures. In buildings with smaller-format tiles and more grout joints, deterioration often becomes visible sooner and can allow moisture to travel into surrounding wall and floor areas.

Cooler weather, condensation and waterfront humidity make failed grout, mould growth and worn silicone common maintenance issues in Docklands bathrooms. These conditions can affect both owner-occupied apartments and investment properties, especially where showers are used heavily and maintenance has been delayed.

GROUTIX provides Docklands with specialist shower regrouting, grout repair, leaking shower rectification and silicone replacement. We focus on restoring the waterproof integrity of tiled wet areas without unnecessary tile removal, backed by a 10-year waterproof warranty on full shower regrouting work.`;
  }
  
  return `${suburb} includes a mix of established homes, renovated bathrooms and newer residential developments, all of which can develop grout wear and wet-area sealing issues over time. As bathrooms age, cracked grout joints and tired silicone often become the first signs that moisture is getting where it should not.

In ${suburb}, everyday use, seasonal movement and ongoing exposure to steam and water can lead to leaking showers, stained grout lines and hidden dampness behind tiled surfaces. Early repair work is the best way to avoid more extensive water damage and keep the bathroom functioning properly.

GROUTIX provides specialist grout repair, shower regrouting, leaking shower repair and silicone replacement across ${suburb}. Our team restores tiled wet areas without unnecessary demolition, with full shower regrouting work backed by a 10-year waterproof warranty.`;
}

export default async function SuburbPage({ params }: Props) {
  const { suburb } = await params;
  if (!(MELBOURNE_SUBURB_SLUGS as readonly string[]).includes(suburb)) notFound();
  const suburbName = formatSuburbName(suburb);
  const [reviews, rating] = await Promise.all([getReviews(4), getBusinessRating()]);
  if (suburb === "st-kilda") {  return <StKildaPage reviews={reviews} rating={rating} />;}
  if (suburb === "elwood") {  return <ElwoodPage reviews={reviews} rating={rating} />;}
  if (suburb === "brighton") {  return <BrightonPage reviews={reviews} rating={rating} />;}
  if (suburb === "hampton") { return <HamptonPage reviews={reviews} rating={rating} />; }
  if (suburb === "south-yarra") {  return <SouthYarraPage reviews={reviews} rating={rating} />;}
  if (suburb === "albert-park") { return <AlbertParkPage reviews={reviews} rating={rating} />; }
  if (suburb === "malvern") {  return <MalvernPage reviews={reviews} rating={rating} />;}
  if (suburb === "northcote") {  return <NorthcotePage reviews={reviews} rating={rating} />;}
  if (suburb === "fitzroy") {  return <FitzroyPage reviews={reviews} rating={rating} />;}
  if (suburb === "heidelberg") {  return <HeidelbergPage reviews={reviews} rating={rating} />;}
  if (suburb === "camberwell") {  return <CamberwellPage reviews={reviews} rating={rating} />;}
  if (suburb === "doncaster") {  return <DoncasterPage reviews={reviews} rating={rating} />;}
  if (suburb === "box-hill") {  return <BoxHillPage reviews={reviews} rating={rating} />;}
  if (suburb === "ringwood") {  return <RingwoodPage reviews={reviews} rating={rating} />;}
  if (suburb === "glen-waverley") {  return <GlenWaverleyPage reviews={reviews} rating={rating} />;}
  if (suburb === "toorak") {  return <ToorakPage reviews={reviews} rating={rating} />;}
  if (suburb === "caulfield") {  return <CaulfieldPage reviews={reviews} rating={rating} />;}
if (suburb === "armadale") {  return <ArmadalePage reviews={reviews} rating={rating} />;}
if (suburb === "maribyrnong") {  return <MaribyrnongPage reviews={reviews} rating={rating} />;}
if (suburb === "tarneit") {  return <TarneitPage reviews={reviews} rating={rating} />;}
if (suburb === "laverton") {  return <LavertonPage reviews={reviews} rating={rating} />;}
if (suburb === "melton") {  return <MeltonPage reviews={reviews} rating={rating} />;}
if (suburb === "melton-south") {  return <MeltonSouthPage reviews={reviews} rating={rating} />;}
if (suburb === "williamstown-north") {  return <WilliamstownNorthPage reviews={reviews} rating={rating} />;}
if (suburb === "williamstown") {  return <WilliamstownPage reviews={reviews} rating={rating} />;}
if (suburb === "wyndham-vale") {  return <WyndhamValePage reviews={reviews} rating={rating} />;}
  if (suburb === "south-melbourne") {  return <SouthMelbournePage reviews={reviews} rating={rating} />;}
  if (suburb === "hawthorn") {  return <HawthornPage reviews={reviews} rating={rating} />;}
  if (suburb === "balaclava") {  return <BalaclavaPage reviews={reviews} rating={rating} />;}
  if (suburb === "bentleigh") {  return <BentleighPage reviews={reviews} rating={rating} />;}
  if (suburb === "windsor") {  return <WindsorPage reviews={reviews} rating={rating} />;}
  if (suburb === "carnegie") {  return <CarnegiePage reviews={reviews} rating={rating} />;}
  if (suburb === "middle-park") {  return <MiddleParkPage reviews={reviews} rating={rating} />;}
  if (suburb === "richmond") {  return <RichmondPage reviews={reviews} rating={rating} />;}
  if (suburb === "melbourne-cbd") {  return <MelbourneCbdPage reviews={reviews} rating={rating} />;}
  if (suburb === "dandenong") {  return <DandenongPage reviews={reviews} rating={rating} />;}
  if (suburb === "chelsea") {  return <ChelseaPage reviews={reviews} rating={rating} />;}
  if (suburb === "brunswick") {  return <BrunswickPage reviews={reviews} rating={rating} />;}
  if (suburb === "epping") {  return <EppingPage reviews={reviews} rating={rating} />;}
  if (suburb === "craigieburn") {  return <CraigieburnPage reviews={reviews} rating={rating} />;}
  if (suburb === "sunbury") {  return <SunburyPage reviews={reviews} rating={rating} />;}
  if (suburb === "broadmeadows") {  return <BroadmeadowsPage reviews={reviews} rating={rating} />;}
  if (suburb === "essendon") {  return <EssendonPage reviews={reviews} rating={rating} />;}
  if (suburb === "hobsons-bay") {  return <HobsonsBayPage reviews={reviews} rating={rating} />;}
  if (suburb === "footscray") {  return <FootscrayPage reviews={reviews} rating={rating} />;}
  if (suburb === "st-albans") {  return <StAlbansPage reviews={reviews} rating={rating} />;}
  if (suburb === "caroline-springs") {  return <CarolineSpringsPage reviews={reviews} rating={rating} />;}
  if (suburb === "point-cook") {  return <PointCookPage reviews={reviews} rating={rating} />;}
  if (suburb === "werribee") {  return <WerribeePage reviews={reviews} rating={rating} />;}
  const apiKey = process.env.GOOGLE_PLACES_API_KEY || "";
  const explanation = getSuburbExplanation(suburbName);

  const serviceAreaText = `GROUTIX provides shower regrouting, grout repair, silicone replacement and leaking shower repairs across ${suburbName} and the greater Melbourne region. We target failed grout joints and worn seals without turning a repair into a full renovation.

Bathrooms in ${suburbName} commonly develop cracked grout, mouldy joints and failed silicone as surfaces age and building movement takes its toll. Addressing these issues early helps protect the substrate behind the tiles and keeps shower areas watertight.

Our specialist team delivers practical wet-area repairs with quality materials, clear advice and workmanship focused on long-term performance. Full shower regrouting work is backed by a 10-year waterproof warranty.`;

  return (
    <>
      <Navbar />
      <CityPageClient
        cityName={suburbName}
        heroHeading={`Shower Regrouting & Grout Repair in ${suburbName}`}
        heroSubtitle={`Professional shower regrouting, grout repair and leaking shower services in ${suburbName}, Melbourne. GROUTIX restores wet areas without unnecessary tile removal and backs full shower regrouting with a 10-year waterproof warranty.`}
        serviceAreaText={serviceAreaText}
        serviceAreaMapImage="/img21.jpeg"
        heroImage="/img20.jpeg"
        suburbGroups={melbourneSuburbs}
        parentSlug="melbourne"
        reviews={reviews}
        rating={rating}
        googleMapsApiKey={apiKey}
        locationExplanation={explanation}
      />
      <Footer />
    </>
  );
}

