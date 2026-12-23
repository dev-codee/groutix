import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import Script from "next/script";
import "./globals.css";

import {
  SITE_URL,
  OG_SHARE_IMAGE,
  localBusinessJsonLd,
} from "@/lib/seo";

import { getBusinessRating } from "@/lib/reviews";
import {
  formatRating,
  formatReviewCount,
} from "@/lib/googleRating";

import { getSiteContent } from "@/lib/siteContentServer";
import { SiteContentProvider } from "@/components/SiteContentProvider";
import SupportChatWidget from "@/components/SupportChatWidget";
import AnalyticsEvents from "@/components/AnalyticsEvents";
import QuoteModal from "@/components/QuoteModal";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
  display: "swap",
});

const TITLE_DEFAULT =
  "Shower Regrouting & Balcony Leak Repair Melbourne | Groutix";

// Default description uses live Google rating and review count.
const describe = (rating: {
  value: number;
  count: number;
}) =>
  `Shower regrouting & balcony leak repair in Melbourne, fix leaking showers without costly retiling. 10-year warranty, ${formatRating(rating.value)}-star rated, ${formatReviewCount(rating.count)} reviews. Free quote today.`;

export async function generateMetadata(): Promise<Metadata> {
  const DESCRIPTION = describe(await getBusinessRating());

  return {
    metadataBase: new URL(SITE_URL),

    title: {
      default: TITLE_DEFAULT,
      template: "%s | Groutix",
    },

    description: DESCRIPTION,

    keywords: [
      "shower regrouting near me",
      "grout repairs near me",
      "grout repair melbourne",
      "regrouting shower",
      "shower repairs melbourne",
      "bathroom grout repair",
      "shower regrouting melbourne",
      "groutix reviews",
      "balcony regrouting melbourne",
      "shower regrouting",
      "leaking shower repair",
      "tile resealing",
      "grout repair Australia",
      "shower sealing",
      "regrout shower",
      "balcony leak repair",
    ],

    applicationName: "Groutix",
    authors: [{ name: "Groutix" }],
    creator: "Groutix",
    publisher: "Groutix",

    // Canonical URLs are defined by individual page metadata.
    // Do not set a global homepage canonical here.

    icons: {
      icon: "/icon.jpeg?v=3",
      shortcut: "/icon.jpeg?v=3",
      apple: "/icon.jpeg?v=3",
    },

    openGraph: {
      type: "website",
      siteName: "Groutix",
      title: TITLE_DEFAULT,
      description: DESCRIPTION,
      url: SITE_URL,
      locale: "en_AU",
      images: [
        {
          url: OG_SHARE_IMAGE,
          width: 1920,
          height: 1440,
          alt: "Groutix shower regrouting and grout repair services",
        },
      ],
    },

    twitter: {
      card: "summary_large_image",
      title: TITLE_DEFAULT,
      description: DESCRIPTION,
      images: [OG_SHARE_IMAGE],
    },

    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },

    formatDetection: {
      telephone: true,
      address: true,
      email: true,
    },

    category: "Home Services",
  };
}

// Rebuild static pages every 6 hours so the review count follows Google.
export const revalidate = 21600;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [rating, content] = await Promise.all([
    getBusinessRating(),
    getSiteContent(),
  ]);

  return (
    <html
      lang="en-AU"
      className={`${roboto.className} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">

        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-GT047SQJNS"
          strategy="afterInteractive"
        />

        <Script
          id="google-analytics"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());

              // Private journey links must not be recorded by analytics.
              if (!window.location.pathname.startsWith('/track/')) {
                gtag('config', 'G-GT047SQJNS');
              }
            `,
          }}
        />

        <Script
          id="product-review-settings"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.__productReviewSettings = {
                brandId: '426b71b0-46c5-5604-b737-26602f0dbf10'
              };
            `,
          }}
        />

        <Script
          src="https://cdn.productreview.com.au/assets/widgets/loader.js"
          strategy="afterInteractive"
        />

        {/* Site-wide LocalBusiness structured data */}
        <script
          id="local-business-jsonld"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              localBusinessJsonLd(
                rating,
                content.business
              )
            ).replace(/</g, "\\u003c"),
          }}
        />

        {/* Live Google rating overrides the stored rating. */}
        <SiteContentProvider
          content={{
            ...content,
            business: {
              ...content.business,
              rating,
            },
          }}
        >
          {children}

          <SupportChatWidget />
          <AnalyticsEvents />
          <QuoteModal />

        </SiteContentProvider>

      </body>
    </html>
  );
}
