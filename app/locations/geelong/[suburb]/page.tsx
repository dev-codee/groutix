import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GEELONG_SUBURB_SLUGS } from "@/lib/locationRoutes";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CityPageClient from "@/app/locations/CityPageClient";
import type { SuburbGroup } from "@/app/locations/CityPageClient";
import WhittingtonPage from "@/components/WhittingtonPage";
import DrumcondraPage from "@/components/DrumcondraPage";
import AnakiePage from "@/components/AnakiePage";
import LornePage from "@/components/LornePage";
import BreakwaterPage from "@/components/BreakwaterPage";
import NewtownPage from "@/components/NewtownPage";
import ThomsonPage from "@/components/ThomsonPage";
import AngleseaPage from "@/components/AngleseaPage";
import LeopoldPage from "@/components/LeopoldPage";
import CorioPage from "@/components/CorioPage";
import SouthGeelongPage from "@/components/SouthGeelongPage";
import HightonPage from "@/components/HightonPage";
import { getReviews, getBusinessRating } from "@/lib/reviews";

// Helper to format suburb slug to readable name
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
  if (!(GEELONG_SUBURB_SLUGS as readonly string[]).includes(suburb)) notFound();
  if (suburb === "lorne") {
    const rating = await getBusinessRating();
    const reviewsText = `${rating.value.toFixed(1)} stars from ${rating.count}+ reviews`;
    return {
      title: "Shower & Balcony Regrouting Lorne | Free Quote",
      description: `Shower, bathroom and balcony regrouting in Lorne, Anglesea and Aireys Inlet. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
      alternates: { canonical: "/locations/geelong/lorne" },
      openGraph: {
        title: "Regrouting in Lorne | Groutix",
        description: `Shower, bathroom and balcony regrouting in Lorne, Anglesea and Aireys Inlet. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
        url: "/locations/geelong/lorne",
        type: "website",
      },
      robots: "index, follow",
    };
  }
  if (suburb === "breakwater") {
    const rating = await getBusinessRating();
    const reviewsText = `${rating.value.toFixed(1)} stars from ${rating.count}+ reviews`;
    return {
      title: "Shower & Balcony Regrouting Breakwater | Free Quote",
      description: `Shower, bathroom and balcony regrouting in Breakwater, South Geelong and East Geelong. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
      alternates: { canonical: "/locations/geelong/breakwater" },
      openGraph: {
        title: "Regrouting in Breakwater | Groutix",
        description: `Shower, bathroom and balcony regrouting in Breakwater, South Geelong and East Geelong. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
        url: "/locations/geelong/breakwater",
        type: "website",
      },
      robots: "index, follow",
    };
  }
  if (suburb === "newtown") {
    const rating = await getBusinessRating();
    const reviewsText = `${rating.value.toFixed(1)} stars from ${rating.count}+ reviews`;
    return {
      title: "Shower & Balcony Regrouting Newtown | Free Quote",
      description: `Shower, bathroom and balcony regrouting in Newtown, Chilwell and Geelong West. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
      alternates: { canonical: "/locations/geelong/newtown" },
      openGraph: {
        title: "Regrouting in Newtown | Groutix",
        description: `Shower, bathroom and balcony regrouting in Newtown, Chilwell and Geelong West. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
        url: "/locations/geelong/newtown",
        type: "website",
      },
      robots: "index, follow",
    };
  }
  if (suburb === "thomson") {
    const rating = await getBusinessRating();
    const reviewsText = `${rating.value.toFixed(1)} stars from ${rating.count}+ reviews`;
    return {
      title: "Shower & Balcony Regrouting Thomson | Free Quote",
      description: `Shower, bathroom and balcony regrouting in Thomson, East Geelong and Breakwater. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
      alternates: { canonical: "/locations/geelong/thomson" },
      openGraph: {
        title: "Regrouting in Thomson | Groutix",
        description: `Shower, bathroom and balcony regrouting in Thomson, East Geelong and Breakwater. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
        url: "/locations/geelong/thomson",
        type: "website",
      },
      robots: "index, follow",
    };
  }
  if (suburb === "anglesea") {
    const rating = await getBusinessRating();
    const reviewsText = `${rating.value.toFixed(1)} stars from ${rating.count}+ reviews`;
    return {
      title: "Shower & Balcony Regrouting Anglesea | Free Quote",
      description: `Shower, bathroom and balcony regrouting in Anglesea, Aireys Inlet and Fairhaven. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
      alternates: { canonical: "/locations/geelong/anglesea" },
      openGraph: {
        title: "Regrouting in Anglesea | Groutix",
        description: `Shower, bathroom and balcony regrouting in Anglesea, Aireys Inlet and Fairhaven. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
        url: "/locations/geelong/anglesea",
        type: "website",
      },
      robots: "index, follow",
    };
  }
  if (suburb === "leopold") {
    const rating = await getBusinessRating();
    const reviewsText = `${rating.value.toFixed(1)} stars from ${rating.count}+ reviews`;
    return {
      title: "Shower & Balcony Regrouting Leopold | Free Quote",
      description: `Shower, bathroom and balcony regrouting in Leopold, Ocean Grove and Barwon Heads. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
      alternates: { canonical: "/locations/geelong/leopold" },
      openGraph: {
        title: "Regrouting in Leopold | Groutix",
        description: `Shower, bathroom and balcony regrouting in Leopold, Ocean Grove and Barwon Heads. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
        url: "/locations/geelong/leopold",
        type: "website",
      },
      robots: "index, follow",
    };
  }
  if (suburb === "corio") {
    const rating = await getBusinessRating();
    const reviewsText = `${rating.value.toFixed(1)} stars from ${rating.count}+ reviews`;
    return {
      title: "Shower & Balcony Regrouting Corio | Free Quote",
      description: `Shower, bathroom and balcony regrouting in Corio, Norlane and North Geelong. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
      alternates: { canonical: "/locations/geelong/corio" },
      openGraph: {
        title: "Regrouting in Corio | Groutix",
        description: `Shower, bathroom and balcony regrouting in Corio, Norlane and North Geelong. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
        url: "/locations/geelong/corio",
        type: "website",
      },
      robots: "index, follow",
    };
  }
  if (suburb === "south-geelong") {
    const rating = await getBusinessRating();
    const reviewsText = `${rating.value.toFixed(1)} stars from ${rating.count}+ reviews`;
    return {
      title: "Shower & Balcony Regrouting South Geelong | Free Quote",
      description: `Shower, bathroom and balcony regrouting in South Geelong, Breakwater and Belmont. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
      alternates: { canonical: "/locations/geelong/south-geelong" },
      openGraph: {
        title: "Regrouting in South Geelong | Groutix",
        description: `Shower, bathroom and balcony regrouting in South Geelong, Breakwater and Belmont. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
        url: "/locations/geelong/south-geelong",
        type: "website",
      },
      robots: "index, follow",
    };
  }
  if (suburb === "highton") {
    const rating = await getBusinessRating();
    const reviewsText = `${rating.value.toFixed(1)} stars from ${rating.count}+ reviews`;
    return {
      title: "Shower & Balcony Regrouting Highton | Free Quote",
      description: `Shower, bathroom and balcony regrouting in Highton, Belmont and Grovedale. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
      alternates: { canonical: "/locations/geelong/highton" },
      openGraph: {
        title: "Regrouting in Highton | Groutix",
        description: `Shower, bathroom and balcony regrouting in Highton, Belmont and Grovedale. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
        url: "/locations/geelong/highton",
        type: "website",
      },
      robots: "index, follow",
    };
  }
  if (suburb === "anakie") {
    const rating = await getBusinessRating();
    const reviewsText = `${rating.value.toFixed(1)} stars from ${rating.count}+ reviews`;
    return {
      title: "Shower & Balcony Regrouting Anakie | Free Quote",
      description: `Shower, bathroom and balcony regrouting in Anakie, Staughton Vale and Lara. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
      alternates: { canonical: "/locations/geelong/anakie" },
      openGraph: {
        title: "Regrouting in Anakie | Groutix",
        description: `Shower, bathroom and balcony regrouting in Anakie, Staughton Vale and Lara. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
        url: "/locations/geelong/anakie",
        type: "website",
      },
      robots: "index, follow",
    };
  }
  if (suburb === "drumcondra") {
    const rating = await getBusinessRating();
    const reviewsText = `${rating.value.toFixed(1)} stars from ${rating.count}+ reviews`;
    return {
      title: "Shower & Balcony Regrouting Drumcondra | Free Quote",
      description: `Shower, bathroom and balcony regrouting in Drumcondra, Geelong West and North Geelong. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
      alternates: { canonical: "/locations/geelong/drumcondra" },
      openGraph: {
        title: "Regrouting in Drumcondra | Groutix",
        description: `Shower, bathroom and balcony regrouting in Drumcondra, Geelong West and North Geelong. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
        url: "/locations/geelong/drumcondra",
        type: "website",
      },
      robots: "index, follow",
    };
  }
  if (suburb === "whittington") {
    const rating = await getBusinessRating();
    const reviewsText = `${rating.value.toFixed(1)} stars from ${rating.count}+ reviews`;
    return {
      title: "Shower & Balcony Regrouting Whittington | Free Quote",
      description: `Shower, bathroom and balcony regrouting in Whittington, Newcomb and St Albans Park. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
      alternates: { canonical: "/locations/geelong/whittington" },
      openGraph: {
        title: "Regrouting in Whittington | Groutix",
        description: `Shower, bathroom and balcony regrouting in Whittington, Newcomb and St Albans Park. No tile removal, 10 year waterproof warranty, ${reviewsText}. Free quote.`,
        url: "/locations/geelong/whittington",
        type: "website",
      },
      robots: "index, follow",
    };
  }
  const name = formatSuburbName(suburb);
  return {
    title: `Shower Regrouting ${name} | Geelong`,
    description: `Specialist shower regrouting, grout repair and leaking shower services in ${name}, Geelong. Professional wet-area repairs backed by a 10-year waterproof warranty.`,
    alternates: { canonical: `/locations/geelong/${suburb}` },
    openGraph: {
      title: `Shower Regrouting ${name} | Geelong | Groutix`,
      description: `Local shower regrouting, grout repair and leaking shower solutions in ${name}, Geelong. Free quotes and specialist workmanship.`,
      url: `/locations/geelong/${suburb}`,
      type: "website",
    },
  };
}

const geelongSuburbs: SuburbGroup[] = [
  {
    title: "Central Geelong & Inner Suburbs",
    suburbs: [
      "Geelong", "Geelong West", "South Geelong", "Newtown",
      "Drumcondra", "Manifold Heights", "Herne Hill",
    ],
  },
  {
    title: "East Geelong",
    suburbs: [
      "Belmont", "East Geelong", "Grovedale", "Highton",
      "Marshall", "Wandana Heights", "Waurn Ponds", "Fyansford",
    ],
  },
  {
    title: "North Geelong",
    suburbs: [
      "Bell Park", "Bell Post Hill", "Corio", "Norlane",
      "North Geelong", "North Shore",
    ],
  },
  {
    title: "Outer North",
    suburbs: [
      "Anakie", "Lara", "Lovely Banks", "Lovely Banks", "Wallington",
    ],
  },
  {
    title: "South Geelong",
    suburbs: [
      "Breakwater", "Hamlyn Heights", "Newcomb",
      "St Albans Park", "Thomson", "Whittington",
    ],
  },
  {
    title: "Surf Coast",
    suburbs: [
      "Aireys Inlet", "Anglesea", "Fairhaven", "Jan Juc",
      "Lorne", "Torquay",
    ],
  },
  {
    title: "Bellarine Peninsula",
    suburbs: [
      "Barwon Heads", "Clifton Springs", "Drysdale", "Indented Head",
      "Leopold", "Ocean Grove", "Point Lonsdale", "Portarlington",
      "Queenscliff", "St Leonards",
    ],
  },
];

function getSuburbExplanation(suburb: string): string {
  return `${suburb} combines coastal or regional living with a wide mix of established homes, renovated bathrooms and newer developments. Over time, those wet areas can suffer from cracked grout, tired silicone and moisture-related wear that affects both appearance and waterproof performance.

In ${suburb}, daily use, seasonal changes and coastal conditions can speed up grout deterioration and shower seal failure. When moisture gets behind tiled surfaces, small grout issues can quickly turn into bigger repair work if they are ignored.

GROUTIX provides specialist grout repair, shower regrouting, leaking shower repair and silicone replacement across ${suburb}. We restore tiled wet areas without unnecessary demolition, with full shower regrouting work backed by a 10-year waterproof warranty.`;
}

export default async function GeelongSuburbPage({ params }: Props) {
  const { suburb } = await params;
  if (!(GEELONG_SUBURB_SLUGS as readonly string[]).includes(suburb)) notFound();
  const suburbName = formatSuburbName(suburb);
  if (suburb === "whittington") {
    const [wReviews, wRating] = await Promise.all([getReviews(4), getBusinessRating()]);
    return <WhittingtonPage reviews={wReviews} rating={wRating} />;
  }
  if (suburb === "drumcondra") {
    const [dReviews, dRating] = await Promise.all([getReviews(4), getBusinessRating()]);
    return <DrumcondraPage reviews={dReviews} rating={dRating} />;
  }
  if (suburb === "anakie") {
    const [aReviews, aRating] = await Promise.all([getReviews(4), getBusinessRating()]);
    return <AnakiePage reviews={aReviews} rating={aRating} />;
  }
  if (suburb === "lorne") {
    const [lReviews, lRating] = await Promise.all([getReviews(4), getBusinessRating()]);
    return <LornePage reviews={lReviews} rating={lRating} />;
  }
  if (suburb === "breakwater") {
    const [bReviews, bRating] = await Promise.all([getReviews(4), getBusinessRating()]);
    return <BreakwaterPage reviews={bReviews} rating={bRating} />;
  }
  if (suburb === "newtown") {
    const [nReviews, nRating] = await Promise.all([getReviews(4), getBusinessRating()]);
    return <NewtownPage reviews={nReviews} rating={nRating} />;
  }
  if (suburb === "thomson") {
    const [tReviews, tRating] = await Promise.all([getReviews(4), getBusinessRating()]);
    return <ThomsonPage reviews={tReviews} rating={tRating} />;
  }
  if (suburb === "anglesea") {
    const [angReviews, angRating] = await Promise.all([getReviews(4), getBusinessRating()]);
    return <AngleseaPage reviews={angReviews} rating={angRating} />;
  }
  if (suburb === "leopold") {
    const [leoReviews, leoRating] = await Promise.all([getReviews(4), getBusinessRating()]);
    return <LeopoldPage reviews={leoReviews} rating={leoRating} />;
  }
  if (suburb === "corio") {
    const [coReviews, coRating] = await Promise.all([getReviews(4), getBusinessRating()]);
    return <CorioPage reviews={coReviews} rating={coRating} />;
  }
  if (suburb === "south-geelong") {
    const [sgReviews, sgRating] = await Promise.all([getReviews(4), getBusinessRating()]);
    return <SouthGeelongPage reviews={sgReviews} rating={sgRating} />;
  }
  if (suburb === "highton") {
    const [hiReviews, hiRating] = await Promise.all([getReviews(4), getBusinessRating()]);
    return <HightonPage reviews={hiReviews} rating={hiRating} />;
  }
  const [reviews, rating] = await Promise.all([getReviews(4), getBusinessRating()]);
  const apiKey = process.env.GOOGLE_PLACES_API_KEY || "";
  const explanation = getSuburbExplanation(suburbName);

  const serviceAreaText = `GROUTIX provides shower regrouting, grout repair, silicone replacement and leaking shower repairs across ${suburbName} and the greater Geelong region. We repair failed wet-area surfaces without pushing you toward full bathroom demolition.

Homes in ${suburbName} often deal with cracked grout, worn silicone and hidden shower moisture issues caused by age, daily use and coastal exposure. Fixing these defects early helps protect the tiled surface and the substrate underneath.

Our specialist team delivers practical repairs using quality materials and a process designed for long-term performance. Full shower regrouting work is backed by a 10-year waterproof warranty.`;

  return (
    <>
      <Navbar />
      <CityPageClient
        cityName={suburbName}
        heroHeading={`Shower Regrouting & Grout Repair in ${suburbName}`}
        heroSubtitle={`Professional shower regrouting, grout repair and leaking shower services in ${suburbName}, Geelong. GROUTIX restores wet areas without unnecessary tile removal and backs full shower regrouting with a 10-year waterproof warranty.`}
        serviceAreaText={serviceAreaText}
        serviceAreaMapImage="/img46.webp"
        heroImage="/img47.jpg"
        suburbGroups={geelongSuburbs}
        parentSlug="geelong"
        reviews={reviews}
        rating={rating}
        googleMapsApiKey={apiKey}
        locationExplanation={explanation}
      />
      <Footer />
    </>
  );
}

