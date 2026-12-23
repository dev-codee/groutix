"use client";

// "Home / Services / Shower Regrouting" trail at the top of the footer. It links
// every service, area and guide page back up to its section, from one place.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCATION_REGIONS, formatLocationName } from "@/lib/locationRoutes";
import { SERVICE_SLUGS, abs } from "@/lib/seo";

type Crumb = { name: string; href: string };

const SERVICE_NAMES: Record<string, string> = {
  "leaking-shower-repair": "Leaking Shower Repair",
  "balcony-leak-repairs": "Balcony Leak Repairs",
  "silicone-recaulking": "Silicone and Recaulking",
  "real-estate-property-services": "Property Managers",
};

const GUIDE_NAMES: Record<string, string> = {
  "shower-still-leaking-after-regrouting": "Shower still leaking after regrouting",
  "shower-leaking-into-ceiling-below": "Shower leaking into the ceiling below",
  "shower-sealing-resealing-or-regrouting": "Shower sealing, resealing or regrouting",
};

function getTrail(pathname: string): Crumb[] | null {
  const [section, region, suburb, ...rest] = pathname.split("/").filter(Boolean);
  if (!section || rest.length) return null;

  if (section === "locations" && region) {
    const regionName = LOCATION_REGIONS.find((r) => r.slug === region)?.name;
    if (!regionName) return null;
    const trail = [
      { name: "Service areas", href: "/locations" },
      { name: regionName, href: `/locations/${region}` },
    ];
    return suburb ? [...trail, { name: formatLocationName(suburb), href: pathname }] : trail;
  }

  if (section === "guides" && region && !suburb) {
    return [{ name: "Guides", href: "/guides" }, { name: GUIDE_NAMES[region] ?? formatLocationName(region), href: pathname }];
  }

  if (!region && (SERVICE_SLUGS as readonly string[]).includes(section)) {
    return [{ name: "Services", href: "/services" }, { name: SERVICE_NAMES[section] ?? formatLocationName(section), href: pathname }];
  }

  return null;
}

export default function PageTrail() {
  const pathname = usePathname() ?? "/";
  const trail = getTrail(pathname);
  if (!trail) return null;

  const crumbs = [{ name: "Home", href: "/" }, ...trail];
  // Area and guide pages with their own breadcrumb schema keep it. Services had none.
  const isService = trail[0].href === "/services";

  return (
    <nav aria-label="Breadcrumb" className="mb-10 border-b border-white/10 pb-5 text-sm text-white/75">
      {isService && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.href) })),
            }),
          }}
        />
      )}
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {crumbs.map((c, i) => (
          <li key={c.href} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {i === crumbs.length - 1 ? (
              <span aria-current="page" className="font-semibold text-white">{c.name}</span>
            ) : (
              <Link href={c.href} className="transition-colors hover:text-white hover:underline">{c.name}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
