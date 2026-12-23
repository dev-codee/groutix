"use client";

// Redesigned /shower-regrouting page. The copy, links and FAQ schema are exactly the
// same as components/ShowerRegroutingPage.tsx (kept for a one-line rollback);
// only the layout and styling follow the new homepage.
// 2026-10-24 upgrade: homepage-style photo hero (the quote form moves to its own
// band directly under the hero), and a relevant photo with alt text in every
// content section.

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Check, Home, Phone } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useContact } from "@/components/SiteContentProvider";
import HomeAreasV2 from "@/components/home/HomeAreasV2";
import { faqJsonLd } from "@/lib/seo";
import type { Review } from "@/lib/reviews";
import {
  FaqList, MobileCallBar, ReviewsMarquee, Section, SectionHead,
  box, btnGhost, btnGold, btnNavy, cardText, cardTitle, h2, heroWrap, inlineLink, lead, wrap, eyebrow,
} from "@/components/v2/ui";
import HeroContactBadges from "@/components/HeroContactBadges";
import TrustedMarquee from "@/components/TrustedMarquee";
import QuoteFormV2 from "@/components/home/QuoteFormV2";
import { INSPECTION_CTA } from "@/lib/inspectionCta";

/* ───────────── Content (unchanged from the live page) ───────────── */
const googleReviewsUrl = "https://www.google.com/maps/place/Groutix";

// Image cards: the title and text are the live copy; image + link are added for the new layout.
type ImgCard = { title: string; text: string; img: string; alt: string; href: string; link: string; half?: boolean };

// Signs cards show a real before and after pair per sign (drag the slider).
type SignCard = { title: string; text: string; before: string; after: string; beforeAlt: string; afterAlt: string; href: string; link: string };

// Before & after result blocks: real Groutix jobs, shown as drag sliders.
type ResultBlock = { heading: string; text: string; before: string; after: string; beforeAlt: string; afterAlt: string };

const resultBlocks: ResultBlock[] = [
  { heading: "Cracked, Crumbling Grout, Rebuilt With Waterproof Epoxy", text: "This shower floor had done what cement grout always does in a wet area: cracked, crumbled and started letting water through to whatever sits below. We removed every line of the failed grout and rebuilt the floor with waterproof epoxy, so the joints are sealed and made to flex with the tiles instead of cracking again. The tiles never moved.", before: "/shower-cracked-grout-before.webp", after: "/shower-cracked-grout-after.webp", beforeAlt: "Shower floor with worn, dark and failing grout lines before regrouting", afterAlt: "Same shower floor after epoxy regrouting with fresh grey grout lines" },
  { heading: "Mould That Kept Coming Back, Fixed at the Source", text: "Scrubbing this corner shower only ever bought a few clean weeks, because mould lives inside porous grout, not on the surface. The failed grout came out completely and the shower was regrouted and resealed, removing the damp trap the mould was feeding on. That is the difference between cleaning mould and actually fixing it.", before: "/shower-mouldy-grout-before.webp", after: "/shower-mouldy-grout-after.webp", beforeAlt: "Mould growing along the grout lines of a white tiled shower corner", afterAlt: "The same corner shower after regrouting, with clean grout throughout" },
  { heading: "A Leaking Shower, Repaired Without Removing Tiles", text: "Water was escaping through failed grout and silicone, the kind of slow leak that quietly damages walls, floors and the ceiling below before anyone notices. We repaired the joints and resealed the shower with waterproof epoxy, stopping the leak at its source. No tiles removed, no renovation, no drama.", before: "/damp-patch-leak-before.webp", after: "/damp-patch-leak-after.webp", beforeAlt: "Heritage patterned tile shower over a bath, with water staining and aged grout before regrouting", afterAlt: "Same heritage shower over a bath after regrouting, with clean grout and a bright, stain free bath" },
];

const failCauses: ImgCard[] = [
  { title: "Melbourne’s Weather", text: "Warm days and cold nights make tiles move slightly. Cement grout cannot flex with that movement for long. It cracks, and water gets in.", img: "/balcony-regrouting-tiles.webp", alt: "Tiled balcony exposed to Melbourne sun and rain, temperature movement cracks cement grout over time", href: "#epoxy-vs-cement", link: "Why epoxy handles movement" },
  { title: "Older Bathrooms", text: "Many homes in suburbs like Malvern, Toorak and Camberwell have bathrooms that are decades old.", img: "/shower-regrouting-over-bath-tiles.webp", alt: "Shower over a bath with ageing tiles and grout in an older Melbourne bathroom", href: "#old-bathrooms", link: "Regrouting an older bathroom" },
  { title: "Wet Area Standards", text: "Some were built before Australian Standard AS 3740 tightened the rules for wet area waterproofing. In those showers, the grout and silicone do more of the work than they should.", img: "/Water outside the shower or a stain below .webp", alt: "Water damage where waterproofing has failed, older homes were built before AS 3740 tightened wet area rules", href: "/leaking-shower-repair", link: "When the membrane has failed" },
];

const comparisonRows: Array<[string, string, string]> = [
  ["Water resistance", "Porous, absorbs water over time", "Non porous, built for wet areas"],
  ["Mould resistance", "Weaker, mould can grow in the pores", "Stronger, nothing to hold moisture"],
  ["Flexibility", "Can crack with movement", "Handles movement better"],
  ["Best for", "Dry areas like splashbacks", "Showers and wet areas"],
];

const fixOptions = [
  { pill: "Regrout", pillClass: "bg-[#EEF3FF] text-[#001F97]", title: "Tiles solid, membrane intact", text: "The problem sits in the grout or silicone. This covers most jobs we see." },
  { pill: "Retile", pillClass: "bg-[#E8EDFE] text-[#2F63CC]", title: "Cracked, chipped or hollow tiles", text: "Individual tiles are cracked, chipped or sound hollow when tapped. A hollow sound can mean the tile has come loose." },
  { pill: "Rebuild", pillClass: "bg-[#FFF4D1] text-[#7A5600]", title: "Failed waterproof membrane", text: "Water has been getting through. Regrouting cannot fix that. It only delays the problem." },
];

const processSteps = [
  { title: "Assess the Shower", text: "We inspect the grout, silicone and surrounding tiles before recommending any work." },
  { title: "Remove and Prepare", text: "Damaged grout and old silicone are removed, including the wall junctions and floor joints where showers usually fail first, and the area is prepared. The amount of work depends on what we find." },
  { title: "Regrout and Finish", text: "New grout and sealant are applied and finished so the surface is sealed properly again." },
  { title: "Cure and Warranty", text: "Your shower is ready to use once the grout and silicone have cured." },
];


const included = [
  "On site inspection",
  "Removal of old grout",
  "Waterproof epoxy application",
  "Complete regrout of shower floors and walls",
  "Silicone resealing at corners and joints",
  "Written warranty",
  "No tile removal for a standard regrout",
  "Clear quote before work starts",
];

const diyMistakes = [
  { title: "Old Grout Left Behind", text: "Old grout is left in the joint, so mould grows back through the new grout." },
  { title: "Wrong Grout Type", text: "Cement grout is used in a shower, where it was never meant to last." },
  { title: "Used Too Soon", text: "The shower is used again before the grout and silicone have cured." },
];

/* Captions stay empty until real suburb + problem captions are supplied. */

const relatedProblems = [
  { title: "Leaking Shower Repair", text: "Leaks found and sealed at the source, usually without removing tiles.", href: "/leaking-shower-repair", img: "/corner-shower-regrouting-worn-grout.webp", alt: "Leaking shower repair in Melbourne, a corner shower with worn, failing grout that lets water escape behind the tiles" },
  { title: "Balcony Leak Repairs", text: "Failed balcony grout and joints rebuilt and resealed to keep water out of the structure.", href: "/balcony-leak-repairs", img: "/balcony-regrouting-herringbone-tiles.webp", alt: "Balcony leak repairs in Melbourne, herringbone balcony tiles regrouted and resealed with waterproof epoxy grout" },
  { title: "Tile Regrouting", text: "Regrouting for bathroom floors, kitchens and laundries beyond the shower.", href: "/tile-regrouting", img: "/tile-regrouting-hero.webp", alt: "Tile regrouting in Melbourne, glossy white shower tiles and a tiled niche finished with fresh grout lines" },
  { title: "Epoxy Grout", text: "Waterproof epoxy joints that resist mould, staining and cracking for years.", href: "/epoxy-grout", img: "/shower-floor-regrouting-hex-mosaic-tiles.webp", alt: "Epoxy grout in Melbourne — a hexagonal mosaic shower floor finished with waterproof epoxy grout" },
  { title: "Silicone Recaulking", text: "Old, peeling silicone cut out and replaced with a clean, watertight seal.", href: "/silicone-recaulking", img: "/shower-regrouting-silicone-removal-in-progress.webp", alt: "Silicone recaulking in Melbourne, old failed silicone being removed from a shower base before resealing" },
  { title: "Small Tiling Jobs", text: "Cracked, loose or missing tiles repaired and replaced on small jobs.", href: "/small-tiling-jobs", img: "/shower-regrouting-mosaic-feature-wall.webp", alt: "Small tiling jobs in Melbourne — a mosaic feature strip and tiled shower niche finished by Groutix" },
];

const faqs: Array<{ q: string; a: ReactNode; plain: string }> = [
  { q: "What is shower regrouting?", a: "Removing old, damaged grout and replacing it with new grout. Your tiles stay in place.", plain: "Removing old, damaged grout and replacing it with new grout. Your tiles stay in place." },
  { q: "How much does shower regrouting cost in Melbourne?", a: "Most standard single showers cost about $550 to $1,500. Shower size, tile type, condition and grout type change the price. We quote after we see it.", plain: "Most standard single showers cost about $550 to $1,500. Shower size, tile type, condition and grout type change the price. We quote after we see it." },
  { q: "How long does shower regrouting last?", a: "Done properly, it holds up for years of daily use. Epoxy generally outlasts cement in a wet area. That is why complete jobs carry a 10 year warranty.", plain: "Done properly, it holds up for years of daily use. Epoxy generally outlasts cement in a wet area. That is why complete jobs carry a 10 year warranty." },
  { q: "How long does shower regrouting take?", a: "Most jobs are finished in a single visit. The exact timeframe depends on the condition of the grout and whether any repairs are needed, and we confirm it with your quote before any work starts.", plain: "Most jobs are finished in a single visit. The exact timeframe depends on the condition of the grout and whether any repairs are needed, and we confirm it with your quote before any work starts." },
  { q: "How often should I regrout my shower?", a: "There is no fixed date. Regrout when you see cracking, staining or returning mould.", plain: "There is no fixed date. Regrout when you see cracking, staining or returning mould." },
  { q: "What causes shower grout to fail?", a: "Age, movement and constant water. Melbourne’s changing weather adds strain, especially on cement grout.", plain: "Age, movement and constant water. Melbourne’s changing weather adds strain, especially on cement grout." },
  { q: "Do I need to remove my tiles to regrout a shower?", a: "No, in most cases. Only the old grout is removed. Tile work is needed only if tiles are cracked or loose.", plain: "No, in most cases. Only the old grout is removed. Tile work is needed only if tiles are cracked or loose." },
  { q: "Can you regrout shower floors as well as walls?", a: "Yes. A complete shower regrout covers both the floor and the wall tiles. Floor joints take the most water and movement, so they are one of the most common failure points. Leaving them out only solves half the problem.", plain: "Yes. A complete shower regrout covers both the floor and the wall tiles. Floor joints take the most water and movement, so they are one of the most common failure points. Leaving them out only solves half the problem." },
  {
    q: "Will regrouting fix a leaking shower?",
    a: <>If the leak comes from failed grout or silicone, yes. If the membrane has failed, it needs more. See <Link className={inlineLink} href="/leaking-shower-repair">leaking shower repair</Link>.</>,
    plain: "If the leak comes from failed grout or silicone, yes. If the membrane has failed, it needs more. See leaking shower repair.",
  },
  { q: "Can regrouting work on an old bathroom?", a: "Yes, if the tiles and waterproof membrane are sound.", plain: "Yes, if the tiles and waterproof membrane are sound." },
  { q: "Is DIY regrouting worth it?", a: "It can work for small jobs. Most fail because the failed grout is not properly cut out or the shower is used too early.", plain: "It can work for small jobs. Most fail because the failed grout is not properly cut out or the shower is used too early." },
  { q: "How do I fix shower grout mould?", a: "Surface mould can often be cleaned. Mould that keeps returning usually means the grout has failed and needs replacing.", plain: "Surface mould can often be cleaned. Mould that keeps returning usually means the grout has failed and needs replacing." },
  { q: "Why does my shower smell musty?", a: "A musty smell usually means moisture and mould are trapped in or behind failed grout and silicone. Cleaning lifts the surface smell for a while, but it keeps coming back while water is getting in. Removing the failed grout and resealing the joints fixes the cause.", plain: "A musty smell usually means moisture and mould are trapped in or behind failed grout and silicone. Cleaning lifts the surface smell for a while, but it keeps coming back while water is getting in. Removing the failed grout and resealing the joints fixes the cause." },
  { q: "Can you match my existing grout colour?", a: "Epoxy grout comes in many colours, so a close match is usually possible.", plain: "Epoxy grout comes in many colours, so a close match is usually possible." },
  { q: "Can you repair just one section of grout instead of regrouting the whole shower?", a: "Yes, when the damage sits in one spot and the grout around it is still sound. If grout is cracking or mouldy in several places, patching one section usually means the next section fails soon after, so a full regrout works out cheaper and lasts longer. We check the whole shower and tell you honestly which one yours needs.", plain: "Yes, when the damage sits in one spot and the grout around it is still sound. If grout is cracking or mouldy in several places, patching one section usually means the next section fails soon after, so a full regrout works out cheaper and lasts longer. We check the whole shower and tell you honestly which one yours needs." },
  { q: "What changes the price of regrouting a shower?", a: "The size of the shower, the tile size and type, whether epoxy or cement grout is used, how much silicone needs replacing, and the condition of the existing grout. Small tiles mean more grout lines and more time. That is why we quote from photos or a visit rather than a flat rate.", plain: "The size of the shower, the tile size and type, whether epoxy or cement grout is used, how much silicone needs replacing, and the condition of the existing grout. Small tiles mean more grout lines and more time. That is why we quote from photos or a visit rather than a flat rate." },
  { q: "Will regrouting stop my shower leaking?", a: "If the leak is coming through failed grout or silicone, yes, regrouting and resealing stops it. If the waterproof membrane under the tiles has failed, regrouting alone will not fix it, and we will tell you that upfront instead of selling you a job that cannot work.", plain: "If the leak is coming through failed grout or silicone, yes, regrouting and resealing stops it. If the waterproof membrane under the tiles has failed, regrouting alone will not fix it, and we will tell you that upfront instead of selling you a job that cannot work." },
];

/* ───────────── Small pieces ───────────── */
const card = `${box} p-6 transition hover:-translate-y-0.5 hover:border-[#2F63CC] hover:shadow-[0_8px_20px_rgba(15,23,42,0.08)]`;

function Callout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={`${box} border-l-4 border-l-[#FBBC04] p-6`}>
      <h3 className={cardTitle}>{title}</h3>
      <p className={cardText}>{children}</p>
    </div>
  );
}

/* Image card styled like the homepage "shower grout problems" cards. */
function PhotoCard({ c, sizes = "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" }: { c: ImgCard; sizes?: string }) {
  return (
    <Link href={c.href} className={`${box} group flex flex-col overflow-hidden text-slate-900 transition hover:-translate-y-0.5 hover:border-[#2F63CC] hover:shadow-[0_8px_20px_rgba(15,23,42,0.08)]`}>
      <div className="relative h-[263px] overflow-hidden bg-slate-200">
        {c.half ? (
          <div className="absolute inset-y-0 left-0 w-[200%]"><Image src={c.img} alt={c.alt} fill sizes={sizes} className="object-cover" /></div>
        ) : (
          <Image src={c.img} alt={c.alt} fill sizes={sizes} className="object-cover transition-transform duration-500 group-hover:scale-105" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className={cardTitle}>{c.title}</h3>
        <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{c.text}</p>
        <span className="mt-auto pt-3 text-sm font-bold text-[#2F63CC] group-hover:underline">{c.link} →</span>
      </div>
    </Link>
  );
}

/* Signs slider: the frame ratio matches the photos (4:5), so each photo
   shows in full and its watermark stays completely visible. */
function SignSlider({ before, after, beforeAlt, afterAlt, title }: { before: string; after: string; beforeAlt: string; afterAlt: string; title: string }) {
  const [pos, setPos] = useState(100);
  const handle = Math.min(96, Math.max(4, pos));
  const sizes = "(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw";
  return (
    <div className="relative aspect-[4/5] select-none overflow-hidden bg-slate-200">
      <div className="absolute inset-0" role="img" aria-label={beforeAlt}>
        <Image src={before} alt="" fill sizes={sizes} className="object-cover" />
      </div>
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 0 0 ${pos}%)` }} role="img" aria-label={afterAlt}>
        <Image src={after} alt="" fill sizes={sizes} className="object-cover" />
      </div>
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
  );
}

/* Hero slider: fills the hero photo panel, so the hero shows a real
   before and after pair instead of a single photo. */
function HeroSlider({ before, after, beforeAlt, afterAlt, title }: { before: string; after: string; beforeAlt: string; afterAlt: string; title: string }) {
  const [pos, setPos] = useState(100);
  const handle = Math.min(96, Math.max(4, pos));
  const sizes = "(min-width:1024px) 40vw, 100vw";
  return (
    <div className="absolute inset-0 select-none">
      <div className="absolute inset-0" role="img" aria-label={beforeAlt}>
        <Image src={before} alt="" fill priority sizes={sizes} className="object-cover" />
      </div>
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 0 0 ${pos}%)` }} role="img" aria-label={afterAlt}>
        <Image src={after} alt="" fill priority sizes={sizes} className="object-cover" />
      </div>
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
  );
}

function SignPairCard({ c }: { c: SignCard }) {
  return (
    <div className={`${box} group flex flex-col overflow-hidden text-slate-900 transition hover:-translate-y-0.5 hover:border-[#2F63CC] hover:shadow-[0_8px_20px_rgba(15,23,42,0.08)]`}>
      <SignSlider before={c.before} after={c.after} beforeAlt={c.beforeAlt} afterAlt={c.afterAlt} title={c.title} />
      <div className="flex flex-1 flex-col p-5">
        <h3 className={cardTitle}>{c.title}</h3>
        <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{c.text}</p>
        <Link href={c.href} className="mt-auto pt-3 text-sm font-bold text-[#2F63CC] hover:underline">{c.link} →</Link>
      </div>
    </div>
  );
}


/* ───────────── Page ───────────── */
export default function ShowerRegroutingPageV2({ reviews }: { reviews: Review[] }) {
  const { phone, tel } = useContact();

  return (
    <>
      <Navbar />
      <main className="public-page v2-page overflow-x-clip">
        {/* 1. HERO (homepage style: photo background; photo panel instead of the form) */}
        <section className="relative scroll-mt-28 overflow-hidden bg-black pb-12 pt-[140px] text-white lg:pb-[72px] lg:pt-[160px]">
          <Image src="/dark-grey-shower-floor-regrouting.webp" alt="" fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(0,0,0,0.78)_0%,rgba(0,0,0,0.58)_55%,rgba(0,0,0,0.68)_100%)]" />
          <div className={`${heroWrap} relative grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_520px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_540px]`}>
            <div className="text-center lg:text-left">
              <p className="mb-4 text-[15px] font-bold tracking-[3px] text-[#FBBC04]">GROUTIX</p>
              <h1 className="mb-4 text-[clamp(28px,3.4vw,42px)] font-black leading-[1.15] tracking-[-0.01em] [text-wrap:balance]">Shower Regrouting Melbourne</h1>
              <div className="mx-auto mb-6 max-w-[560px] text-[15px] lg:mx-0 leading-relaxed text-[#D6DCF5] sm:text-base">
                <p>Groutix removes failed shower grout and rebuilds it with waterproof epoxy. Your tiles stay in place. Every complete shower regrout comes with a 10 year waterproof warranty.</p>
              </div>
              <div className="mb-7 flex flex-wrap justify-center gap-3 lg:justify-start [&>a[href^='tel:']]:hidden md:[&>a[href^='tel:']]:inline-flex">
                <HeroContactBadges />
              </div>
              <div className="grid grid-cols-1 items-center justify-items-center gap-5 border-t border-white/20 pt-6 lg:justify-items-start sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                <div className="flex items-center gap-3.5 text-left">
                  <Image src="/groutix-official-warranty-seal.webp" alt="Groutix 10 Year Waterproof Warranty Guaranteed" width={96} height={92} priority className="h-[84px] w-[88px] shrink-0 object-contain" />
                  <div>
                    <b className="block text-lg font-black leading-tight">10-Year Waterproof Warranty</b>
                    <span className="text-sm text-[#D6DCF5]">On every complete shower regrout</span>
                  </div>
                </div>
                <div className="sm:border-l sm:border-white/25 sm:pl-6">
                  <b className="block text-[28px] font-black leading-none">8,000+</b>
                  <b className="block text-base font-bold">Showers & Balconies Restored</b>
                  <span className="text-sm text-[#D6DCF5]">Across Melbourne &amp; regional Victoria</span>
                </div>
              </div>
            </div>
            <div className="relative mx-auto aspect-[4/5] w-full max-w-[520px] overflow-hidden rounded-xl border border-white/25 bg-slate-200 shadow-2xl">
              <HeroSlider before="/shower-regrouting-hero-before.webp" after="/shower-regrouting-hero-after.webp" beforeAlt="Shower in Melbourne with stained, failing grout before regrouting" afterAlt="The same shower after regrouting with waterproof epoxy grout in Melbourne" title="Shower regrouting" />
            </div>
          </div>
        </section>

        <TrustedMarquee />

        {/* 1b. QUOTE FORM (moved out of the hero; keeps the #quote-form anchor) */}
        <section id="quote-form" className="scroll-mt-28 bg-slate-100 py-14 md:py-[72px]">
          <div className={`${heroWrap} grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_520px] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_540px]`}>
            <div>
              <p className={eyebrow}>Free Quote</p>
              <h2 className={h2}>Get Your Free Shower Regrouting Quote</h2>
              <p className={`${lead} mt-3.5`}>Tell us what your shower is doing and add photos of the problem. Photos help us see the grout, silicone and tiles before we quote.</p>
              <ul className="mt-6 space-y-2.5">
                {["Free quote, no obligation", "10 year waterproof warranty on complete regrouts", "Most jobs finished in a single visit"].map((x) => (
                  <li key={x} className="flex items-center gap-3 text-base font-semibold text-slate-800">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FBBC04] text-[#0F172A]"><Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" /></span>
                    {x}
                  </li>
                ))}
              </ul>
              <a href={tel} className={`${btnNavy} mt-7`}><Phone className="h-4 w-4" aria-hidden="true" />{phone}</a>
            </div>
            <div className="mx-auto w-full max-w-[560px] lg:max-w-none">
              <QuoteFormV2 />
            </div>
          </div>
        </section>

        {/* 2. BEFORE & AFTER RESULTS */}
        <Section id="signs">
          <SectionHead k="Real Results" title="Shower Regrouting Before and After: Real Melbourne Jobs">
            <p className={lead}>Every shower below is a real Groutix job in a Melbourne home. No stock photos and no filters. Drag the slider on each photo to compare before and after, and see what removing failed grout and rebuilding with waterproof epoxy actually does.</p>
          </SectionHead>
          <div className="space-y-14 lg:space-y-20">
            {resultBlocks.map((b, i) => (
              <div key={b.heading} className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-14">
                <div className={i % 2 === 1 ? "lg:order-2" : ""}>
                  <h3 className="text-[22px] font-bold leading-snug text-slate-900 lg:text-[26px]">{b.heading}</h3>
                  <p className="mt-3 text-[17px] leading-relaxed text-slate-600">{b.text}</p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <a href="#quote-form" className={btnNavy}>{INSPECTION_CTA}</a>
                    <a href={tel} className={btnGold}><Phone className="h-4 w-4" aria-hidden="true" />{phone}</a>
                  </div>
                </div>
                <div className={`overflow-hidden rounded-xl border border-slate-200 shadow-[0_10px_30px_rgba(15,23,42,0.10)] ${i % 2 === 1 ? "lg:order-1" : ""}`}>
                  <SignSlider before={b.before} after={b.after} beforeAlt={b.beforeAlt} afterAlt={b.afterAlt} title={b.heading} />
                </div>
              </div>
            ))}
          </div>
          <p className={`${lead} mx-auto mt-12 max-w-3xl md:text-center`}>
            Left too long, failed grout lets water damage what sits behind and beyond the bathroom: wall framing, floors and the ceiling below. A musty smell that never quite leaves is often the first hint. If you already have damp walls or ceiling stains, see our{" "}
            <Link className={inlineLink} href="/leaking-shower-repair">leaking shower repair</Link> page.
          </p>
        </Section>


        {/* 3. WHY GROUT FAILS */}
        <Section id="why-grout-fails" alt>
          <SectionHead k="Why Grout Fails" title="What Causes Shower Grout to Fail in Melbourne Homes?">
            <p className={lead}>Grout is not decoration. It works with the waterproof membrane under your tiles to keep water where it belongs. Once grout cracks or turns porous, water ingress begins: moisture travels behind walls and under floors, feeding mould and musty odours long before a stain ever shows.</p>
          </SectionHead>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-14">
            <div className="space-y-7">
              {failCauses.map((c) => (
                <div key={c.title}>
                  <h3 className={cardTitle}>{c.title}</h3>
                  <p className={`${cardText} mt-1.5`}>{c.text}</p>
                  <Link href={c.href} className="mt-2 inline-block text-sm font-bold text-[#2F63CC] hover:underline">{c.link} →</Link>
                </div>
              ))}
            </div>
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
              <Image src="/shower-regrouting-bright-bathroom.webp" alt="Bright Melbourne bathroom with a freshly regrouted and resealed shower over a clean white base" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
            </div>
          </div>
          <div className="mx-auto mt-8 max-w-[1000px]">
            <Callout title="Why Surface Fixes Don’t Last">
              Smearing fresh silicone over old grout, or painting on a grout sealer, only masks the failure underneath. The cracked, porous grout keeps letting water through, so the mould, odours and leaks return, usually within months. The lasting fix is to remove the failed grout completely and rebuild the joint so the shower is watertight again.
            </Callout>
          </div>
        </Section>

        {/* 4. EPOXY VS CEMENT */}
        <Section id="epoxy-vs-cement">
          <SectionHead k="Choosing Grout" title="Epoxy Grout vs Cement Grout">
            <p className={lead}>Most showers use one of two grout types. The difference matters.</p>
          </SectionHead>
          <div className="mx-auto max-w-[1000px]">
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full min-w-[560px] border-collapse text-[15px]" aria-label="Epoxy grout and cement grout comparison">
                <thead>
                  <tr className="text-left">
                    <th scope="col" className="px-5 py-4 font-medium text-slate-500"><span className="sr-only">Feature</span></th>
                    <th scope="col" className="px-5 py-4 font-bold text-slate-900">Cement grout</th>
                    <th scope="col" className="bg-[#001F97] px-5 py-4 font-bold text-white">Epoxy grout</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map(([label, cement, epoxy]) => (
                    <tr key={label} className="border-t border-slate-200">
                      <th scope="row" className="px-5 py-4 text-left font-bold text-slate-900">{label}</th>
                      <td className="px-5 py-4 text-slate-600">{cement}</td>
                      <td className="bg-[#EEF3FF] px-5 py-4 font-bold text-[#001F97]">{epoxy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-8 space-y-3 md:text-center">
              <p className="text-[17px] leading-relaxed text-slate-600">Cement grout soaks up water, soap and dirt. Mould then grows in those pores, even when you clean often.</p>
              <p className="text-[17px] leading-relaxed text-slate-600">
                Epoxy grout is a resin. It does not absorb water. It costs more to install and takes more skill to apply, but it is made for constant moisture. That is what restores your shower’s waterproof integrity, sealing the grout lines where leaks start.{" "}
                <Link className={inlineLink} href="/epoxy-grout">Explore our epoxy grouting service.</Link>
              </p>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
              <Callout title="Why a Rushed Cement Regrout Fails Again">
                Cement grout works well in dry spots. It was never built for daily water contact. A quick cement regrout in a shower often looks fine for a while, then cracks and discolours again.
              </Callout>
              <Callout title="Why Isn’t Epoxy Used More Often?">
                Epoxy is harder to apply and sets faster, so it needs more experience to finish cleanly. Some tradespeople stay with cement because it is quicker for them, not because it suits your shower.
              </Callout>
            </div>
          </div>
        </Section>

        {/* 5. OLD BATHROOMS */}
        <Section id="old-bathrooms" alt>
          <SectionHead k="Older Homes" title="Can You Regrout an Old or Original Bathroom?" />
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              { t: "Yes, in Most Cases", d: "Age alone does not rule it out. The condition underneath matters.", c: "border-t-[#001F97]" },
              { t: "Tiles Stay, Grout Goes", d: "If your tiles are solid and the membrane has not failed, regrouting works on a bathroom from any decade. The tiles stay. Only the grout and silicone are replaced.", c: "border-t-[#2F63CC]" },
              { t: "We Check First", d: "If the membrane has failed, regrouting will not fix that for long. We check before we quote.", c: "border-t-[#FBBC04]" },
            ].map((x) => (
              <div key={x.t} className={`${card} border-t-4 ${x.c}`}>
                <h3 className={cardTitle}>{x.t}</h3>
                <p className={cardText}>{x.d}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* 6. REGROUT, RETILE OR REBUILD */}
        <Section id="regrout-retile-rebuild">
          <SectionHead k="Honest Advice" title="Regrout, Retile or Rebuild?">
            <p className={lead}>Not every shower needs the same fix. A good tradesperson tells you the truth, not the biggest job.</p>
          </SectionHead>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {fixOptions.map((o) => (
              <div key={o.pill} className={`${card} flex flex-col gap-2`}>
                <span className={`w-fit rounded px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${o.pillClass}`}>{o.pill}</span>
                <h3 className={cardTitle}>{o.title}</h3>
                <p className="text-base leading-relaxed text-slate-600">{o.text}</p>
                {o.pill === "Retile" && <Link href="/small-tiling-jobs" className="mt-auto pt-2 text-[15px] font-bold text-[#2F63CC] hover:underline">Explore small tiling jobs →</Link>}
              </div>
            ))}
          </div>
          <div className={`${box} mt-7 p-6 text-left sm:p-8`}>
            <h3 className={cardTitle}>Shower Grout Repair or a Full Regrout?</h3>
            <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <p className="text-base font-bold text-slate-900">A spot repair is enough when</p>
                <ul className="mt-3 space-y-2">
                  {["The damage sits in one small area", "The grout around it is firm and clean", "No mould is returning anywhere else"].map((x) => (
                    <li key={x} className="flex items-start gap-2.5 text-base text-slate-600">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FBBC04] text-[#0F172A]"><Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /></span>
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-base font-bold text-slate-900">A full regrout is the right fix when</p>
                <ul className="mt-3 space-y-2">
                  {["Cracks or gaps show in several places", "Mould keeps coming back after cleaning", "Grout feels soft, hollow or crumbly"].map((x) => (
                    <li key={x} className="flex items-start gap-2.5 text-base text-slate-600">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FBBC04] text-[#0F172A]"><Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /></span>
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-4 text-base leading-relaxed text-slate-600">Patching grout that is failing everywhere only buys a few months. We check the whole shower first and recommend the smaller job whenever it will actually last.</p>
          </div>
          <div className="mt-7 md:text-center">
            <Link href="/leaking-shower-repair" className="text-[15px] font-bold text-[#2F63CC] hover:underline">Read about leaking shower repair →</Link>
          </div>
        </Section>

        {/* 7. PROCESS */}
        <section id="process" className="scroll-mt-28 bg-slate-100 py-14 md:py-20">
          <div className={`${wrap} grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-14`}>
            <div>
              <p className={eyebrow}>Our Process</p>
              <h2 className={h2}>Our Regrouting Process</h2>
              <p className={lead}>Every job starts with understanding what’s actually happening, not a quick surface fix. The exact work can vary depending on the condition of your shower.</p>
              <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {processSteps.map((s, i) => (
                  <li key={s.title} className={`${box} p-5`}>
                    <div className="text-[32px] font-black leading-none text-[#2F63CC]">{String(i + 1).padStart(2, "0")}</div>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">{s.title}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-slate-600">{s.text}</p>
                  </li>
                ))}
              </ol>
              <p className="mt-6 border-l-[3px] border-[#FBBC04] pl-3 font-semibold text-slate-700">Eligible complete shower regrouting work is backed by a 10 year waterproof warranty.</p>
              <Link href="/contact" className={`${btnNavy} mt-6`}>Book Your Free Quote</Link>
            </div>
            <div className="grid grid-cols-1 gap-5">
              <figure>
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
                  <Image src="/shower-regrouting-process.webp" alt="Shower floor being prepared for regrouting, old grout cut out around the drain before new epoxy grout is applied" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
                </div>
                <figcaption className="mt-2 text-sm font-semibold text-slate-600">During: the old grout cut out and the floor prepared</figcaption>
              </figure>
              <figure>
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
                  <Image src="/epoxy-grout-floor-after.webp" alt="A finished Groutix shower floor after regrouting, fresh even grout joints around the drain" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
                </div>
                <figcaption className="mt-2 text-sm font-semibold text-slate-600">After: a finished floor, regrouted and resealed</figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* 9. INCLUDED */}
        <Section id="included" alt>
          <SectionHead k="Included" title="What’s Included in Every Groutix Regrout" />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {included.map((item) => (
              <li key={item} className={`${box} flex items-center gap-3 p-5`}>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FBBC04] text-[#0F172A]"><Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /></span>
                <span className="text-base font-bold leading-snug text-slate-900">{item}</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* COST */}
        <Section id="cost">
          <SectionHead k="Costs" title="What Does Shower Regrouting Cost in Melbourne?">
            <p className={lead}>Every shower is different, so an honest price needs a look at the job first. These are the things that move a quote up or down.</p>
          </SectionHead>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { t: "Shower size", d: "A compact ensuite has far fewer grout lines than a large double shower. More lines mean more removal, more grout and more time on site." },
              { t: "Tile size and type", d: "Small mosaic tiles can mean hundreds of joints in a single shower floor. Large format tiles have fewer lines but need careful work around every edge." },
              { t: "Epoxy or cement grout", d: "Epoxy costs more in materials and takes more skill to install, and it is the grout that lasts in a wet area. Cement costs less and suits dry areas better." },
              { t: "Silicone and seals", d: "Perimeter silicone and shower screen seals are often replaced in the same visit, so the whole shower is sealed, not just the grout lines." },
              { t: "Condition of the old grout", d: "Grout that is cracked through or hollow needs removal before new grout goes in. The worse the failure, the longer the preparation takes." },
              { t: "Damage under the tiles", d: "If water has already damaged the wall or floor under the tiles, that repair is separate work. We flag it before anything starts, never after." },
            ].map((f) => (
              <div key={f.t} className={`${box} p-6`}>
                <h3 className={cardTitle}>{f.t}</h3>
                <p className={`${cardText} mt-2`}>{f.d}</p>
              </div>
            ))}
          </div>
          <div className={`${box} mt-7 flex flex-col items-start gap-4 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between`}>
            <p className="max-w-[720px] text-base leading-relaxed text-slate-600"><strong className="text-slate-900">How our quotes work:</strong> send photos of your shower and we quote from what we can see. The price is fixed before work starts, and there is no obligation to go ahead.</p>
            <a href="#quote-form" className={`${btnNavy} shrink-0`}>Get My Free Quote</a>
          </div>
        </Section>

        {/* 10. DIY */}
        <Section id="diy">
          <SectionHead k="DIY" title="Is DIY Shower Regrouting Worth It?">
            <p className={lead}>DIY can work for a small job with no deeper damage. Most DIY jobs fail for the same reasons:</p>
          </SectionHead>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {diyMistakes.map((m, i) => (
              <div key={m.title} className={card}>
                <div className="text-[32px] font-black leading-none text-[#2F63CC]">{String(i + 1).padStart(2, "0")}</div>
                <h3 className={`${cardTitle} mt-2`}>{m.title}</h3>
                <p className={cardText}>{m.text}</p>
              </div>
            ))}
          </div>
          <p className={`${lead} mx-auto mt-8 max-w-3xl md:text-center`}>
            If you see damage past the grout, such as a stain on a ceiling below, get a professional to check first. Regrouting over a hidden leak only hides it for a while.
          </p>
        </Section>


        {/* 11b. WARRANTY */}
        <section className="scroll-mt-28 bg-[#001F97] py-14 text-white md:py-[72px]">
          <div className={`${wrap} grid grid-cols-1 items-center gap-8 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-12`}>
            <Image src="/groutix-official-warranty-seal.webp" alt="Groutix 10 Year Waterproof Warranty Guaranteed" width={150} height={144} className="h-[120px] w-[125px] object-contain" />
            <div>
              <p className={`${eyebrow} text-[#FBBC04]`}>The Groutix Guarantee</p>
              <h2 className={`${h2} text-white`}>Backed by a 10 Year Waterproof Warranty</h2>
              <p className="mt-3.5 max-w-[720px] text-[17px] leading-relaxed text-[#D6DCF5]">Every complete shower regrout is backed by our 10 year waterproof warranty, provided in writing with the job. It reflects how the work is done: failed grout removed and rebuilt with waterproof epoxy, never covered up with a surface fix.</p>
            </div>
            <a href="#quote-form" className={`${btnGold} shrink-0`}>Get Your Free Quote</a>
          </div>
        </section>

        {/* 12. REVIEWS */}
        <Section id="reviews">
          <SectionHead k="Customer Feedback" title="What Our Customers Say">
            <p className={lead}>Real feedback from homeowners we’ve helped across Melbourne and Victoria.</p>
          </SectionHead>
          <ReviewsMarquee reviews={reviews} />
          <div className="mt-6 text-center">
            <a href={googleReviewsUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-[#2F63CC] hover:underline">
              Read More Verified Reviews on Google <span className="font-extrabold text-[#FBBC04]">→</span>
            </a>
          </div>
          <div className={`${box} mt-8 flex flex-col items-start justify-between gap-5 p-7 md:flex-row md:items-center`}>
            <div>
              <h3 className={cardTitle}>Have a shower or grout problem that needs attention?</h3>
              <p className="mt-1 text-base text-slate-600">Tell us what’s happening and we’ll help you understand the right next step.</p>
            </div>
            <Link href="/contact" className={`${btnNavy} shrink-0`}>Get a Quote</Link>
          </div>
        </Section>

        {/* 14. PROPERTY MANAGERS */}
        <section id="property" className="scroll-mt-28 bg-[#001F97] py-14 text-white md:py-[72px]">
          <div className={`${wrap} grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-12`}>
            <div>
              <p className={`${eyebrow} text-[#FBBC04]`}>For Property Professionals</p>
              <h2 className={`${h2} text-white`}>Landlords, Agents and Property Managers</h2>
              <p className="mt-3.5 max-w-[760px] text-[17px] text-[#D6DCF5]">
                Homeowners call us when a shower starts to fail. Landlords and property managers call us before a new tenant moves in. Agents call us before a sale, because buyers notice mouldy grout fast.
              </p>
              <p className="mt-4 flex items-start gap-3 text-lg font-bold">
                <Home className="mt-1 h-5 w-5 shrink-0 text-[#FBBC04]" aria-hidden="true" />
                Most jobs are completed in a single visit, scheduled around tenants.
              </p>
            </div>
            <Link href="/real-estate-property-services" className={`${btnGold} shrink-0`}>Discuss a Property Job</Link>
          </div>
        </section>

        {/* GUIDES */}
        <Section id="guides">
          <SectionHead k="Helpful Guides" title="Guides From the Repair Team" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Link href="/guides/shower-still-leaking-after-regrouting" className={`${box} group block p-6 transition hover:-translate-y-0.5 hover:border-[#2F63CC] hover:shadow-[0_8px_20px_rgba(15,23,42,0.08)]`}>
              <h3 className={cardTitle}>Shower Still Leaking After Regrouting?</h3>
              <p className={cardText}>The six causes, from silicone that was never replaced to a failed waterproofing membrane, with simple checks and who fixes what.</p>
              <span className={inlineLink}>Read this guide</span>
            </Link>
            <Link href="/guides/shower-sealing-resealing-or-regrouting" className={`${box} group block p-6 transition hover:-translate-y-0.5 hover:border-[#2F63CC] hover:shadow-[0_8px_20px_rgba(15,23,42,0.08)]`}>
              <h3 className={cardTitle}>Shower Sealing, Resealing or Regrouting?</h3>
              <p className={cardText}>Three jobs get called shower sealing. What each one fixes, and a two minute check to see which one your shower needs.</p>
              <span className={inlineLink}>Read this guide</span>
            </Link>
          </div>
        </Section>

        {/* 15. RELATED PROBLEMS */}
        <Section id="related" alt>
          <SectionHead k="Related Services" title="Explore Our Other Services" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProblems.map((r) => (
              <Link key={r.href} href={r.href} className={`${box} group flex flex-col overflow-hidden text-slate-900 transition hover:-translate-y-0.5 hover:border-[#2F63CC] hover:shadow-[0_8px_20px_rgba(15,23,42,0.08)]`}>
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-200">
                  <Image src={r.img} alt={r.alt} fill sizes="(min-width:1024px) 33vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className={cardTitle}>{r.title}</h3>
                  <p className={`${cardText} mt-1.5`}>{r.text}</p>
                  <span className="mt-auto pt-3 text-sm font-bold text-[#2F63CC] group-hover:underline">Explore {r.title} →</span>
                </div>
              </Link>
            ))}
          </div>
        </Section>

        {/* 16. SERVICE AREAS (same layout as the homepage: map + live suburb check) */}
        <Section id="service-areas">
          <h2 className="mb-4 text-[clamp(26px,3vw,42px)] font-bold leading-tight tracking-[-0.01em] text-slate-900 lg:whitespace-nowrap">
            Which Melbourne Suburbs Do We Regrout?
          </h2>
          <p className="mb-8 max-w-[1000px] text-[17px] leading-relaxed text-slate-600">
            We regrout showers across inner and bayside Melbourne, including South Yarra, Toorak, Malvern, Armadale, Prahran, Hawthorn, Camberwell, Brighton, St Kilda, Richmond, Albert Park, Windsor, Elwood and Port Melbourne. We also service Geelong, Ballarat, Frankston, Lilydale, Yarra Glen and Kilmore. Not sure about your suburb? Use the suburb checker or see our{" "}
            <Link className={inlineLink} href="/locations">locations page</Link>.
          </p>
          <HomeAreasV2 />
        </Section>

        {/* 17. FAQ */}
        <Section id="faq" alt>
          <SectionHead title="Frequently Asked Questions" />
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(faqs.map((f) => ({ q: f.q, a: f.plain })))) }} />
          <FaqList items={faqs.map((f) => ({ q: f.q, a: f.a }))} />
          <div className="mt-7 text-center">
            <Link href="/contact" className={btnNavy}>Still Have Questions? Get a Free Quote</Link>
          </div>
        </Section>

        {/* 18. FINAL CTA (homepage style) */}
        <section className="bg-white py-14 md:py-20">
          <div className={wrap}>
            <div className="grid grid-cols-1 items-center gap-7 rounded-xl bg-[linear-gradient(120deg,#06124F_0%,#001F97_100%)] p-7 text-white sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:p-[52px]">
              <div>
                <h2 className={`${h2} text-white`}>Get Your Free Quote Today</h2>
                <p className="mt-3 text-[#D6DCF5]">Honest advice and workmanship you can rely on.</p>
                <p className="mt-1 text-[#D6DCF5]">Free quote · Tiles stay in place · 10 year waterproof warranty</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a href="#quote-form" className={`${btnGold} min-h-[54px] w-full sm:w-auto`}>Request A Quote</a>
                <a href={tel} className={`${btnGhost} min-h-[54px] w-full sm:w-auto`}><Phone className="h-4 w-4" aria-hidden="true" />{phone}</a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <MobileCallBar />
    </>
  );
}
