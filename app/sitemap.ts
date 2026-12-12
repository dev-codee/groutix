import type { MetadataRoute } from "next";

import {
  SITE_URL,
  STATIC_ROUTES,
  SERVICE_SLUGS,
} from "@/lib/seo";

import { LOCATION_ROUTES } from "@/lib/locationRoutes";
import { GUIDES } from "@/lib/guidesContent";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    ...STATIC_ROUTES,

    ...SERVICE_SLUGS.map(
      (slug) => `/${slug}`
    ),

    ...LOCATION_ROUTES,

    "/guides",

    ...GUIDES.map(
      (guide) => `/guides/${guide.slug}`
    ),
  ];

  const urls = [
    ...new Set(
      routes.map((route) => {
        const path =
          route === "/"
            ? "/"
            : route.replace(/\/+$/, "");

        return `${SITE_URL}${path}`;
      })
    ),
  ];

  return urls.map((url) => ({
    url,
  }));
}
