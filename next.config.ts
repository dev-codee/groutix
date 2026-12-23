import type { NextConfig } from "next";
import { CONSOLIDATED_SUBURBS } from "./lib/consolidatedSuburbs";

const nextConfig: NextConfig = {
  // Always send the title, description and canonical inside <head>.
  // By default Next.js streams them into <body> on dynamic pages, and Google
  // ignores a canonical tag that is not in <head>.
  htmlLimitedBots: /.*/,

  async redirects() {
    return [
      // Template suburb pages merged into their area page.
      ...Object.entries(CONSOLIDATED_SUBURBS).map(([source, destination]) => ({
        source,
        destination,
        permanent: true,
      })),

      // =============================================================
      // 1. Specific Location Aliases
      // =============================================================

      {
        source: "/locations/melbourne/st-kilda-east",
        destination: "/locations/melbourne/st-kilda",
        permanent: true,
      },
      {
        source: "/locations/melbourne/st-kilda-west",
        destination: "/locations/melbourne/st-kilda",
        permanent: true,
      },
      {
        source: "/locations/melbourne/brighton-east",
        destination: "/locations/melbourne/brighton",
        permanent: true,
      },
      {
        source: "/locations/melbourne/hampton-east",
        destination: "/locations/melbourne/hampton",
        permanent: true,
      },
      {
        source: "/locations/melbourne/sandringham",
        destination: "/locations/melbourne/brighton",
        permanent: true,
      },
      {
        source: "/locations/melbourne/black-rock",
        destination: "/locations/melbourne/brighton",
        permanent: true,
      },
      {
        source: "/locations/melbourne/beaumaris",
        destination: "/locations/melbourne/brighton",
        permanent: true,
      },
      {
        source: "/locations/melbourne/highett",
        destination: "/locations/melbourne/brighton",
        permanent: true,
      },
      {
        source: "/locations/melbourne/malvern-east",
        destination: "/locations/melbourne/malvern",
        permanent: true,
      },
      {
        source: "/locations/melbourne/glen-iris",
        destination: "/locations/melbourne/malvern",
        permanent: true,
      },
      {
        source: "/locations/melbourne/prahran",
        destination: "/locations/melbourne/south-yarra",
        permanent: true,
      },

      // =============================================================
      // 2. Regional Location Canonicalisation
      // =============================================================

      {
        source: "/locations/melbourne/berwick",
        destination: "/locations/casey/berwick",
        permanent: true,
      },
      {
        source: "/locations/frankston/berwick",
        destination: "/locations/casey/berwick",
        permanent: true,
      },
      {
        source: "/locations/melbourne/cranbourne",
        destination: "/locations/casey/cranbourne",
        permanent: true,
      },
      {
        source: "/locations/frankston/cranbourne",
        destination: "/locations/casey/cranbourne",
        permanent: true,
      },
      {
        source: "/locations/melbourne/narre-warren",
        destination: "/locations/casey/narre-warren",
        permanent: true,
      },
      {
        source: "/locations/melbourne/hallam",
        destination: "/locations/casey/hallam",
        permanent: true,
      },
      {
        source: "/locations/melbourne/hampton-park",
        destination: "/locations/casey/hampton-park",
        permanent: true,
      },
      {
        source: "/locations/melbourne/pakenham",
        destination: "/locations/casey/pakenham",
        permanent: true,
      },
      {
        source: "/locations/melbourne/seaford",
        destination: "/locations/frankston/seaford",
        permanent: true,
      },
      {
        source: "/locations/melbourne/lilydale",
        destination: "/locations/lilydale",
        permanent: true,
      },
      {
        source: "/locations/melbourne/mooroolbark",
        destination: "/locations/lilydale/mooroolbark",
        permanent: true,
      },
      {
        source: "/locations/melbourne/mount-evelyn",
        destination: "/locations/lilydale/mount-evelyn",
        permanent: true,
      },
      {
        source: "/locations/melbourne/frankston",
        destination: "/locations/frankston",
        permanent: true,
      },
      {
        source: "/locations/geelong/geelong",
        destination: "/locations/geelong",
        permanent: true,
      },

      // =============================================================
      // 3. General Page Aliases
      // =============================================================

      {
        source: "/contact-us",
        destination: "/contact",
        permanent: true,
      },
      {
        source: "/about-us",
        destination: "/about",
        permanent: true,
      },
      {
        source: "/faqs",
        destination: "/faq",
        permanent: true,
      },
      {
        source: "/faq-s",
        destination: "/faq",
        permanent: true,
      },

      // =============================================================
      // 4. Specific Historical Service URLs
      // =============================================================

      {
        source: "/showers/leak-detection",
        destination: "/leaking-shower-repair",
        permanent: true,
      },
      {
        source: "/showers/leak-repair",
        destination: "/leaking-shower-repair",
        permanent: true,
      },
      {
        source: "/showers/repair",
        destination: "/leaking-shower-repair",
        permanent: true,
      },
      {
        source: "/showers/base",
        destination: "/shower-base-repair",
        permanent: true,
      },
      {
        source: "/leak-detection/showers",
        destination: "/leaking-shower-repair",
        permanent: true,
      },
      {
        source: "/leak-detection/balconies",
        destination: "/balcony-leak-repairs",
        permanent: true,
      },
      {
        source: "/cracked-grout-or-a-leaking-shower",
        destination: "/leaking-shower-repair",
        permanent: true,
      },
      {
        source: "/leak-detection/balcony",
        destination: "/balcony-leak-repairs",
        permanent: true,
      },
      {
        source: "/balconies/leak-detection",
        destination: "/balcony-leak-repairs",
        permanent: true,
      },
      {
        source: "/balconies/repair",
        destination: "/balcony-leak-repairs",
        permanent: true,
      },
      {
        source: "/bathroom-renovations/shower-renovations",
        destination: "/shower-regrouting",
        permanent: true,
      },
      {
        source: "/bathroom-renovations/regrouting",
        destination: "/shower-regrouting",
        permanent: true,
      },
      {
        source: "/regrouting/bathroom",
        destination: "/shower-regrouting",
        permanent: true,
      },
      {
        source: "/regrouting/shower",
        destination: "/shower-regrouting",
        permanent: true,
      },
      {
        source: "/regrouting/tile",
        destination: "/tile-regrouting",
        permanent: true,
      },

      // Specific balcony redirect must precede the regrouting wildcard.
      {
        source: "/regrouting/balconies",
        destination: "/balcony-regrouting",
        permanent: true,
      },

      // =============================================================
      // 5. Legacy Service Category Redirects
      // =============================================================

      {
        source: "/showers",
        destination: "/shower-regrouting",
        permanent: true,
      },
      {
        source: "/showers/:path*",
        destination: "/shower-regrouting",
        permanent: true,
      },
      {
        source: "/leak-detection",
        destination: "/leaking-shower-repair",
        permanent: true,
      },
      {
        source: "/leak-detection/:path*",
        destination: "/leaking-shower-repair",
        permanent: true,
      },
      {
        source: "/balconies",
        destination: "/balcony-leak-repairs",
        permanent: true,
      },
      {
        source: "/balconies/:path*",
        destination: "/balcony-leak-repairs",
        permanent: true,
      },
      {
        source: "/bathroom-renovations",
        destination: "/shower-regrouting",
        permanent: true,
      },
      {
        source: "/bathroom-renovations/:path*",
        destination: "/shower-regrouting",
        permanent: true,
      },
      {
        source: "/regrouting",
        destination: "/tile-regrouting",
        permanent: true,
      },
      {
        source: "/regrouting/:path*",
        destination: "/tile-regrouting",
        permanent: true,
      },
      {
        source: "/silicone",
        destination: "/silicone-recaulking",
        permanent: true,
      },
      {
        source: "/silicone/:path*",
        destination: "/silicone-recaulking",
        permanent: true,
      },
      {
        source: "/recaulking",
        destination: "/silicone-recaulking",
        permanent: true,
      },
      {
        source: "/recaulking/:path*",
        destination: "/silicone-recaulking",
        permanent: true,
      },
      {
        source: "/epoxy",
        destination: "/epoxy-grout",
        permanent: true,
      },
      {
        source: "/epoxy-grouting",
        destination: "/epoxy-grout",
        permanent: true,
      },
      {
        source: "/epoxy/:path*",
        destination: "/epoxy-grout",
        permanent: true,
      },
      {
        source: "/small-tiling",
        destination: "/small-tiling-jobs",
        permanent: true,
      },
      {
        source: "/tiling",
        destination: "/small-tiling-jobs",
        permanent: true,
      },
      {
        source: "/tiling-repairs",
        destination: "/small-tiling-jobs",
        permanent: true,
      },
      {
        source: "/tiling/:path*",
        destination: "/small-tiling-jobs",
        permanent: true,
      },
      {
        source: "/real-estate",
        destination: "/real-estate-property-services",
        permanent: true,
      },
      {
        source: "/real-estate-strata",
        destination: "/real-estate-property-services",
        permanent: true,
      },
      {
        source: "/real-estate/:path*",
        destination: "/real-estate-property-services",
        permanent: true,
      },

      // =============================================================
      // 6. Retained Legacy WordPress Archive Redirects
      // Pending historical backlink and relevance review.
      // =============================================================

      {
        source: "/author/:slug*",
        destination: "/about",
        permanent: true,
      },
      {
        source: "/user/:slug*",
        destination: "/about",
        permanent: true,
      },
      {
        source: "/category/:path*",
        destination: "/services",
        permanent: true,
      },
      {
        source: "/categories/:path*",
        destination: "/services",
        permanent: true,
      },
      {
        source: "/tag/:path*",
        destination: "/services",
        permanent: true,
      },
      {
        source: "/tags/:path*",
        destination: "/services",
        permanent: true,
      },
      {
        source: "/blog/:path*",
        destination: "/services",
        permanent: true,
      },
      {
        source: "/posts/:path*",
        destination: "/services",
        permanent: true,
      },
      {
        source: "/wp-content/:path*",
        destination: "/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
