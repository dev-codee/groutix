"use client";
import HeroContactBadges from "@/components/HeroContactBadges";
import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import ReviewCard from "@/components/ReviewCard";
import { Phone, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroQuoteForm from "@/components/HeroQuoteForm";
import HeroBackground from "@/components/HeroBackground";
import AnimatedSection from "@/components/AnimatedSection";
import AnimatedImage from "@/components/AnimatedImage";
import type { Review } from "@/lib/reviews";
import TrustedMarquee from "@/components/TrustedMarquee";
import { useContact } from "@/components/SiteContentProvider";

const RELATED_SERVICE_LINKS: Record<string, string[]> = {
  "shower-regrouting": [
    "leaking-shower-repair",
    "epoxy-grout",
    "silicone-recaulking"
  ],
  "leaking-shower-repair": [
    "shower-regrouting",
    "shower-base-repair",
    "silicone-recaulking"
  ],
  "shower-base-repair": [
    "leaking-shower-repair",
    "shower-regrouting",
    "small-tiling-jobs"
  ],
  "balcony-leak-repairs": [
    "balcony-regrouting",
    "epoxy-grout",
    "tile-regrouting"
  ],
  "balcony-regrouting": [
    "balcony-leak-repairs",
    "epoxy-grout",
    "tile-regrouting"
  ],
  "tile-regrouting": [
    "epoxy-grout",
    "small-tiling-jobs",
    "silicone-recaulking"
  ],
  "silicone-recaulking": [
    "shower-regrouting",
    "leaking-shower-repair",
    "tile-regrouting"
  ],
  "epoxy-grout": [
    "shower-regrouting",
    "tile-regrouting",
    "balcony-regrouting"
  ],
  "small-tiling-jobs": [
    "tile-regrouting",
    "silicone-recaulking",
    "shower-base-repair"
  ]
};

const RELATED_SERVICE_NAMES: Record<string, string> = {
  "shower-regrouting": "Shower Regrouting",
  "leaking-shower-repair": "Leaking Shower Repair",
  "shower-base-repair": "Shower Base Repair",
  "balcony-leak-repairs": "Balcony Leak Repairs",
  "balcony-regrouting": "Balcony Regrouting",
  "tile-regrouting": "Tile Regrouting",
  "silicone-recaulking": "Silicone Recaulking",
  "epoxy-grout": "Epoxy Grouting",
  "small-tiling-jobs": "Small Tiling Jobs"
};

/* ─── Droplet bullet icon (matches real site) ─── */
const DropletIcon = () => (
  <svg width="12" height="18" viewBox="0 0 12 18" fill="none" className="flex-shrink-0 mt-0.5">
    <path d="M6 5V17C2.686 17 0 14.314 0 11C0 7.686 2.686 5 6 5Z" fill="#2F63CC" />
    <path d="M12 11C12 14.314 9.314 17 6 17V5C9.314 5 12 7.686 12 11Z" fill="#97B1E5" />
  </svg>
);

/* ─── Shared image placeholder ─── */
function ImgBox({ label, aspect = "aspect-[4/3]", className = "", src, objectFit = "object-cover", }: { label: string; aspect?: string; className?: string; src?: string; objectFit?: string }) {
  return (
    <div className={`relative ${aspect} w-full overflow-hidden ${className}`}>
      {src ? (
        <Image src={src} alt={label} fill className={objectFit} />
      ) : (
        <>
          <div className="absolute inset-0 bg-neutral-100 border border-neutral-200" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:20px_20px]" />
          <div className="relative z-10 flex h-full items-center justify-center text-center px-4">
            <div className="space-y-1">
              <p className="text-[12px] font-bold text-neutral-400 uppercase tracking-widest">{label}</p>
              <p className="text-[12px] text-neutral-300">Add photo manually</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MiniFixCarousel({ images }: { images: string[] }) {
  const [idx, setIdx] = useState(0);
  const total = images.length;
  const prev = () => setIdx((i) => (i - 1 + total) % total);
  const next = () => setIdx((i) => (i + 1) % total);
  const visibleImages = [images[idx], images[(idx + 1) % total], images[(idx + 2) % total]];

  return (
    <div className="space-y-6">
      <div className="grid min-w-0 grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
        {visibleImages.map((img, i) => (
          <AnimatedImage key={`${idx}-${i}`} delay={i * 0.1}>
            <ImgBox
              src={img}
              label={`Shower base repair photo ${idx + i + 1}`}
              aspect="aspect-[4/3]"
              className="rounded-sm"
            />
          </AnimatedImage>
        ))}
      </div>
      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={prev}
          className="h-9 w-9 rounded-sm bg-[#001F97] hover:bg-[#2F63CC] text-white flex items-center justify-center transition-colors"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          onClick={next}
          className="h-9 w-9 rounded-sm bg-[#001F97] hover:bg-[#2F63CC] text-white flex items-center justify-center transition-colors"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
        <div className="flex-1 max-w-[120px] h-1 bg-neutral-300 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#001F97] rounded-full transition-all duration-300"
            style={{ width: `${((idx + 1) / total) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}

/* ─── FAQ Accordion ─── */
function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.li
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="border border-neutral-200 bg-white cursor-pointer list-none"
      onClick={() => setOpen((o) => !o)}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <span className="font-semibold text-neutral-900 text-base leading-snug">{q}</span>
        {open ? <ChevronUp className="h-4 w-4 text-[#2F63CC] flex-shrink-0" /> : <ChevronDown className="h-4 w-4 text-neutral-400 flex-shrink-0" />}
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <p className="px-5 pb-4 text-base text-neutral-600 leading-relaxed border-t border-neutral-100 pt-3">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

/* ─── Mini service icon SVGs for request quote card section ─── */
const ShowerIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
    <rect width="32" height="32" rx="4" fill="#EEF2FF" />
    <path d="M8 14h16M8 14c0-4.418 3.582-8 8-8s8 3.582 8 8" stroke="#001F97" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M10 16v4M13 16v6M16 16v4M19 16v6M22 16v4" stroke="#2F63CC" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const SystemIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
    <rect width="32" height="32" rx="4" fill="#EEF2FF" />
    <rect x="8" y="8" width="7" height="7" rx="1" fill="#001F97" />
    <rect x="17" y="8" width="7" height="7" rx="1" fill="#2F63CC" />
    <rect x="8" y="17" width="7" height="7" rx="1" fill="#2F63CC" />
    <rect x="17" y="17" width="7" height="7" rx="1" fill="#001F97" />
  </svg>
);

const WarrantyIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
    <rect width="32" height="32" rx="4" fill="#EEF2FF" />
    <circle cx="16" cy="12" r="3" fill="#2F63CC" />
    <path d="M8 22c0-3 3.582-5 8-5s8 2 8 5" stroke="#001F97" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M11 25h10" stroke="#2F63CC" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const LeakIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
    <rect width="32" height="32" rx="4" fill="#EEF2FF" />
    <path d="M16 8c0 0-6 5-6 10a6 6 0 0012 0c0-5-6-10-6-10z" stroke="#001F97" strokeWidth="1.8" fill="#2F63CC" fillOpacity="0.3" />
  </svg>
);

const TileIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
    <rect width="32" height="32" rx="4" fill="#EEF2FF" />
    <rect x="8" y="8" width="6" height="6" rx="1" fill="#001F97" />
    <rect x="18" y="8" width="6" height="6" rx="1" fill="#2F63CC" />
    <rect x="8" y="18" width="6" height="6" rx="1" fill="#2F63CC" />
    <rect x="18" y="18" width="6" height="6" rx="1" fill="#001F97" />
    <line x1="16" y1="8" x2="16" y2="26" stroke="white" strokeWidth="1" />
    <line x1="8" y1="16" x2="26" y2="16" stroke="white" strokeWidth="1" />
  </svg>
);

const PropertyIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
    <rect width="32" height="32" rx="4" fill="#EEF2FF" />
    <path d="M16 8l8 6v10H8V14l8-6z" fill="#2F63CC" fillOpacity="0.3" stroke="#001F97" strokeWidth="1.8" strokeLinejoin="round" />
    <rect x="13" y="18" width="6" height="6" fill="#001F97" />
  </svg>
);

const pillarIcons: Record<string, React.ReactNode[]> = {
  "shower-regrouting": [<ShowerIcon key={0} />, <SystemIcon key={1} />, <WarrantyIcon key={2} />],
  "leaking-shower-repair": [<LeakIcon key={0} />, <SystemIcon key={1} />, <WarrantyIcon key={2} />],
  "tile-regrouting": [<TileIcon key={0} />, <SystemIcon key={1} />, <WarrantyIcon key={2} />],
  "real-estate-property-services": [<PropertyIcon key={0} />, <SystemIcon key={1} />, <WarrantyIcon key={2} />],
  "small-tiling-jobs": [<TileIcon key={0} />, <SystemIcon key={1} />, <WarrantyIcon key={2} />],
};

const serviceImageMap: Record<string, { hero?: string; fail?: string; fix?: string }> = {
  "shower-regrouting": {
    hero: "/img39.jpeg",
    fail: "/img73.jpeg",
    fix: "/img12.jpeg",
  },
  "shower-base-repair": {
    hero: "/img29.jpg",
    fail: "/img88.jpeg",
    fix: "/img31.jpg",
  },
  "tile-regrouting": {
    hero: "/img10.jpeg",
    fail: "/img16.jpeg",
    fix: "/img19.avif",
  },
  "leaking-shower-repair": {
    hero: "/img98.jpeg",
    fail: "/img97.jpeg",
    fix: "/img96.jpeg",
  },
  "small-tiling-jobs": {
    hero: "/img19.avif",
    fail: "/img83.jpeg",
    fix: "/img36.jpeg",
  },
  "balcony-leak-repairs": {
    hero: "/img77.jpeg",
    fail: "/img102.jpeg",
    fix: "/img76.jpeg",
  },
  "silicone-recaulking": {
    hero: "/img50.jpeg",
    fail: "/img94.jpeg",
    fix: "/img95.jpeg",
  },
  "epoxy-grout": {
    hero: "/img53.jpeg",
    fail: "/img56.jpeg",
    fix: "/img54.jpeg",
  },
  "real-estate-property-services": {
    hero: "/img75.jpeg",
    fail: "/img82.jpeg",
    fix: "/img2.jpeg",
  },
};

/* ─── Fail section badges by service ─── */
const failSectionBadges: Record<string, string[]> = {
  "shower-regrouting": ["UNPLEASANT ODOURS", "MOULD GROWTH", "DAMAGE BEYOND BATHROOM"],
  "leaking-shower-repair": ["WATER DAMAGES WALLS", "STRUCTURAL ROT", "MOULD & HYGIENE ISSUES"],
  "tile-regrouting": ["STAINED GROUT LINES", "WATER SEEPAGE", "LOOSE TILES"],
  "real-estate-property-services": ["SHOWER & WET-AREA INSPECTIONS", "EARLY LEAK DETECTION", "REDUCED REPAIR COSTS"],
  "small-tiling-jobs": ["CRACKED MEMBRANES", "DRUMMY TILES", "MOISTURE INTRUSION"],
};

/* ─── Image slider component (Image 2 style) ─── */
function PhotoSlider({ serviceTitle }: { serviceTitle: string }) {
  const [idx, setIdx] = useState(0);
  const sliderImages = ["/img12.jpeg", "/img13.jpeg", "/img14.jpeg", "/img15.jpeg", "/img58.jpeg", "/img59.jpeg"];
  const total = sliderImages.length;
  const prev = () => setIdx((i) => (i - 1 + total) % total);
  const next = () => setIdx((i) => (i + 1) % total);
  
  const visibleImages = [sliderImages[idx], sliderImages[(idx + 1) % total], sliderImages[(idx + 2) % total]];

  return (
    <div className="space-y-6">
      <div className="grid min-w-0 grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
        {visibleImages.map((img, i) => (
          <AnimatedImage key={`${idx}-${i}`} delay={i * 0.1}>
            <ImgBox
              src={img}
              label={`${serviceTitle} Photo ${idx + i + 1}`}
              aspect="aspect-[4/3]"
              className="rounded-sm"
            />
          </AnimatedImage>
        ))}
      </div>
      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={prev}
          className="h-9 w-9 rounded-sm bg-[#001F97] hover:bg-[#2F63CC] text-white flex items-center justify-center transition-colors"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          onClick={next}
          className="h-9 w-9 rounded-sm bg-[#001F97] hover:bg-[#2F63CC] text-white flex items-center justify-center transition-colors"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
        <div className="flex-1 max-w-[120px] h-1 bg-neutral-300 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#001F97] rounded-full transition-all duration-300"
            style={{ width: `${((idx + 1) / total) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}

/* ─── Detailed Quote Form (Image 3 style) ─── */
function DetailedQuoteForm() {
  const [sent, setSent] = useState(false);
  const [areas, setAreas] = useState<string[]>([]);
  const [heard, setHeard] = useState<string[]>([]);
  const [enquiries, setEnquiries] = useState<string[]>([]);
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    address: "", city: "", state: "", message: "",
  });

  const toggleArr = (arr: string[], val: string, setter: (a: string[]) => void) =>
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);

  const handle = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submit = (e: React.FormEvent) => { e.preventDefault(); setSent(true); };

  const inputCls = "w-full border border-neutral-300 px-3 py-2.5 text-base text-neutral-900 focus:outline-none focus:border-[#001F97] bg-white placeholder:text-neutral-400 transition-colors";
  const chipBtn = (label: string, arr: string[], setter: (a: string[]) => void) => (
    <button
      key={label}
      type="button"
      onClick={() => toggleArr(arr, label, setter)}
      className={`px-3 py-1.5 text-sm border rounded-sm font-medium transition-colors ${
        arr.includes(label)
          ? "bg-[#001F97] text-white border-[#001F97]"
          : "bg-[#F3F4F6] text-neutral-700 border-neutral-300 hover:border-[#001F97]"
      }`}
    >
      {label}
    </button>
  );

  if (sent) return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-emerald-50 border border-emerald-200 p-8 text-center rounded-sm"
    >
      <div className="text-xl font-black text-emerald-700 mb-2">Request Received!</div>
      <p className="text-base text-emerald-600">We'll contact you within 1 business hour.</p>
    </motion.div>
  );

  return (
    <form onSubmit={submit} className="space-y-4 bg-white p-6 shadow-lg border border-neutral-200">
      <div className="grid grid-cols-2 gap-3">
        <input required name="firstName" value={form.firstName} onChange={handle} className={inputCls} placeholder="First Name" />
        <input required name="lastName" value={form.lastName} onChange={handle} className={inputCls} placeholder="Last Name" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <input required type="email" name="email" value={form.email} onChange={handle} className={inputCls} placeholder="Email" />
        <input required name="phone" value={form.phone} onChange={handle} className={inputCls} placeholder="Phone" />
      </div>
      <input name="address" value={form.address} onChange={handle} className={inputCls} placeholder="Address" />
      <div className="grid grid-cols-2 gap-3">
        <input name="city" value={form.city} onChange={handle} className={inputCls} placeholder="City" />
        <div className="relative">
          <select name="state" value={form.state} onChange={handle} className={`${inputCls} appearance-none pr-8`}>
            <option value="">Select State</option>
            {["NSW", "VIC", "QLD", "SA", "WA", "TAS", "ACT", "NT"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-2 top-3 h-4 w-4 text-neutral-400 pointer-events-none" />
        </div>
      </div>
      <div>
        <p className="text-sm font-bold text-neutral-800 mb-2">What area/s are you looking to have serviced? *</p>
        <div className="flex flex-wrap gap-2">
          {["Main Bathroom", "Guest Bathroom", "Ensuite Bathroom", "Toilet", "Kitchen", "Laundry", "Balcony", "Other"].map((a) =>
            chipBtn(a, areas, setAreas)
          )}
        </div>
      </div>
      <div>
        <p className="text-sm font-bold text-neutral-800 mb-2">Is your enquiry about:</p>
        <div className="flex flex-wrap gap-2">
          {[
            "Shower cubicle only",
            "Entire shower regrout",
            "Shower base repair",
            "Waterproofing / leaking shower",
            "Tile repair / grout refresh",
            "Other",
          ].map((e) => chipBtn(e, enquiries, setEnquiries))}
        </div>
      </div>
      <textarea
        name="message"
        rows={3}
        value={form.message}
        onChange={handle}
        className={`${inputCls} resize-none`}
        placeholder="Tell us more about how we can help."
      />
      <div>
        <p className="text-sm font-bold text-neutral-800 mb-2">Where have you heard about us? *</p>
        <div className="flex flex-wrap gap-2">
          {["TV", "Radio", "Billboard", "Sponsorship", "Vehicle", "Flyer", "Friend or Family", "Real Estate Agent", "Other"].map((h) =>
            chipBtn(h, heard, setHeard)
          )}
        </div>
      </div>
      <button
        type="submit"
        className="w-full bg-[#001F97] hover:bg-[#2F63CC] text-white font-bold py-3.5 text-base tracking-wide transition-colors active:scale-95"
      >
        Submit Request
      </button>
    </form>
  );
}

const formatText = (text: string) => {
  const parts = text.split(/(\[y\].*?\[\/y\]|\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('[y]') && part.endsWith('[/y]')) {
      return (
        <span key={index} className="text-accent font-semibold">
          {part.slice(3, -4)}
        </span>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
};

export default function ServicePageTemplate({
  title,
  slug = "shower-regrouting",
  h1Desc,
  failHeading,
  failHeadingBlue,
  failText,
  fixHeading,
  fixHeadingBlue,
  fixText,
  pillars,
  processIntro,
  steps,
  workWithUsText,
  workWithUsBullets,
  warrantyText,
  faqs,
  reviews,
  fixBlueBoxText,
  workWithUsBlueBoxText,
  processBlueText,
  heroCards,
  trustedText,
  heroTitle,
  warrantyHeading,
  warrantyHeadingBlue,
  warrantyImage,
}: {
  title: string;
  slug?: string;
  h1Desc: string;
  failHeading: string;
  failHeadingBlue: string;
  failText: string;
  fixHeading: string;
  fixHeadingBlue: string;
  fixText: string;
  pillars: { title: string; desc: string }[];
  processIntro: string;
  steps: { title: string; desc: string }[];
  workWithUsText: string;
  workWithUsBullets: string[];
  warrantyText: string;
  faqs: { q: string; a: string }[];
  reviews: Review[];
  fixBlueBoxText?: string;
  workWithUsBlueBoxText?: string;
  processBlueText?: string;
  heroCards?: { title: string; desc: string }[];
  trustedText?: string;
  heroTitle?: string;
  warrantyHeading?: string;
  warrantyHeadingBlue?: string;
  warrantyImage?: string;
}) {
  const { phone, tel } = useContact();
  const icons = pillarIcons[slug] ?? [<SystemIcon key={0} />, <SystemIcon key={1} />, <WarrantyIcon key={2} />];
  const failBadges = failSectionBadges[slug] ?? ["UNPLEASANT ODOURS", "MOULD GROWTH", "DAMAGE BEYOND BATHROOM"];

  return (
    <>
      <Navbar />
      <main className="public-page pt-[110px] lg:pt-[125px]">
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
         className="text-white relative"
>
  <HeroBackground />
          <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-10 pt-16 pb-28 grid min-w-0 grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="space-y-6 pt-2"
            >
              <div className="w-12 h-12 flex items-center justify-center bg-white rounded-sm">
                {icons[0]}
              </div>
              <p className="text-[15px] font-black uppercase tracking-[0.2em] text-[#FBBC04]">Groutix</p>
<h1 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl md:text-5xl lg:text-[42px] xl:text-[48px]">
  {heroTitle ?? `${title} Services`}
</h1>
              <p className="text-white/85 text-base sm:text-base leading-relaxed max-w-xl">
                {h1Desc}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <HeroContactBadges />
                <a
                  href="#quote-form"
                  className="inline-flex items-center justify-center bg-accent text-[#001F97] hover:bg-white hover:text-[#001F97] font-black px-6 py-3.5 rounded-sm text-base transition-all active:scale-95 border-2 border-accent"
                >
                  Request A Quote
                </a>
              </div>
            </motion.div>
            <AnimatedImage className="w-full" delay={0.3}>
              <ImgBox src={serviceImageMap[slug]?.hero} label={`${title} Hero Image`} aspect="aspect-[4/3]" className={`img-glow rounded-sm shadow-lg bg-white/5 border-white/10${slug === "leaking-shower-repair" ? " border-4 border-transparent hover:border-accent transition-all duration-300" : ""}`} />
            </AnimatedImage>
          </div>

          <div className="absolute left-0 right-0 bottom-0 transform translate-y-1/2 px-4 sm:px-6 lg:px-10 z-10 pointer-events-none">
            <div className="max-w-[1460px] mx-auto grid min-w-0 grid-cols-1 md:grid-cols-3 gap-4 pointer-events-none">
              {(heroCards ? heroCards.map((c, i) => ({ title: c.title, desc: c.desc, icon: icons[i] ?? icons[0] })) : [
                { title: `Specialists in tile and bathroom ${title.toLowerCase()}`, desc: "", icon: icons[0] },
                { title: "Long-lasting solutions for worn or damaged areas", desc: "", icon: icons[1] },
                { title: "Backed by a 10 year waterproof warranty", desc: "", icon: icons[2] },
              ]).map((badge, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.4 + i * 0.1 }}
                  className="bg-white border border-neutral-200 rounded-sm p-5 shadow-lg flex items-center gap-4 text-neutral-900 hover:border-accent transition-colors relative overflow-hidden pointer-events-auto"
                >
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-accent to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300" />
                  <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center bg-accent/10 rounded-sm">
                    {badge.icon}
                  </div>
                  <div>
                    <p className="text-sm sm:text-base font-bold leading-snug">{badge.title}</p>
                    {badge.desc && <p className="text-xs sm:text-sm text-neutral-500 leading-snug mt-1">{badge.desc}</p>}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        <TrustedMarquee />

        <AnimatedSection className="bg-white py-16 lg:py-24">
          <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-10 grid min-w-0 grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-start">
            <AnimatedImage className="relative w-full">
              {serviceImageMap[slug]?.fail ? (
                <div className={`img-glow relative w-full overflow-hidden shadow-md transition-all duration-300 hover:shadow-xl${slug === "leaking-shower-repair" ? " border-4 border-transparent hover:border-accent rounded-sm" : " rounded-xl border-2 border-transparent hover:border-accent"}` }>
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-accent z-10 pointer-events-none" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-accent z-10 pointer-events-none" />
                  <div className="relative w-full">
                    <Image
                      src={serviceImageMap[slug]!.fail!}
                      alt="WHEN GROUT FAILS IMAGE"
                      width={800}
                      height={600}
                      className="w-full h-auto"
                    />
                  </div>
                </div>
              ) : (
                <ImgBox
                  src={undefined}
                  label="WHEN GROUT FAILS IMAGE"
                  aspect="aspect-[4/3]"
                  className="rounded-sm"
                />
              )}
            </AnimatedImage>
            <div className="space-y-6">
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-3xl lg:text-[40px] font-bold text-neutral-900 leading-tight"
              >
                {failHeading} <span className="text-accent">{failHeadingBlue}</span>
              </motion.h2>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="space-y-4 text-neutral-600 leading-relaxed text-base sm:text-[16px]"
              >
                {failText.split("\n\n").map((para, i) => <p key={i}>{formatText(para)}</p>)}
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
                className="flex flex-wrap gap-3 pt-4"
              >
                {failBadges.map((badge, i) => (
                  <div key={i} className="flex items-center gap-2 bg-[#F3F4F6] px-4 py-2.5 rounded-sm">
                    <div className="w-5 h-5 flex items-center justify-center bg-[#001F97] text-white rounded-full flex-shrink-0">
                      <Check className="w-3 h-3" />
                    </div>
                    <span className="text-[12px] font-bold text-neutral-800 tracking-wider">{badge}</span>
                  </div>
                ))}
              </motion.div>
            </div>
          </div>
        </AnimatedSection>

        {slug === "small-tiling-jobs" && <section className="bg-accent-light/40 py-10"><div className="mx-auto max-w-[1460px] px-4 sm:px-6 lg:px-10"><h2 className="text-2xl font-bold text-neutral-900">Tiles sound, grout worn?</h2><p className="mt-3 text-lg text-neutral-600">For worn grout across kitchen, laundry and bathroom floors, explore our <Link href="/tile-regrouting" className="font-bold text-accent underline">tile regrouting</Link> service. For peeling seals around tile edges and fixtures, see <Link href="/silicone-recaulking" className="font-bold text-accent underline">silicone replacement</Link>.</p></div></section>}

        <AnimatedSection className="bg-[#F3F4F6] py-16 lg:py-24">
          <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
            <div className="grid min-w-0 grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="space-y-5"
              >
                <h2 className="text-3xl lg:text-[40px] font-bold text-neutral-900 leading-tight">
                  {fixHeading} <span className="text-accent">{fixHeadingBlue}</span>
                </h2>
                <div className="space-y-4 text-neutral-600 leading-relaxed text-base sm:text-[16px]">
                  {fixText.split("\n\n").map((para, i) => <p key={i}>{formatText(para)}</p>)}
                </div>
              </motion.div>
              <AnimatedImage className="relative w-full group">
                {slug === "shower-base-repair" ? (
                  <MiniFixCarousel images={["/img89.jpeg", "/img90.jpeg", "/img92.jpeg"]} />
                ) : (
                  <ImgBox src={serviceImageMap[slug]?.fix} label="SPECIALIST FIX IMAGE" aspect="aspect-[4/3]" className={`img-glow rounded-sm${slug === "leaking-shower-repair" ? " border-4 border-transparent hover:border-accent transition-all duration-300" : ""}`} />
                )}
                {slug !== "shower-base-repair" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, x: 10 }}
                    whileInView={{ opacity: 1, y: 0, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3 }}
                    className="relative mt-4 mx-4 lg:mx-0 lg:absolute lg:bottom-[-20px] lg:right-[-20px] lg:left-auto lg:w-[350px] bg-[#001F97] text-white p-5 lg:p-6 shadow-xl z-10 rounded-sm opacity-100 transition-opacity duration-300 group-hover:opacity-0 pointer-events-none"
                  >
                    <p className="text-base font-bold leading-relaxed">
                      {fixBlueBoxText ?? "By removing failing grout and replacing it with durable materials designed for wet environments, we stop water penetration and restore the shower without removing tiles or undertaking a full bathroom renovation."}
                    </p>
                  </motion.div>
                )}
              </AnimatedImage>
            </div>
          </div>
        </AnimatedSection>

        <AnimatedSection className="bg-[#3D68D8] py-8 px-4 sm:px-6 lg:px-10">
          <div className="max-w-[1460px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <motion.h2
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="text-2xl font-black text-white"
            >
              Request A Quote
            </motion.h2>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="flex gap-3"
            >
              <a href="#quote-form" className="bg-white text-[#001F97] font-bold px-5 py-2.5 rounded-sm text-base hover:bg-accent hover:text-[#001F97] transition-colors active:scale-95 border-2 border-accent">
                Request A Quote
              </a>
              <a href={tel} className="flex items-center gap-2 bg-[#001F97] text-white font-bold px-5 py-2.5 rounded-sm text-base hover:bg-[#2F63CC] transition-colors border border-white/20 active:scale-95">
                <Phone className="h-4 w-4" /> {phone}
              </a>
            </motion.div>
          </div>
        </AnimatedSection>

        <AnimatedSection className="bg-[#F3F4F6] pb-16 px-4 sm:px-6 lg:px-10">
          <div className="max-w-[1460px] mx-auto">
            <div className="grid min-w-0 grid-cols-1 md:grid-cols-3 gap-6 pt-8">
              {pillars.map((p, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  whileHover={{ y: -4, transition: { duration: 0.3 } }}
                  className="bg-white border border-neutral-200 p-6 rounded-sm flex flex-col gap-4 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="w-10 h-10 flex items-center justify-center bg-[#EEF2FF] rounded-sm">
                    {icons[i]}
                  </div>
                  <div>
                    <h3 className="font-bold text-neutral-900 text-base mb-2">{p.title}</h3>
                    <p className="text-base text-neutral-600 leading-relaxed">{p.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </AnimatedSection>

        <AnimatedSection className="bg-white py-16 lg:py-24">
          <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-10 space-y-14">
            <div className="flex flex-col gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="space-y-4"
              >
                <h2 className="text-3xl lg:text-[40px] font-bold text-neutral-900 leading-tight">
                  Our <span className="text-accent">Process</span>
                </h2>
                <p className="text-[#2F63CC] text-lg font-bold leading-relaxed max-w-2xl">
                  {processBlueText ?? "Every silicone replacement follows a proven process to ensure the old sealant is completely removed, the surface is properly prepared, and the new silicone bonds for a long-lasting waterproof seal."}
                </p>
                <p className="text-neutral-600 text-base sm:text-base leading-relaxed max-w-xl">
                  {processIntro}
                </p>
              </motion.div>
            </div>
            <div className="grid min-w-0 grid-cols-1 md:grid-cols-3 gap-8">
              {steps.map((step, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-[#F8FAFC] border border-neutral-100 p-6 rounded-sm space-y-4 flex flex-col justify-between shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="inline-flex items-center justify-center h-8 w-8 bg-[#001F97] text-white font-black text-base">
                      {i + 1}
                    </div>
                    <h3 className="font-bold text-neutral-900 text-lg leading-snug">{step.title}</h3>
                    <p className="text-base text-neutral-500 leading-relaxed">
                      {i === 2
                        ? step.desc.split(/(10-year waterproof warranty)/i).map((part, j) =>
                            /(10-year waterproof warranty)/i.test(part)
                              ? <mark key={j} style={{ background: "#2F63CC", color: "#fff", borderRadius: "2px", padding: "0 3px", fontWeight: 700 }}>{part}</mark>
                              : part
                          )
                        : step.desc}
                    </p>
                  </div>
                  <div className="pt-2">
                    <ImgBox label={`Step ${i + 1} Image`} aspect="aspect-[16/10]" className="img-glow rounded-sm" src={i === 0 ? "/img87.jpeg" : i === 1 ? "/img85.jpeg" : "/img86.jpeg"} />
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Process Q&A */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.15 }}
              className="bg-[#F8FAFC] border border-neutral-100 rounded-sm shadow-sm overflow-hidden"
            >
              <div className="px-6 py-5 border-b border-neutral-100 bg-white flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center bg-[#001F97] text-white text-sm font-black rounded-sm">?</span>
                <h3 className="text-lg font-bold text-neutral-900">Common Questions About Our Process</h3>
              </div>
              {[
                {
                  q: "What Happens After I Contact Groutix?",
                  a: "Once you contact us, we'll discuss your requirements and determine the best way to assess your project. Depending on the job, we may provide a quote from photos or arrange an on-site inspection.",
                },
                {
                  q: "Do You Need To Inspect My Shower Before Providing A Quote?",
                  a: "Not always. Some jobs can be quoted from clear photos, while others may require an on-site inspection to accurately assess the condition and recommend the most suitable repair.",
                },
                {
                  q: "What Happens During The Inspection?",
                  a: "Your technician will inspect the tiled area, identify any visible issues, explain the cause of the problem, and recommend the most appropriate repair solution. You'll also have the opportunity to ask any questions before proceeding.",
                },
                {
                  q: "What Happens Once I Accept The Quote?",
                  a: "After your quote is accepted, we'll schedule a suitable date for the work. Your technician will complete the agreed repairs using professional materials and explain any aftercare or curing requirements before leaving.",
                },
                {
                  q: "Will I Receive A Quote Before Any Work Begins?",
                  a: "Yes. We provide a clear, detailed quote before any work starts, so you know exactly what repairs are recommended and what's included.",
                },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.05 * i }}
                  className={`flex gap-5 px-6 py-5 items-start${i < 4 ? " border-b border-neutral-100" : ""} group hover:bg-white transition-colors duration-200`}
                >
                  <span className="flex-shrink-0 mt-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-accent/10 text-accent font-black text-sm group-hover:bg-[#001F97] group-hover:text-white transition-colors duration-200">
                    {i + 1}
                  </span>
                  <div className="space-y-1.5">
                    <p className="font-bold text-neutral-900 leading-snug">{item.q}</p>
                    <p className="text-neutral-500 text-sm leading-relaxed">{item.a}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>

          </div>
        </AnimatedSection>

        <AnimatedSection className="bg-[#F3F4F6] py-16 lg:py-24">
          <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-3xl lg:text-[40px] font-bold text-neutral-900 leading-tight"
            >
              Client Reviews <span className="text-accent">& Testimonials</span>
            </motion.h2>
            <div className="grid min-w-0 grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.map((r, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                >
                  <ReviewCard review={r} className="w-full" />
                </motion.div>
              ))}
            </div>
          </div>
        </AnimatedSection>

        <AnimatedSection className="bg-white text-neutral-800 py-16 lg:py-24">
          <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-10 grid min-w-0 grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <AnimatedImage className="relative group">
              <ImgBox src={slug === "leaking-shower-repair" ? "/img99.jpeg" : "/img6.avif"} label="What You Get Image" aspect="aspect-[4/3]" className={`img-glow rounded-sm${slug === "leaking-shower-repair" ? " border-4 border-transparent hover:border-accent transition-all duration-300" : ""}`} />
              <motion.div
                initial={{ opacity: 0, y: 10, x: -10 }}
                whileInView={{ opacity: 1, y: 0, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 }}
                className="relative mt-4 mx-4 lg:mx-0 lg:absolute lg:bottom-[-20px] lg:right-[-20px] lg:left-auto lg:w-[350px] bg-[#001F97] text-white p-5 lg:p-6 shadow-xl z-10 rounded-sm opacity-100 transition-opacity duration-300 group-hover:opacity-0 pointer-events-none"
              >
                <p className="text-base font-bold leading-relaxed">
                  {workWithUsBlueBoxText ?? "With experienced technicians, specialist materials and a structured repair process, you can trust that your leaking shower is fixed properly."}
                </p>
              </motion.div>
            </AnimatedImage>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <h2 className="text-3xl lg:text-[40px] font-bold leading-tight">
                {slug === "real-estate-property-services" ? (
                  <>Why Property Managers Choose <span className="text-accent">Groutix</span></>
                ) : (
                  <>Why Homeowners Choose <span className="text-accent">Groutix</span></>
                )}
              </h2>
              <p className="text-neutral-600 text-base sm:text-base leading-relaxed">{workWithUsText}</p>
              <div className="grid min-w-0 grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {workWithUsBullets.map((bullet, i) => (
                  <div key={i} className="flex gap-3 items-start">
                    <DropletIcon />
                    <p className="text-base text-neutral-600 leading-relaxed font-semibold">{bullet}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </AnimatedSection>

        <AnimatedSection className="bg-white py-16 lg:py-24">
          <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-10 grid min-w-0 grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="space-y-5"
            >
              <h2 className="text-3xl lg:text-[40px] font-bold text-neutral-900 leading-tight">
                {warrantyHeading ? (
                  <>
                    {warrantyHeading} <span className="text-accent">{warrantyHeadingBlue}</span>
                  </>
                ) : (
                  <>
                    Our <span className="text-accent">Promise</span>
                  </>
                )}
              </h2>
              <div className="space-y-4 text-neutral-600 leading-relaxed text-base sm:text-[18px]">
                {warrantyText.split("\n\n").map((para, i) => <p key={i}>{formatText(para)}</p>)}
              </div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="flex gap-3 pt-2"
              >
                <a href={tel} className="inline-flex items-center gap-2 bg-[#001F97] hover:bg-[#001579] text-white font-bold px-6 py-3 rounded-sm text-base transition-colors active:scale-95">
                  <Phone className="h-4 w-4" /> {phone}
                </a>
                <a href="#quote-form" className="inline-flex items-center gap-2 bg-[#2F63CC] hover:bg-[#264FA3] text-white font-bold px-6 py-3 rounded-sm text-base transition-colors active:scale-95">
                  Request A Quote
                </a>
              </motion.div>
            </motion.div>
            <AnimatedImage className="relative w-full">
              <div className="img-glow relative w-full rounded-xl overflow-hidden shadow-md border-2 border-transparent hover:border-accent transition-all duration-300 hover:shadow-xl">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-accent z-10 pointer-events-none" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-accent z-10 pointer-events-none" />
                <ImgBox src={warrantyImage ?? (slug === "shower-base-repair" ? "/img91.jpeg" : "/img43.jpeg")} label="Warranty Image" aspect="aspect-[4/3]" className="rounded-xl" />
              </div>
              {slug === "silicone-recaulking" ? (
                <motion.div
                  initial={{ opacity: 0, y: 10, x: -10 }}
                  whileInView={{ opacity: 1, y: 0, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 }}
                  className="absolute bottom-[-20px] left-4 bg-[#001F97] text-white px-5 py-4 shadow-xl z-10 text-center border-t-4 border-accent rounded-sm flex items-center justify-center gap-2 max-w-[220px]"
                >
                  <p className="text-sm font-black uppercase tracking-wider leading-snug">
                    Premium Sanitary Silicone
                  </p>
                </motion.div>
              ) : slug !== "shower-base-repair" && !warrantyImage ? (
                <motion.div
                  initial={{ opacity: 0, y: 10, x: -10 }}
                  whileInView={{ opacity: 1, y: 0, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 }}
                  className="absolute bottom-[-20px] left-4 bg-[#001F97] text-white p-6 shadow-xl z-10 w-[190px] text-center border-t-4 border-[#2F63CC]"
                >
                  <div className="flex items-start justify-center gap-2">
                    <p className="text-[4rem] font-black leading-none">10</p>
                    <p className="text-[13px] font-black uppercase tracking-[0.6em] mt-2" style={{ writingMode: "vertical-rl" }}>
                      YEAR
                    </p>
                  </div>
                  <p className="text-[13px] font-black uppercase tracking-widest mt-2">DOUBT</p>
                  <p className="text-[13px] font-black uppercase tracking-widest">FREE</p>
                  <p className="text-[13px] font-black uppercase tracking-widest mt-2">WARRANTY</p>
                </motion.div>
              ) : null}
            </AnimatedImage>
          </div>
        </AnimatedSection>

        <AnimatedSection className="bg-[#F3F4F6] py-16 lg:py-20">
          <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-3xl lg:text-[38px] font-bold text-neutral-900 leading-tight"
              >
                Get Your<br />
                <span className="text-accent">Free Quote Today</span>
              </motion.h2>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="flex gap-3 flex-shrink-0"
              >
                <a href="#quote-form" className="bg-[#2F63CC] hover:bg-[#264FA3] text-white font-bold px-5 py-2.5 rounded-sm text-base transition-colors active:scale-95">
                  Request A Quote
                </a>
                <a href={tel} className="flex items-center gap-2 bg-[#001F97] hover:bg-[#2F63CC] text-white font-bold px-5 py-2.5 rounded-sm text-base transition-colors active:scale-95">
                  <Phone className="h-4 w-4" /> {phone}
                </a>
              </motion.div>
            </div>
            <PhotoSlider serviceTitle={title} />
          </div>
        </AnimatedSection>

        <AnimatedSection className="bg-white py-16 lg:py-24">
          <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-10">
            <div className="space-y-6 max-w-3xl mx-auto">
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-3xl lg:text-[40px] font-bold text-neutral-900 leading-tight text-center"
              >
                Frequently Asked <span className="text-accent">Questions</span>
              </motion.h2>
              <ul className="divide-y divide-neutral-200 border border-neutral-200 p-0">
                {faqs.map((faq, i) => (
                  <FaqItem key={i} q={faq.q} a={faq.a} />
                ))}
              </ul>
            </div>
          </div>
        </AnimatedSection>

        {(RELATED_SERVICE_LINKS[slug] ?? []).length > 0 && (
          <section className="bg-[#F3F4F6] py-12 lg:py-16">
            <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-10">
              <h2 className="text-3xl lg:text-[38px] font-bold text-neutral-900 text-center">
                Related <span className="text-accent">Services</span>
              </h2>
              <p className="mt-3 text-base text-neutral-600 text-center">
                Explore our related grout, tile and leak repair services in Melbourne.
              </p>
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(RELATED_SERVICE_LINKS[slug] ?? []).map((relatedSlug) => (
                  <Link
                    key={relatedSlug}
                    href={`/${relatedSlug}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-5 font-semibold text-neutral-900 hover:border-accent hover:text-accent transition-colors"
                  >
                    <span>{RELATED_SERVICE_NAMES[relatedSlug]}</span>
                    <ChevronRight className="h-5 w-5 flex-shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        <section id="quote-form" className="relative overflow-hidden bg-[#001F97]">
          <div className="absolute inset-0">
            <Image src="/img75.jpeg" alt="Request Quote Background" fill className="object-cover" />
          </div>
          <div className="relative z-10 max-w-[1460px] mx-auto grid min-w-0 grid-cols-1 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative min-h-[200px] lg:min-h-[600px] flex items-start pt-[50px] pr-[50px] pl-8 pb-8"
            >
              <h2 className="text-4xl lg:text-5xl font-black text-white leading-tight">
                Request A Quote
              </h2>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="p-8 lg:p-12 xl:p-16 flex items-center justify-center"
            >
              <div className="w-full max-w-xl">
                <HeroQuoteForm />
              </div>
            </motion.div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
