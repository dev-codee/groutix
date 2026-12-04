/* WyndhamValePage — Melbourne west programme continuation (2026-12-04).
   /locations/melbourne/wyndham-vale.
   GATE: "wyndham-vale" IS in lib/locationRoutes.ts — no fix needed.
   Link targets all gated: tarneit, werribee, hoppers-crossing.
   manor-lakes and mambourin are NOT gated — Manor Lakes is named
   only as the suburb's own northern pocket, never linked.
   GSC baseline (Nov 2026): 157 impressions / avg position 31.9
   on the generic page — the largest remaining Melbourne west page.
   Primary keyword: shower regrouting wyndham vale.
   Secondary: tile regrouting wyndham vale, grout repair
   wyndham vale, leaking shower repair wyndham vale,
   balcony regrouting wyndham vale.
   NOT targeted: werribee head terms (its own page), tarneit
   terms (its own custom page), shower regrouting melbourne
   (homepage).
   Local entities: postcode 3024, City of Wyndham, Ballan Road,
   Wyndham Vale station, Manor Lakes, Werribee River,
   Lollipop Creek. Core angle: a growth corridor suburb built
   in estate waves from the 2000s — the first wave homes are now
   15 to 20 years old and their builder standard cement grout is
   failing as a set, street by street, in hard working family
   bathrooms. Signature section: built fast, grouted basic.
   Leopold (Geelong) took brand new homes; this page takes the
   first wave estates at 15 plus years, so they do not overlap.
   PATTERN: deliberately DIFFERENT again, per Edeel's instruction
   of 24 Nov 2026. Order: hero, local intro, shower, signature
   estate grout section, image band, leaking, Real Work, floors,
   balconies and alfrescos, areas, mid CTA, why, cost, services
   strip, FAQ, final CTA. No full width balcony band.
   Images: ALL already live in public/ — no uploads in this pack.
   Sliders use the latest before/after pairs built 19–20 Nov 2026,
   per Edeel. Rating fully dynamic via useGoogleRating() (301 reviews).
   No invented jobs, reviews or locations. The only price figure is
   the $550 to $1,500 range already live in the site cost FAQs,
   mirrored word for word in FAQ 1.
   Route title: "Shower & Balcony Regrouting Wyndham Vale | Free Quote"
   (route file is delivered whole in this pack). */

"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Phone, ChevronDown } from "lucide-react";
import { motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AnimatedSection from "@/components/AnimatedSection";
import HeroContactBadges from "@/components/HeroContactBadges";
import QuoteFormV2 from "@/components/home/QuoteFormV2";
import TrustedMarquee from "@/components/TrustedMarquee";
import { useGoogleRating } from "@/components/useGoogleRating";
import type { Review, BusinessRating } from "@/lib/reviews";

/* ─── FAQ accordion item (matches site pattern) ─── */
function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <li className="list-none">
      <details className="group rounded-sm border border-neutral-200 bg-white open:border-accent/50">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
          <span className="font-semibold text-neutral-900 text-base leading-snug">{q}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-open:rotate-180 group-open:text-accent" />
        </summary>
        <p className="border-t border-neutral-100 px-5 pb-4 pt-3 text-base leading-relaxed text-neutral-600">{a}</p>
      </details>
    </li>
  );
}

/* ─── Before / after drag slider (Ballarat hub pattern) ─── */
function BeforeAfter({ before, after, title }: { before: string; after: string; title: string }) {
  const [pos, setPos] = useState(100);
  const handle = Math.min(96, Math.max(4, pos));
  const layer = (src: string) => (
    <div className="absolute inset-0">
      <Image src={src} alt="" fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover" />
    </div>
  );
  return (
    <figure className="m-0">
      <div className="relative aspect-square select-none overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:aspect-[4/4.2]">
        <div className="absolute inset-0 overflow-hidden" role="img" aria-label={`${title}, before`}>{layer(before)}</div>
        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 0 0 ${pos}%)` }} role="img" aria-label={`${title}, after`}>{layer(after)}</div>
        <span className="pointer-events-none absolute left-3 top-3 rounded bg-black/75 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">Before</span>
        <span className="pointer-events-none absolute right-3 top-3 rounded bg-[#001F97]/90 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">After</span>
        <span className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white shadow-[0_0_6px_rgba(0,0,0,0.35)]" style={{ left: `${handle}%` }} aria-hidden="true" />
        <span className="pointer-events-none absolute top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-lg font-black text-[#001F97] shadow-[0_2px_10px_rgba(0,0,0,0.3)]" style={{ left: `${handle}%` }} aria-hidden="true">↔</span>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label={`Drag to compare before and after: ${title}`}
          className="absolute inset-0 h-full w-full cursor-ew-resize appearance-none bg-transparent opacity-0"
        />
      </div>
      <figcaption className="mt-3 font-bold text-slate-900">{title}</figcaption>
    </figure>
  );
}

const REAL_JOBS = [
  { before: "/leaking-shower-hero-before.webp", after: "/leaking-shower-hero-after.webp", title: "Walk in shower regrouted with epoxy" },
  { before: "/leaking-shower-base-leak-before.webp", after: "/leaking-shower-base-resealed-after.webp", title: "Leaking shower base, sealed at the source" },
  { before: "/balcony-regrouting-before.webp", after: "/balcony-regrouting-after.webp", title: "Balcony joints cut out and renewed" },
];

const FAQS = [
  {
    q: "How much does shower regrouting cost in Wyndham Vale?",
    a: "Most standard single showers cost about $550 to $1,500 to regrout. The price depends on the size of the shower, the tile type and the condition of the grout. Groutix quotes the exact price for free before any work starts, and complete regrouting is backed by a 10 year waterproof warranty.",
  },
  {
    q: "Our house is only about 12 years old. Why is the grout failing already?",
    a: "Because estate homes were grouted to a budget, not for the long term. Production builders used basic cement grout with minimal sealing across whole estates, and under family use it typically tires at 10 to 15 years: staining first, then cracking at the corners, then silicone letting go. It is the grout reaching the end of its design life, not something you did wrong, and it is happening right across the first wave streets at the same time.",
  },
  {
    q: "Can you do the main bathroom and the ensuite in one visit?",
    a: "Yes, and in Wyndham Vale that is the most common booking. Both bathrooms were grouted in the same build, so they fail together, and doing them in one visit means one setup, one curing plan for the house and grout colours matched across both rooms. The laundry and a powder room can usually ride along.",
  },
  {
    q: "Is it worth upgrading to epoxy grout in an estate home?",
    a: "It is the upgrade that ends the cycle. Basic cement grout is what failed, and replacing it like for like restarts the same 10 to 15 year clock. Epoxy is waterproof, never needs resealing, does not stain and comes in a proper range of colours beyond builder grey and white. It costs more on the day and less than regrouting twice.",
  },
  {
    q: "We rent our Wyndham Vale place out. Can this be done between tenants?",
    a: "Yes, and between tenancies is the ideal time. A regrout and reseal is a one visit job in most cases, it lifts the bathrooms for the listing photos, and it closes off the leak risk that turns into a maintenance emergency mid lease. We can quote from photos and work to the vacancy window.",
  },
  {
    q: "How do we manage curing with kids and school mornings?",
    a: "With a plan, easily. Silicone needs 24 hours and epoxy grout needs 4 days to cure fully before heavy use, and with two bathrooms most families simply rotate: one bathroom rests while the other carries the mornings. We sequence the work so the family bathroom is back first, and we agree the order with you before the day.",
  },
  {
    q: "Do you also cover Werribee, Tarneit and Hoppers Crossing?",
    a: "Yes. The same crew covers Wyndham Vale 3024 and works through Werribee and Tarneit, which both have their own pages on this site, and Hoppers Crossing next door. Manor Lakes homes are covered as part of Wyndham Vale itself.",
  },
  {
    q: "Can you regrout just the worst joints, or does the whole shower need doing?",
    a: "We can regrout the joints that have failed, and sometimes that is all a newer home needs. One caution with estate grout: it was all laid in the same week, so the joints that still look fine are usually not far behind the ones that failed. Send a photo and we will tell you honestly whether a part job will hold or whether doing it once, completely, is the better spend.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Service",
      "@id": "https://groutix.com/locations/melbourne/wyndham-vale#service",
      name: "Shower, tile and balcony regrouting in Wyndham Vale",
      serviceType: ["Shower regrouting", "Tile regrouting", "Balcony regrouting", "Leaking shower repair"],
      provider: { "@id": "https://groutix.com/#localbusiness" },
      areaServed: [
        { "@type": "Place", name: "Wyndham Vale VIC 3024" },
      ],
      url: "https://groutix.com/locations/melbourne/wyndham-vale",
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://groutix.com/" },
        { "@type": "ListItem", position: 2, name: "Locations", item: "https://groutix.com/locations" },
        { "@type": "ListItem", position: 3, name: "Melbourne", item: "https://groutix.com/locations/melbourne" },
        { "@type": "ListItem", position: 4, name: "Wyndham Vale", item: "https://groutix.com/locations/melbourne/wyndham-vale" },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function WyndhamValePage({
  reviews,
  rating,
}: {
  reviews: Review[];
  rating: BusinessRating;
}) {
  const gr = useGoogleRating();
  return (
    <>
      <Navbar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <main className="public-page">
        {/* ═════════ 1. HERO — homepage photo hero pattern ═════════ */}
        <section id="quote-form" className="relative scroll-mt-28 overflow-hidden bg-black pb-12 pt-[140px] text-white lg:pb-[72px] lg:pt-[160px]">
          <Image src="/leaking-shower-hero-after.webp" alt="" fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(0,0,0,0.78)_0%,rgba(0,0,0,0.58)_55%,rgba(0,0,0,0.68)_100%)]" />
          <div className="relative mx-auto grid w-full max-w-[1460px] grid-cols-1 items-start gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_520px] lg:gap-12 lg:px-10 xl:grid-cols-[minmax(0,1fr)_540px]">
            <div className="text-center lg:text-left">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[1px] text-[#FBBC04] sm:text-[13px] sm:tracking-[1.5px]">Groutix · Wyndham Vale 3024</p>
              <h1 className="mb-4 text-[clamp(28px,3.4vw,42px)] font-black leading-[1.15] tracking-[-0.01em] [text-wrap:balance]">
                Shower Regrouting in Wyndham Vale: Estate Bathrooms, Sealed for Good
              </h1>
              <p className="mx-auto mb-6 max-w-[560px] text-[15px] leading-relaxed text-white/85 sm:text-base lg:mx-0">
                The first Wyndham Vale estates are now 15 to 20 years old, and their builder standard grout is failing right across the suburb at once. We cut the tired grout and silicone out and rebuild the joints in waterproof epoxy, with no tile removal. A 10 year waterproof warranty on complete shower regrouts. Free quote.
              </p>
              <div className="mb-7 flex flex-wrap justify-center gap-3 lg:justify-start [&>a[href^='tel:']]:hidden md:[&>a[href^='tel:']]:inline-flex">
                <HeroContactBadges rating={rating} />
              </div>
              <div className="flex items-center justify-center gap-3.5 border-t border-white/20 pt-6 text-left lg:justify-start">
                <Image src="/groutix-official-warranty-seal.webp" alt="Groutix 10 Year Waterproof Warranty Guaranteed" width={96} height={92} className="h-[84px] w-[88px] shrink-0 object-contain" />
                <div><b className="block text-lg font-black leading-tight">10 Year Waterproof Warranty</b><span className="text-sm text-white/80">On every complete shower regrout</span></div>
              </div>
            </div>
            <div className="mx-auto w-full max-w-[560px] lg:max-w-none lg:self-start">
              <QuoteFormV2 defaultService="Shower Regrouting" />
            </div>
          </div>
        </section>

        <TrustedMarquee />

        {/* ═════════ 2. LOCAL INTRO — growth corridor estates ═════════ */}
        <AnimatedSection className="bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-[1460px] space-y-10 px-4 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <h2 className="text-3xl font-bold leading-tight text-neutral-900 lg:text-[42px]">
                Regrouting for Wyndham Vale Homes
              </h2>
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                Wyndham Vale grew in estate waves west of Werribee: family homes along Ballan Road, the Manor Lakes pocket to the north, and streets running down towards the Werribee River and Lollipop Creek. The station arrived in 2015 and the suburb filled with young families, most in homes built from the 2000s onwards.
              </p>
            </div>
            <div className="mx-auto max-w-3xl space-y-4">
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                Those first wave homes have now done 15 to 20 years of school mornings, bath times and double showers, and the part of them wearing out fastest is not the tiles. It is the basic cement grout the builders laid, and it is reaching the end of its life across whole streets in the same few years. The good news is the tiles in these homes are modern, large and sound, which makes them ideal for regrouting: replace the joints, keep everything else. You can see exactly how a job runs on{" "}
                <Link href="/our-process" className="font-bold text-accent hover:underline">our process</Link>{" "}
                page.
              </p>
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                Groutix is rated {gr.ratingLabel} from {gr.countLabel} Google reviews across Melbourne and Geelong, and the crew that covers the Wyndham area will be on your Wyndham Vale job.
              </p>
            </div>
            <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { value: "3024", label: "Postcode Covered", sub: "Ballan Road to the river" },
                { value: "2000s Estates", label: "First Wave Homes", sub: "Now 15 to 20 years old" },
                { value: "Family Workload", label: "Main Bathroom Plus Ensuite", sub: "Both in daily use" },
                { value: "10 Year", label: "Waterproof Warranty", sub: "On complete shower regrouts" },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-neutral-200 bg-white px-6 py-8 text-center">
                  <p className="text-2xl font-black text-neutral-900">{s.value}</p>
                  <p className="mt-2 text-sm font-bold text-neutral-900">{s.label}</p>
                  <p className="text-[13px] text-neutral-500">{s.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </AnimatedSection>

        {/* ═════════ 3. SHOWER ═════════ */}
        <AnimatedSection className="bg-[#eef1f8] py-16 lg:py-24">
          <div className="mx-auto max-w-[1460px] space-y-8 px-4 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <h2 className="text-3xl font-bold leading-tight text-neutral-900 lg:text-[42px]">
                Shower Regrouting in Wyndham Vale
              </h2>
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                A shower regrout replaces the grout and the old silicone in one visit, with every tile left exactly where it is. In an estate bathroom it is the difference between a room that looks its age and one that looks new again.
              </p>
            </div>
            <div className="mx-auto max-w-3xl space-y-6">
              <div className="rounded-sm border border-neutral-200 bg-white p-6 sm:p-8">
                <h3 className="mb-4 text-xl font-bold text-neutral-900">What a Groutix Shower Regrout Includes</h3>
                <ol className="space-y-3">
                  {[
                    "Old grout cut out to depth, never smeared over.",
                    "Old silicone stripped out and replaced, never layered over.",
                    "Shower, bathroom, floor and wall grout done together if you want one matching finish.",
                    <>Your choice of cement grout with sealer, or <Link href="/epoxy-grout" className="font-bold text-accent hover:underline">epoxy grout</Link>, the usual pick in estate homes because it ends the resealing cycle the builder grout started.</>,
                  ].map((item, i) => (
                    <li key={i} className="flex gap-3 text-base text-neutral-700">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-black text-white">{i + 1}</span>
                      <span className="pt-0.5">{item}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="text-center">
                <Link
                  href="/shower-regrouting"
                  className="inline-block bg-primary px-6 py-3 text-base font-bold text-white rounded-sm transition-colors hover:bg-primary-hover active:scale-95"
                >
                  See Our Shower Regrouting Process
                </Link>
              </div>
            </div>
          </div>
        </AnimatedSection>

        {/* ═════════ 4. BUILT FAST, GROUTED BASIC — the signature section ═════════ */}
        <AnimatedSection className="bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-[1460px] space-y-10 px-4 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <h2 className="text-3xl font-bold leading-tight text-neutral-900 lg:text-[42px]">
                Built Fast, Grouted Basic: The Estate Grout Pattern
              </h2>
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                Volume builders finished whole streets in the same months, with the same materials and the same shortcuts in the wet areas. Fifteen years on, the pattern shows up the same way in house after house.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                { title: "Builder Standard Cement Grout", text: "The grout in estate bathrooms was chosen for cost and speed: basic cement grout, light colours that show every stain, and little or no sealing. It was never meant to be a 30 year finish, and under family use 10 to 15 years is a normal life." },
                { title: "Two Bathrooms, Same Clock", text: "The main bathroom and the ensuite were grouted in the same week by the same tiler, so they fail in the same season. Owners usually call about the ensuite and find the main bathroom is two corners behind it. Checking both at once costs nothing." },
                { title: "Upgrade Once, in Epoxy", text: "Replacing basic grout with basic grout restarts the same clock. Epoxy closes it off: waterproof, no resealing, no staining, and a real colour range, so the bathroom can finally get the finish the display home promised. Done once, it is done." },
              ].map((c, i) => (
                <motion.div
                  key={c.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.4 }}
                  className="space-y-3 rounded-sm border border-neutral-200 bg-neutral-50 p-6"
                >
                  <h3 className="text-lg font-bold text-neutral-900">{c.title}</h3>
                  <p className="text-base leading-relaxed text-neutral-600">{c.text}</p>
                </motion.div>
              ))}
            </div>
            <p className="mx-auto max-w-3xl text-center text-base text-neutral-600">
              If your street was built in the first wave, your grout is not failing early. It is failing right on the schedule it was built to.
            </p>
          </div>
        </AnimatedSection>

        {/* ═════════ 5. IMAGE BAND A (alt bg) ═════════ */}
        <section className="bg-[#eef1f8] py-14">
          <div className="mx-auto max-w-[1460px] px-4 sm:px-6 lg:px-10">
            <div className="grid gap-6 sm:grid-cols-2">
              <figure>
                <div className="relative aspect-[4/3] overflow-hidden rounded-sm">
                  <Image src="/shower-base-regrouting-beige-tiles.webp" alt="Shower regrouting in Wyndham Vale by Groutix, a shower base with grout joints renewed" fill sizes="(min-width:640px) 50vw, 100vw" className="object-cover" />
                </div>
                <figcaption className="mt-2 text-sm text-neutral-500">Estate shower bases take the daily family workload, and their joints show it first.</figcaption>
              </figure>
              <figure>
                <div className="relative aspect-[4/3] overflow-hidden rounded-sm">
                  <Image src="/bathroom-shower-base-vanity-regrouting.webp" alt="Tile regrouting in Wyndham Vale, a bathroom floor and vanity area with renewed grout" fill sizes="(min-width:640px) 50vw, 100vw" className="object-cover" />
                </div>
                <figcaption className="mt-2 text-sm text-neutral-500">Floor grout renewed in the same visit, so the ensuite and main bathroom match.</figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* ═════════ 6. LEAKING SHOWER ═════════ */}
        <AnimatedSection className="bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-[1460px] space-y-10 px-4 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <h2 className="text-3xl font-bold leading-tight text-neutral-900 lg:text-[42px]">
                Leaking Shower Repair in Wyndham Vale
              </h2>
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                Owners are often surprised to find a leak in a house this young, but a failed joint does not care how new the house is. In estate homes the signs usually appear in the rooms that back onto the bathrooms:
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { title: "Damp on the Other Side", text: "A damp patch or bubbling paint on the bedroom or hallway wall that shares a wall with the shower." },
                { title: "Silicone Gone Black", text: "Mould deep in the silicone at the shower base that comes back within weeks of cleaning." },
                { title: "Corners Cracking Open", text: "Vertical corner joints splitting as the house settles and the basic grout gives up." },
                { title: "Carpet or Skirting Damp", text: "Skirting swelling or carpet feeling damp in the room beside the ensuite." },
              ].map((c, i) => (
                <motion.div
                  key={c.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.4 }}
                  className="space-y-3 rounded-sm border border-neutral-200 bg-neutral-50 p-6"
                >
                  <h3 className="text-lg font-bold text-neutral-900">{c.title}</h3>
                  <p className="text-base leading-relaxed text-neutral-600">{c.text}</p>
                </motion.div>
              ))}
            </div>
            <div className="mx-auto max-w-3xl rounded-sm border-l-4 border-accent bg-neutral-50 p-6">
              <h3 className="mb-2 text-lg font-bold text-neutral-900">Joints or Membrane? We Tell You Straight</h3>
              <p className="text-base leading-relaxed text-neutral-600">
                Before we quote, we check the grout, silicone and tiles for cracks, gaps and movement, and we look at what the water has reached. If a membrane has failed, joints alone will not fix it, and we will say so rather than sell you a regrout. More on{" "}
                <Link href="/leaking-shower-repair" className="font-bold text-accent hover:underline">leaking shower repair</Link>
                , and in our guide to a{" "}
                <Link href="/guides/shower-still-leaking-after-regrouting" className="font-bold text-accent hover:underline">shower still leaking after regrouting</Link>.
              </p>
            </div>
          </div>
        </AnimatedSection>

        {/* ═════════ 7. REAL WORK (alt bg) ═════════ */}
        <AnimatedSection className="bg-[#eef1f8] py-16 lg:py-24">
          <div className="mx-auto max-w-[1460px] space-y-10 px-4 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <p className="text-sm font-black uppercase tracking-[0.15em] text-accent">Real Work</p>
              <h2 className="text-3xl font-bold leading-tight text-neutral-900 lg:text-[42px]">
                Before and After: Real Regrouting Results
              </h2>
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                Real Groutix jobs in Victorian homes, not stock photos. Drag the slider to see the after. This is the standard we bring to every Wyndham Vale bathroom.
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
              {REAL_JOBS.map((j) => <BeforeAfter key={j.title} before={j.before} after={j.after} title={j.title} />)}
            </div>
            <p className="mx-auto max-w-3xl text-center text-base text-neutral-600">
              See more of our work in the{" "}
              <Link href="/gallery" className="font-bold text-accent hover:underline">gallery</Link>
              , and how a job runs on{" "}
              <Link href="/our-process" className="font-bold text-accent hover:underline">our process</Link>{" "}
              page.
            </p>
          </div>
        </AnimatedSection>

        {/* ═════════ 8. FLOORS, LAUNDRIES, SPLASHBACKS ═════════ */}
        <AnimatedSection className="bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-[1460px] space-y-10 px-4 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <h2 className="text-3xl font-bold leading-tight text-neutral-900 lg:text-[42px]">
                Tile Regrouting Beyond the Shower
              </h2>
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                The same builder grout runs through the whole house, and it ages in the laundry and the kitchen too. Tile regrouting covers all of it, cut out and replaced without retiling.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { title: "Bathroom Floors", text: "Tired floor grout cut out and replaced so the room matches the shower again." },
                { title: "Laundries", text: "Hard working estate laundries regrouted and resealed to last." },
                { title: "Kitchen Splashbacks", text: "Stained joints behind the stove and sink cut out and renewed, tiles kept." },
                { title: "A Few Cracked Tiles", text: "One or two cracked tiles replaced and regrouted, matched as closely as we can." },
              ].map((c, i) => (
                <motion.div
                  key={c.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.4 }}
                  className="space-y-3 rounded-sm border border-neutral-200 bg-neutral-50 p-6"
                >
                  <h3 className="text-lg font-bold text-neutral-900">{c.title}</h3>
                  <p className="text-base leading-relaxed text-neutral-600">{c.text}</p>
                </motion.div>
              ))}
            </div>
            <p className="mx-auto max-w-3xl text-center text-base text-neutral-600">
              More on{" "}
              <Link href="/tile-regrouting" className="font-bold text-accent hover:underline">tile regrouting</Link>{" "}
              and{" "}
              <Link href="/small-tiling-jobs" className="font-bold text-accent hover:underline">small tiling jobs</Link>.
            </p>
            <div className="text-center">
              <Link
                href="/contact"
                className="inline-block rounded-sm bg-primary px-8 py-3 text-base font-bold text-white transition-colors hover:bg-primary-hover"
              >
                Get a Free Floor Quote
              </Link>
            </div>
          </div>
        </AnimatedSection>

        {/* ═════════ 9. BALCONIES AND ALFRESCOS (alt bg) ═════════ */}
        <AnimatedSection className="bg-[#eef1f8] py-16 lg:py-24">
          <div className="mx-auto max-w-[1460px] space-y-10 px-4 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <h2 className="text-3xl font-bold leading-tight text-neutral-900 lg:text-[42px]">
                Balconies, Alfrescos and Outdoor Tiles
              </h2>
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                Estate homes live outdoors: alfresco slabs under the roofline, front porches and, on two storey homes, balconies. The joints at the house wall and the door threshold matter most, because that is where water tracks inside.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                { title: "Alfrescos", text: "Tired alfresco joints cut out and regrouted with outdoor grade grout, so the entertaining area is sealed at the house edge." },
                { title: "Balconies", text: "Failed balcony grout replaced, tiles kept in place, edges and sills resealed." },
                { title: "Porches and Paths", text: "Front porch and entry tiles regrouted, the first thing visitors see made tidy again." },
              ].map((c, i) => (
                <motion.div
                  key={c.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.4 }}
                  className="space-y-3 rounded-sm border border-neutral-200 bg-white p-6"
                >
                  <h3 className="text-lg font-bold text-neutral-900">{c.title}</h3>
                  <p className="text-base leading-relaxed text-neutral-600">{c.text}</p>
                </motion.div>
              ))}
            </div>
            <p className="mx-auto max-w-3xl text-center text-base text-neutral-600">
              Not sure if yours is a refresh or a leak? Start with{" "}
              <Link href="/balcony-regrouting" className="font-bold text-accent hover:underline">balcony regrouting</Link>{" "}
              for failed joints, or{" "}
              <Link href="/balcony-leak-repairs" className="font-bold text-accent hover:underline">balcony leak repairs</Link>{" "}
              if water is already getting in.
            </p>
            <div className="text-center">
              <Link
                href="/contact"
                className="inline-block rounded-sm bg-primary px-8 py-3 text-base font-bold text-white transition-colors hover:bg-primary-hover"
              >
                Get a Free Outdoor Quote
              </Link>
            </div>
          </div>
        </AnimatedSection>

        {/* ═════════ 10. AREAS WE COVER ═════════ */}
        <AnimatedSection className="bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-[1460px] space-y-10 px-4 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <h2 className="text-3xl font-bold leading-tight text-neutral-900 lg:text-[42px]">
                Areas We Cover in Wyndham Vale
              </h2>
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                Wyndham Vale 3024, every estate wave, plus the neighbouring suburbs below. One crew, one visit, same standard.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div id="wyndham-vale-manor-lakes" className="scroll-mt-28 space-y-3 rounded-sm border border-neutral-200 bg-neutral-50 p-6">
                <p className="text-sm font-black uppercase tracking-[0.15em] text-accent">The North · Manor Lakes</p>
                <h3 className="text-xl font-bold text-neutral-900">Regrouting in Manor Lakes</h3>
                <p className="text-base leading-relaxed text-neutral-600">
                  The Manor Lakes pocket at the top of the suburb, built through the 2000s and early 2010s. These are now the oldest estate bathrooms in Wyndham Vale, and the first to need their grout done properly.
                </p>
              </div>
              <div id="wyndham-vale-station-side" className="scroll-mt-28 space-y-3 rounded-sm border border-neutral-200 bg-neutral-50 p-6">
                <p className="text-sm font-black uppercase tracking-[0.15em] text-accent">The Middle · Ballan Road and the Station</p>
                <h3 className="text-xl font-bold text-neutral-900">Regrouting Along Ballan Road</h3>
                <p className="text-base leading-relaxed text-neutral-600">
                  The established streets either side of Ballan Road near the station: commuter families, bathrooms that start at 6 am, and grout that has done a decade and a half of exactly that.
                </p>
              </div>
              <div id="wyndham-vale-river-side" className="scroll-mt-28 space-y-3 rounded-sm border border-neutral-200 bg-neutral-50 p-6">
                <p className="text-sm font-black uppercase tracking-[0.15em] text-accent">The South · Towards the Werribee River</p>
                <h3 className="text-xl font-bold text-neutral-900">Regrouting in the Later Estates</h3>
                <p className="text-base leading-relaxed text-neutral-600">
                  The newer streets running down towards Lollipop Creek and the Werribee River. Younger homes, but the same builder grout, so the first failures are already showing in the hardest used bathrooms.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="text-sm font-bold text-neutral-500">Also nearby:</span>
              {[
                { name: "Tarneit", href: "/locations/melbourne/tarneit" },
                { name: "Werribee", href: "/locations/melbourne/werribee" },
                { name: "Hoppers Crossing", href: "/locations/melbourne/hoppers-crossing" },
                { name: "All Melbourne Areas", href: "/locations/melbourne" },
              ].map((l) => (
                <Link
                  key={l.name}
                  href={l.href}
                  className="rounded-full border border-neutral-300 bg-white px-4 py-1.5 text-sm font-bold text-neutral-700 transition-colors hover:border-accent hover:text-accent"
                >
                  {l.name}
                </Link>
              ))}
            </div>
          </div>
        </AnimatedSection>

        {/* ═════════ 11. MID CTA ═════════ */}
        <section className="bg-[#0d1030] py-12">
          <div className="mx-auto max-w-3xl space-y-5 px-4 text-center text-white sm:px-6">
            <h2 className="text-2xl font-black leading-tight">
              Get a Free Quote in Wyndham Vale
            </h2>
            <p className="text-base leading-relaxed text-white/85">
              Send a photo of each bathroom and we will come back with a fixed quote and the right order to do them in, no obligation.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <Link
                href="/contact"
                className="inline-block rounded-sm bg-[#FBBC04] px-8 py-3 text-base font-bold text-neutral-900 transition-transform hover:scale-105"
              >
                Request A Quote
              </Link>
              <a
                href="tel:+61370238094"
                className="inline-flex items-center gap-2 rounded-sm border-[1.5px] border-white/80 px-8 py-3 text-base font-bold text-white transition-colors hover:border-white hover:bg-white/10"
              >
                <Phone className="h-4 w-4" /> (03) 7023 8094
              </a>
            </div>
          </div>
        </section>

        {/* ═════════ 12. WHY GROUTIX (alt bg) ═════════ */}
        <AnimatedSection className="bg-[#eef1f8] py-16 lg:py-24">
          <div className="mx-auto max-w-[1460px] space-y-10 px-4 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <h2 className="text-3xl font-bold leading-tight text-neutral-900 lg:text-[42px]">
                Why Wyndham Vale Owners Choose Groutix
              </h2>
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                Groutix is a Melbourne and Geelong regrouting specialist: showers, floors, balconies, epoxy and silicone. The crew on your Wyndham Vale job does this work every day, in homes of every era.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { title: "Keep Your Tiles", text: "No tile removal on most regrouting jobs, so modern estate tiles stay exactly as they are." },
                { title: "10 Year Waterproof Warranty", text: "On eligible completed shower regrouting.", link: { href: "/terms-conditions", label: "Warranty terms" } },
                { title: `${gr.ratingLabel} From ${gr.countLabel} Reviews`, text: "Rated by Melbourne and Geelong customers on Google." },
                { title: "Honest Advice First", text: "If the second bathroom can wait a year, that is what we will tell you, in writing, in the quote." },
              ].map((c, i) => (
                <motion.div
                  key={c.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.4 }}
                  className="space-y-3 rounded-sm border border-neutral-200 bg-white p-6"
                >
                  <h3 className="text-lg font-bold text-neutral-900">{c.title}</h3>
                  <p className="text-base leading-relaxed text-neutral-600">
                    {c.text}{" "}
                    {c.link && (
                      <Link href={c.link.href} className="font-bold text-accent hover:underline">
                        {c.link.label}
                      </Link>
                    )}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </AnimatedSection>

        {/* ═════════ 13. COST ═════════ */}
        <AnimatedSection className="bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-[1460px] space-y-10 px-4 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <h2 className="text-3xl font-bold leading-tight text-neutral-900 lg:text-[42px]">
                What Does Regrouting Cost in Wyndham Vale?
              </h2>
              <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
                Short answer: you get a fixed quote once we have seen the job, because every home is different. These four things decide the number:
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { title: "Size", text: "How big the shower, floor or balcony is." },
                { title: "Condition", text: "How far the grout and silicone have failed, room by room." },
                { title: "Grout Type", text: "Cement grout with sealer, or epoxy grout." },
                { title: "How Much at Once", text: "Doing both bathrooms together can save a second visit." },
              ].map((c, i) => (
                <motion.div
                  key={c.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.4 }}
                  className="space-y-3 rounded-sm border border-neutral-200 bg-neutral-50 p-6 text-center"
                >
                  <h3 className="text-lg font-bold text-neutral-900">{c.title}</h3>
                  <p className="text-base leading-relaxed text-neutral-600">{c.text}</p>
                </motion.div>
              ))}
            </div>
            <p className="mx-auto max-w-3xl text-center text-base text-neutral-600">
              Shower pricing is on our{" "}
              <Link href="/shower-regrouting" className="font-bold text-accent hover:underline">
                shower regrouting page
              </Link>.
            </p>
            <div className="text-center">
              <Link
                href="/contact"
                className="inline-block rounded-sm bg-primary px-8 py-3 text-base font-bold text-white transition-colors hover:bg-primary-hover"
              >
                Get a Free Quote
              </Link>
            </div>
          </div>
        </AnimatedSection>

        {/* ═════════ 14. SERVICES STRIP (alt bg) ═════════ */}
        <AnimatedSection className="bg-[#eef1f8] py-16 lg:py-24">
          <div className="mx-auto max-w-[1460px] space-y-10 px-4 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <h2 className="text-3xl font-bold leading-tight text-neutral-900 lg:text-[42px]">
                Our Regrouting Services in Wyndham Vale
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { name: "Shower Regrouting", href: "/shower-regrouting", text: "Failed shower grout and silicone cut out and replaced, tiles left in place." },
                { name: "Leaking Shower Repair", href: "/leaking-shower-repair", text: "We trace where the water is escaping and fix the joints and seals letting it through." },
                { name: "Tile Regrouting", href: "/tile-regrouting", text: "Bathroom floors, laundries and splashbacks regrouted without retiling." },
                { name: "Balcony Regrouting", href: "/balcony-regrouting", text: "Failed balcony grout replaced with outdoor grade grout, tiles kept in place." },
                { name: "Balcony Leak Repairs", href: "/balcony-leak-repairs", text: "Sill and edge joints resealed and regrouted before water gets underneath." },
                { name: "Epoxy Grout", href: "/epoxy-grout", text: "Waterproof, stain resistant grout that never needs sealing, the estate grout upgrade." },
                { name: "Silicone Recaulking", href: "/silicone-recaulking", text: "Old, mouldy silicone stripped out and replaced with a clean, sealed finish." },
                { name: "Our Process", href: "/our-process", text: "How a Groutix job runs, from first photo to final clean, with no surprises." },
              ].map((s) => (
                <Link
                  key={s.name}
                  href={s.href}
                  className="rounded-sm border border-neutral-200 bg-white p-5 font-bold text-neutral-900 transition-colors hover:border-accent hover:text-accent"
                >
                  {s.name}
                  <span className="mt-1 block text-sm font-normal leading-relaxed text-neutral-600">{s.text}</span>
                </Link>
              ))}
            </div>
          </div>
        </AnimatedSection>

        {/* ═════════ 15. FAQ ═════════ */}
        <AnimatedSection className="bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-[1460px] space-y-10 px-4 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl space-y-4 text-center">
              <h2 className="text-3xl font-bold leading-tight text-neutral-900 lg:text-[42px]">
                Wyndham Vale Regrouting FAQs
              </h2>
            </div>
            <ul className="mx-auto max-w-3xl space-y-3">
              {FAQS.map((f) => (
                <FaqItem key={f.q} q={f.q} a={f.a} />
              ))}
            </ul>
          </div>
        </AnimatedSection>

        {/* ═════════ 16. FINAL CTA (navy) ═════════ */}
        <section className="bg-[#0d1030] py-16 lg:py-24">
          <div className="mx-auto max-w-3xl space-y-5 px-4 text-center text-white sm:px-6">
            <h2 className="text-3xl font-black leading-tight lg:text-[42px]">
              Tired Grout Anywhere in Wyndham Vale?
            </h2>
            <p className="text-base leading-relaxed text-white/85 sm:text-lg">
              Send us a photo or call (03) 7023 8094 for a free quote. Regrouting Wyndham Vale is what we do, from Manor Lakes to the river, with most jobs done in a single visit.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <Link
                href="/contact"
                className="inline-block rounded-sm bg-[#FBBC04] px-8 py-3 text-base font-bold text-neutral-900 transition-transform hover:scale-105"
              >
                Request A Quote
              </Link>
              <a
                href="tel:+61370238094"
                className="inline-flex items-center gap-2 rounded-sm border-[1.5px] border-white/80 px-8 py-3 text-base font-bold text-white transition-colors hover:border-white hover:bg-white/10"
              >
                <Phone className="h-4 w-4" /> (03) 7023 8094
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
