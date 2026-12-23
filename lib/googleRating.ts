// Formatting helpers for the live Google rating (works on server and client).
// The rating itself is fetched once a day in lib/reviews.ts (getBusinessRating)
// and shared with every page through the root layout.

/** 310 → "310". The exact number shown on the Google Business Profile, with no "+". */
export function formatReviewCount(count: number): string {
  return `${Math.max(0, Math.floor(count)).toLocaleString("en-AU")}`;
}

/** 5 → "5.0", 4.86 → "4.9" */
export function formatRating(value: number): string {
  return value.toFixed(1);
}

/** "5.0 from 310 reviews", for meta descriptions and page copy. */
export function ratingSummary(rating: { value: number; count: number }, label = "reviews"): string {
  return `${formatRating(rating.value)} from ${formatReviewCount(rating.count)} ${label}`;
}
