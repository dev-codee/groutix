import { WEBSITE_INSPECTIONS_PAUSED } from "@/lib/websiteQuoteIntake";

// Button and card wording that follows the inspection switch in
// lib/websiteQuoteIntake.ts. While inspections are paused the pages offer a free
// quote. When the switch is set back to false, the inspection wording returns.
export const INSPECTIONS_PAUSED = WEBSITE_INSPECTIONS_PAUSED;
export const INSPECTION_CTA = WEBSITE_INSPECTIONS_PAUSED ? "Get a Free Quote" : "Book a Free Inspection";
export const INSPECTION_CARD_TITLE = WEBSITE_INSPECTIONS_PAUSED ? "Free Quotes" : "Free Inspections";
