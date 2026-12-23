import type { Metadata } from "next";

// Old layout kept in components/HomePage.tsx;
// swap the import back to roll back.
import HomePageV2 from "@/components/HomePageV2";
import { getReviews, getBusinessRating } from "@/lib/reviews";
import { formatRating, formatReviewCount } from "@/lib/googleRating";

export async function generateMetadata(): Promise<Metadata> {
  const rating = await getBusinessRating();
  return {
    title: {
      absolute: "Shower Regrouting Melbourne | Epoxy Grout Repair | Groutix",
    },

    description:
      `Leaking shower? We regrout and reseal showers, balconies and tiles across Melbourne with waterproof epoxy. ${formatRating(rating.value)} stars from ${formatReviewCount(rating.count)} reviews, 10 year warranty. Free quote.`,

    alternates: {
      canonical: "/",
    },
  };
}

export default async function Home() {
  const [reviews, rating] = await Promise.all([
    getReviews(5),
    getBusinessRating(),
  ]);

  return (
    <HomePageV2
      reviews={reviews}
      rating={rating}
    />
  );
}
