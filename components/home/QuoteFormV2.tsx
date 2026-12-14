"use client";

// Step-by-step quote / inspection form used in the V2 hero (homepage + V2 service pages).
// It sends exactly the same data to the same endpoints as components/HeroQuoteForm
// (/api/quote, /api/inspection-availability, /api/address-autocomplete, Cloudinary),
// so leads, bookings, the admin and the CRM keep working unchanged.
// HeroQuoteForm is untouched and is still used by the older pages.

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { CalendarDays, Camera, Check, ClipboardCheck, ImagePlus, Info, MapPin, X } from "lucide-react";
import { formatBytes, MAX_FILE_SIZE_BYTES, MAX_TOTAL_BYTES } from "@/lib/imageCompression";
import { trackEvent } from "@/lib/analytics";
import { formatSlotRange } from "@/lib/scheduling";
import { useContact } from "@/components/SiteContentProvider";
import QuoteChecklist, { emptyChecklist, type Checklist } from "@/components/QuoteChecklist";
import { DEFAULT_JOB_CHECKLIST_SETTINGS, JOB_CHECKLIST_COPY, sanitizeJobChecklistSettings, type JobChecklistSettings } from "@/lib/jobChecklistSettings";
import SmartQuoteChecklist, { smartPhotoInputId, smartPhotoReminders, type SmartPhotoReminder } from "./SmartQuoteChecklist";
import { cleanSmartAreas, parseSmartQuoteAreas, SMART_QUOTE_KEY, smartQuoteErrors, type SmartQuoteArea } from "@/lib/smartQuoteChecklist";
import type { QuoteBalcony } from "@/lib/quoteBalconies";
import { additionalAreaLabel, describeJobChecklist, jobChecklistErrors, type AdditionalShower } from "@/lib/quoteJobChecklist";
import { isCompletePropertyAddress, PROPERTY_ADDRESS_ERROR } from "@/lib/propertyAddress";

import { QUOTE_PHOTO_REQUIRED, WEBSITE_INSPECTION_NOTICE, WEBSITE_INSPECTIONS_PAUSED } from "@/lib/websiteQuoteIntake";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

type Mode = "insp" | "quote";
const DEFAULT_MODE: Mode = WEBSITE_INSPECTIONS_PAUSED ? "quote" : "insp";
const steps = ["details", "job"] as const;
type StepId = (typeof steps)[number];
type Tenant = { name: string; phone: string; email: string };
type Slot = { time: string; booked: boolean };
type Day = { date: string; label: string; slots: Slot[] };
type Availability =
  | { status: "idle" | "loading" | "error" }
  | { status: "ok"; days: Day[]; durationMinutes: number; zoneDay: string | null; suburb?: string }
  | { status: "outside"; reason: "coastal" | "outside" };

const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const FULL_WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const parseYmd = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dayLabel = (s: string) => {
  const d = parseYmd(s);
  return `${FULL_WD[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
};
const shortDay = (s: string) => {
  const d = parseYmd(s);
  return `${WD[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s()]{8,}$/;

const fieldBad = "border-red-500 bg-red-50/40";
const opt = "font-normal text-neutral-500";
const req = <span className="text-red-600" aria-hidden="true">*</span>;
const primaryBtn =
  "h-12 w-full rounded-xl bg-gradient-to-b from-[#2F63CC] to-[#001F97] text-base font-extrabold text-white shadow-[0_8px_18px_rgba(0,31,151,0.28)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2F63CC]/50 disabled:cursor-progress disabled:opacity-70";
const backBtn =
  "h-12 shrink-0 rounded-xl border-[1.5px] border-[#DBE3F0] bg-white px-4 text-sm font-semibold text-neutral-600 transition-colors hover:border-[#2F63CC] hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2F63CC]/40";
// Keep the label above the example or entered value inside the field.
const floatField =
  "peer h-12 w-full rounded-[10px] border-[1.5px] border-[#DBE3F0] bg-[#FBFCFE] px-3 pb-1 pt-[18px] text-[15px] text-neutral-900 placeholder:text-neutral-500 focus:border-[#2F63CC] focus:outline-none focus:ring-[3px] focus:ring-[#2F63CC]/15";
const floatLabel =
  "pointer-events-none absolute left-3 right-3 top-1.5 truncate text-[11px] font-semibold text-neutral-500 peer-focus:text-[#2F63CC]";

function FloatInput({ id, label: lbl, error, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: React.ReactNode; error?: string }) {
  return (
    <div className="min-w-0">
      <div className="relative">
        <input id={id} aria-invalid={!!error} {...props} className={`${floatField} ${error ? fieldBad : ""}`} />
        <label htmlFor={id} className={floatLabel}>{lbl}</label>
      </div>
      <FieldError msg={error} />
    </div>
  );
}

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <p role="alert" className="mt-1 text-[12px] leading-tight text-red-700">
      {msg}
    </p>
  );
}

function ChecklistBanner({ title }: { title: string }) {
  return (
    <div className="relative isolate mb-2.5 overflow-hidden rounded-xl border border-[#D9E5FF] border-b-2 border-b-[#F4B521] bg-[#F3F7FF] px-4 py-3 @container">
      <div aria-hidden="true" className="pointer-events-none absolute -right-14 -bottom-20 -z-10 h-32 w-64 -rotate-12 rounded-[50%] border-t-4 border-[#F4B521] bg-linear-to-r from-[#214FBA] to-[#001F97]" />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 @min-[420px]:flex-nowrap">
        <Image src="/logo.png" width={112} height={35} alt="Groutix" className="h-auto w-24 shrink-0 @min-[420px]:w-28" />
        <div className="flex w-full items-center gap-2 @min-[420px]:w-auto @min-[420px]:border-l @min-[420px]:border-[#D9E5FF] @min-[420px]:pl-4">
          <ClipboardCheck aria-hidden="true" className="h-7 w-7 shrink-0 text-[#001F97]" />
          <h2 className="min-w-0 text-base leading-tight font-extrabold text-[#101E55] @min-[420px]:text-lg">
            {title === JOB_CHECKLIST_COPY.banner ? <>
              Complete Our Checklist and Receive Your{" "}
              <span className="mt-1 inline-block rounded-md bg-[#001F97] px-2 py-0.5 text-white">
                Quote the <span className="text-[#FFD264]">Same Day!</span>
              </span>
            </> : title}
          </h2>
        </div>
      </div>
    </div>
  );
}

type ChecklistRequest = {
  leadId: string;
  token: string;
  revision: string;
  areas: SmartQuoteArea[];
  summaryNotes: string;
  customAnswers: Checklist["customAnswers"];
  photoCount: number;
  settings?: JobChecklistSettings;
};
type EditableArea = AdditionalShower & { id: number };

export default function QuoteFormV2({
  defaultService = "",
  idPrefix = "qf2",
  variant = "hero",
  checklistRequest,
  equalWidthAreaOptions,
}: {
  defaultService?: string;
  idPrefix?: string;
  variant?: "hero" | "modal";
  checklistRequest?: ChecklistRequest;
  equalWidthAreaOptions?: boolean;
} = {}) {
  // Unique element ids, so the hero form and the pop-up form can sit on the same page.
  const P = idPrefix;
  const { phone: phoneDisplay, tel } = useContact();
  const rootRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<Mode>(checklistRequest ? "quote" : DEFAULT_MODE);
  const useSmartChecklist = mode === "quote";
  const requiresPhoto = useSmartChecklist && !checklistRequest;
  const [isPM, setIsPM] = useState(false);
  const [step, setStep] = useState<StepId>(checklistRequest ? "job" : "details");
  const [loadedJobSettings, setLoadedJobSettings] = useState(checklistRequest?.settings);
  const initialJobSettings = checklistRequest?.settings;
  const jobSettings = loadedJobSettings ?? DEFAULT_JOB_CHECKLIST_SETTINGS;
  const showJobPhotos = !jobSettings.hiddenSections.includes("photos") && jobSettings.photoCategories.length > 0;
  useEffect(() => {
    if (initialJobSettings || step !== "job" || loadedJobSettings) return;
    const controller = new AbortController();
    fetch("/api/checklist-settings", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Could not load checklist settings");
        const published = await response.json();
        if (!controller.signal.aborted) setLoadedJobSettings(sanitizeJobChecklistSettings(published.settings));
      })
      .catch(() => { if (!controller.signal.aborted) setLoadedJobSettings(DEFAULT_JOB_CHECKLIST_SETTINGS); });
    return () => controller.abort();
  }, [initialJobSettings, loadedJobSettings, step]);
  const [checklist, setChecklist] = useState<Checklist>(() => checklistRequest
    ? { ...emptyChecklist, summaryNotes: checklistRequest.summaryNotes, customAnswers: checklistRequest.customAnswers }
    : emptyChecklist);
  const [smartAreas, setSmartAreas] = useState<SmartQuoteArea[]>(() => checklistRequest?.areas.length ? checklistRequest.areas : [{ type: "", answers: {} }]);
  const draftKey = `groutix-quote-draft:${checklistRequest ? `${checklistRequest.leadId}:${checklistRequest.revision}` : "website"}`;
  const loadedDraft = useRef(false);
  const [draftMessage, setDraftMessage] = useState("");
  useEffect(() => {
    if (!useSmartChecklist || step !== "job" || loadedDraft.current) return;
    const frame = requestAnimationFrame(() => {
      loadedDraft.current = true;
      try {
        const draft = parseSmartQuoteAreas(localStorage.getItem(draftKey));
        if (draft.length) setSmartAreas(draft);
      } catch { /* The form is usable with browser storage disabled. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [draftKey, step, useSmartChecklist]);
  const [additionalBalconies, setAdditionalBalconies] = useState<QuoteBalcony[]>([]);
  const [additionalShowers, setAdditionalShowers] = useState<EditableArea[]>([]);
  const nextAreaId = useRef(0);
  const [areaDraft, setAreaDraft] = useState<EditableArea | null>(null);
  const [areaErrors, setAreaErrors] = useState<Record<string, string>>({});

  const [leaking, setLeaking] = useState("");
  const [jobErrors, setJobErrors] = useState<Record<string, string>>({});

  const [data, setData] = useState({ firstName: "", lastName: "", agency: "", phone: "", email: "", address: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [tenants, setTenants] = useState<Tenant[]>([{ name: "", phone: "", email: "" }]);
  const [tenantIdx, setTenantIdx] = useState(0);
  const [tenantErrors, setTenantErrors] = useState<{ name?: string; phone?: string; email?: string }>({});

  const [availability, setAvail] = useState<Availability>({ status: "idle" });
  const [availFor, setAvailFor] = useState("");
  const availabilityRequest = useRef(0);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calMonth, setCalMonth] = useState<Date | null>(null);
  const [inspError, setInspError] = useState("");
  const [showHow, setShowHow] = useState(false);

  const [photos, setPhotos] = useState<{ file: File; category: string; area?: number; group?: string }[]>([]);
  const selectedPhotos = photos.filter(photo => useSmartChecklist === (photo.area !== undefined));
  const [photoError, setPhotoError] = useState("");
  const [photoCategory, setPhotoCategory] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);

  const [started, setStarted] = useState(false);
  const [photoAsk, setPhotoAsk] = useState<SmartPhotoReminder | "general" | null>(null);
  const photoAskRef = useRef<HTMLDialogElement>(null);
  const deferredPhotos = useRef(new Set<string>());
  const [photoMenu, setPhotoMenu] = useState(false);
  const photoMenuBtnRef = useRef<HTMLButtonElement>(null);
  const [captchaToken, setCaptchaToken] = useState("");
  const turnstileRef = useRef<TurnstileInstance>(null);
  const startedRef = useRef(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [done, setDone] = useState<null | { booked: string | null; mode: Mode }>(null);

  // Address autocomplete
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [activeSuggest, setActiveSuggest] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suggestionRequest = useRef(0);
  const [suggestionMessage, setSuggestionMessage] = useState("");
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [suggestionAttribution, setSuggestionAttribution] = useState("");

  const stepLabels: Record<StepId, string> = {
    job: "Job checklist",
    details: isPM ? "Manager details" : "Your details",
  };
  const stepIndex = steps.indexOf(step);
  const address = data.address.trim();
  const avail: Availability = availFor === address ? availability : { status: "idle" };

  const scrollTop = () => {
    const el = rootRef.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < 80) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const goTo = (s: StepId) => {
    setStep(s);
    requestAnimationFrame(scrollTop);
  };

  /* ---------- availability (same endpoint + rules as HeroQuoteForm) ---------- */
  const loadAvailability = useCallback(async (address: string, fresh = false) => {
    const request = ++availabilityRequest.current;
    if (fresh) {
      setDate("");
      setTime("");
    }
    setAvail({ status: "loading" });
    setAvailFor(address);
    try {
      const res = await fetch(`/api/inspection-availability?address=${encodeURIComponent(address)}&_=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const json = await res.json();
      if (request !== availabilityRequest.current) return;
      if (json.inServiceArea === false) {
        setDate("");
        setTime("");
        setAvail({ status: "outside", reason: json.zone === "coastal" ? "coastal" : "outside" });
      } else {
        const days: Day[] = (json.days || []).slice().sort((a: Day, b: Day) => a.date.localeCompare(b.date));
        setAvail({ status: "ok", days, durationMinutes: json.durationMinutes ?? 60, zoneDay: json.zoneDay || null, suburb: json.suburb });
        const firstOpen = days.find((d) => d.slots.some((s) => !s.booked));
        setDate((d) => (days.some((x) => x.date === d && x.slots.some((s) => !s.booked)) ? d : firstOpen?.date || ""));
        if (firstOpen) setCalMonth(parseYmd(firstOpen.date));
      }
    } catch {
      if (request === availabilityRequest.current) setAvail({ status: "error" });
    }
  }, []);

  useEffect(() => {
    if (mode !== "insp" || availFor === address || !isCompletePropertyAddress(address)) return;
    const timer = setTimeout(() => loadAvailability(address, true), 350);
    return () => clearTimeout(timer);
  }, [address, availFor, loadAvailability, mode]);

  /* ---------- address autocomplete ---------- */
  const fetchSuggestions = useCallback(async (q: string) => {
    const request = ++suggestionRequest.current;
    if (q.trim().length < 3) { setSuggestions([]); setSuggestOpen(false); setSuggestionLoading(false); return; }
    setSuggestionLoading(true);
    setSuggestionMessage("");
    try {
      const res = await fetch(`/api/address-autocomplete?input=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error("Address lookup unavailable");
      const json = await res.json();
      if (request !== suggestionRequest.current) return;
      const preds: string[] = json.predictions || [];
      setSuggestions(preds.slice(0, 5));
      setSuggestOpen(preds.length > 0);
      setActiveSuggest(-1);
      setSuggestionAttribution(json.attribution || "");
      setSuggestionMessage(json.message || "");
    } catch {
      if (request !== suggestionRequest.current) return;
      setSuggestions([]); setSuggestOpen(false);
      setSuggestionMessage("Address suggestions are unavailable. Enter your full street address, suburb, state and postcode.");
    } finally { if (request === suggestionRequest.current) setSuggestionLoading(false); }
  }, []);

  const onAddress = (v: string) => {
    suggestionRequest.current++;
    setSuggestions([]); setSuggestOpen(false); setSuggestionMessage(""); setSuggestionLoading(false);
    setData((p) => ({ ...p, address: v }));
    setCalendarOpen(false);
    setInspError("");
    if (errors.address) setErrors((e) => ({ ...e, address: "" }));
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(v), 300);
  };
  const pickSuggestion = (s: string) => {
    suggestionRequest.current++;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setData((p) => ({ ...p, address: s }));
    setCalendarOpen(false);
    setInspError("");
    setErrors((e) => ({ ...e, address: "" }));
    setSuggestions([]); setSuggestOpen(false); setSuggestionMessage(""); setSuggestionLoading(false);
  };

  /* ---------- validation ---------- */
  const validateJob = () => {
    const errors = useSmartChecklist
      ? smartQuoteErrors(cleanSmartAreas(smartAreas))
      : jobChecklistErrors(checklist, leaking, additionalBalconies, additionalShowers, jobSettings);
    setJobErrors(errors);
    return Object.keys(errors).length === 0;
  };
  const validateDetails = () => {
    const e: Record<string, string> = {};
    if (!data.firstName.trim()) e.firstName = isPM ? "Please enter the manager's first name" : "Please enter your first name";
    if (!data.lastName.trim()) e.lastName = "Please enter a last name";
    if (!PHONE_RE.test(data.phone.trim())) e.phone = "Enter a valid mobile, e.g. 0412 345 678";
    if (!EMAIL_RE.test(data.email.trim())) e.email = "Enter a valid email address";
    if (!isCompletePropertyAddress(data.address)) e.address = PROPERTY_ADDRESS_ERROR;
    setErrors(e);
    const first0 = Object.keys(e)[0];
    if (first0) document.getElementById(`${P}-${first0}`)?.focus();
    return !first0;
  };
  const validateTenants = () => {
    for (let i = 0; i < tenants.length; i++) {
      const t = tenants[i];
      const used = i === 0 || t.name.trim() || t.phone.trim() || t.email.trim();
      if (!used) continue;
      const e: { name?: string; phone?: string; email?: string } = {};
      if (!t.name.trim()) e.name = "Please enter the tenant's name";
      if (!PHONE_RE.test(t.phone.trim())) e.phone = "Enter a valid phone number";
      if (t.email.trim() && !EMAIL_RE.test(t.email.trim())) e.email = "Enter a valid email";
      if (Object.keys(e).length) {
        setTenantIdx(i);
        setTenantErrors(e);
        return false;
      }
    }
    setTenantErrors({});
    return true;
  };

  const next = () => {
    if (!validateDetails() || (isPM && !validateTenants()) || !validateInspection()) return;
    setStarted(true);
    setCalendarOpen(false);
    goTo("job");
  };
  const focusFirstJobError = () => {
    requestAnimationFrame(() => {
      const first = rootRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-checklist-invalid]');
      if (!first) return;
      first.focus({ preventScroll: true });
      first.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
  };
  const closePhotoAsk = () => {
    photoAskRef.current?.close();
    setPhotoAsk(null);
  };
  const submitChecklist = () => {
    if (loading) return;
    if (!validateJob()) {
      closePhotoAsk();
      focusFirstJobError();
      return;
    }
    if (requiresPhoto) {
      if (!selectedPhotos.length) {
        setPhotoError(QUOTE_PHOTO_REQUIRED);
        document.getElementById(P + "-quote-photos")?.focus();
        return;
      }
      void submit();
      return;
    }
    const reminder = useSmartChecklist
      ? smartPhotoReminders(smartAreas).find(({ area, group }) =>
        !deferredPhotos.current.has(smartPhotoInputId(P, area, group)) &&
        !selectedPhotos.some(photo => photo.area === area && photo.group === group))
      : showJobPhotos && !selectedPhotos.length && !checklistRequest?.photoCount ? "general" : null;
    if (reminder) {
      setPhotoAsk(reminder);
      return;
    }
    closePhotoAsk();
    void submit();
  };
  const uploadPhotosNow = () => {
    closePhotoAsk();
    if (photoAsk && photoAsk !== "general") {
      const picker = document.getElementById(smartPhotoInputId(P, photoAsk.area, photoAsk.group)) as HTMLInputElement | null;
      const section = picker?.closest("[data-smart-photo-section]");
      section?.querySelector<HTMLButtonElement>('button[aria-expanded="false"]')?.click();
      section?.scrollIntoView({ block: "center" });
      picker?.click();
      return;
    }
    document.getElementById(`${P}-photo-category`)?.focus();
  };
  const uploadPhotosLater = () => {
    if (photoAsk && photoAsk !== "general") {
      deferredPhotos.current.add(smartPhotoInputId(P, photoAsk.area, photoAsk.group));
      submitChecklist();
    } else {
      closePhotoAsk();
      if (validateJob()) void submit();
      else focusFirstJobError();
    }
  };
  const back = () => {
    closePhotoAsk();
    deferredPhotos.current.clear();
    setCalendarOpen(false);
    goTo("details");
  };

  /* ---------- photos (same limits as HeroQuoteForm) ---------- */
  // Some Android galleries / cloud pickers hand back image files with an empty
  // MIME type, so fall back to the file extension before calling a file "not an image".
  const IMAGE_EXT_RE = /\.(jpe?g|png|gif|webp|heic|heif|avif|bmp|tiff?)$/i;
  const isImageFile = (f: File) => f.type.startsWith("image/") || (f.type === "" && IMAGE_EXT_RE.test(f.name));

  // Forgiving picker: keep every usable photo and report only what was skipped,
  // instead of rejecting the whole selection because of one bad file.
  const addFiles = (list: FileList | File[], category = photoCategory, area?: number, group?: string) => {
    const files = Array.from(list);
    if (!files.length || !category) return;
    const notes: string[] = [];
    const images = files.filter((f) => {
      if (f.size > 0 && isImageFile(f)) return true;
      notes.push(`"${f.name}" isn't an image. It was skipped.`);
      return false;
    });
    const sized = images.filter((f) => {
      if (f.size <= MAX_FILE_SIZE_BYTES) return true;
      notes.push(`"${f.name}" is over the ${formatBytes(MAX_FILE_SIZE_BYTES)} per-photo limit. It was skipped.`);
      return false;
    });
    // No photo-count limit: customers can add as many photos as they like.
    // The per-photo size check above and the total size check below still apply.
    const picked = sized;
    let all = [...photos, ...picked.map(file => ({ file, category, area, group }))];
    let total = all.reduce((a, photo) => a + photo.file.size, 0);
    if (total > MAX_TOTAL_BYTES) {
      while (picked.length && total > MAX_TOTAL_BYTES) {
        const dropped = picked.pop() as File;
        total -= dropped.size;
        notes.push(`"${dropped.name}" would take the total over ${formatBytes(MAX_TOTAL_BYTES)}. It was skipped.`);
      }
      all = [...photos, ...picked.map(file => ({ file, category, area, group }))];
    }
    if (picked.length) {
      setPhotos(all);
      setPhotoAsk(null);
      trackEvent("photo_upload", { form: "quote_form_v2", photo_count: all.length });
    }
    setPhotoError(notes.join(" "));
  };
  const removePhoto = (i: number) => {
    setPhotos((p) => p.filter((_, x) => x !== i));
    setPhotoError("");
  };
  const thumbs = useMemo(() => photos.map(({ file }) => URL.createObjectURL(file)), [photos]);
  useEffect(() => () => thumbs.forEach((u) => URL.revokeObjectURL(u)), [thumbs]);
  const photoBytes = photos.reduce((a, photo) => a + photo.file.size, 0);

  // Tapping the upload box: on touch devices (phones/tablets) open the source
  // chooser popup first — jumping straight into the gallery picker leaves no way
  // to reach the camera. On desktop/laptop keep the one-click file dialog and
  // never show a camera option.
  const openPhotoPicker = () => {
    const touch = typeof window !== "undefined" && (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024);
    if (touch) setPhotoMenu(true);
    else fileRef.current?.click();
  };

  useEffect(() => {
    const dialog = photoAskRef.current;
    if (!photoAsk || !dialog) return;
    if (!dialog.open) dialog.showModal();
    else dialog.querySelector("button")?.focus();
  }, [photoAsk]);

  useEffect(() => {
    if (!photoMenu) return;
    photoMenuBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPhotoMenu(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [photoMenu]);

  /* ---------- submit ---------- */
  const canBook = mode === "insp" && avail.status === "ok" && avail.days.some((day) => day.slots.some((slot) => !slot.booked));
  const submitLabel = checklistRequest ? "Submit Checklist" : mode === "quote" ? "Get My Free Quote" : canBook ? "Book My Free Inspection" : "Submit Details";

  const validateInspection = () => {
    setInspError("");
    if (mode !== "insp") return true;
    if (avail.status === "idle" || avail.status === "loading") {
      setInspError("Loading inspection times, one moment…");
      return false;
    }
    if (canBook && (avail.status !== "ok" || !avail.days.some((day) => day.date === date && day.slots.some((slot) => slot.time === time && !slot.booked)))) {
      setInspError(!date ? "Please pick a day for your free inspection." : "Please choose an arrival time.");
      return false;
    }
    return true;
  };

  const submit = async () => {
    setSubmitError("");
    if (!checklistRequest && (!validateDetails() || (isPM && !validateTenants()) || !validateInspection())) { back(); return; }
    if (!checklistRequest && TURNSTILE_SITE_KEY && !captchaToken) {
      setSubmitError("Just a moment, we're checking you're not a robot. Please try again in a few seconds.");
      return;
    }
    setLoading(true);
    try {
      type Uploaded = { category: string; name: string; contentType: string; url: string; secureUrl: string; publicId: string; width?: number; height?: number; size: number; added: string };
      let uploaded: Uploaded[] = [];
      const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "hsg6orfs";
      const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "groutix";
      if (selectedPhotos.length && cloudName && preset) {
        try {
          uploaded = await Promise.all(
            selectedPhotos.map(async ({ file, category }) => {
              const fd = new FormData();
              fd.append("file", file);
              fd.append("upload_preset", preset);
              fd.append("folder", "groutix/quotes");
              const r = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${file.type === "application/pdf" || /\.pdf$/i.test(file.name) ? "raw" : "image"}/upload`, { method: "POST", body: fd });
              if (!r.ok) throw new Error(`Upload failed for ${file.name}`);
              const j = await r.json();
              return {
                category,
                name: file.name,
                contentType: file.type || "image/jpeg",
                url: j.secure_url || j.url,
                secureUrl: j.secure_url || j.url,
                publicId: j.public_id,
                width: j.width,
                height: j.height,
                size: j.bytes || file.size,
                added: new Date().toISOString(),
              };
            })
          );
        } catch (cldErr) {
          console.warn("Direct Cloudinary upload failed, falling back to standard submit:", cldErr);
          uploaded = [];
        }
      }

      const payload = new FormData();
      if (checklistRequest) {
        payload.append("token", checklistRequest.token);
        payload.append("revision", checklistRequest.revision);
      } else {
        if (isPM) {
          payload.append("customerType", "Property Manager");
          if (data.agency.trim()) payload.append("agency", data.agency.trim());
          const valid = tenants.filter(t => t.name.trim() || t.phone.trim());
          if (valid.length) payload.append("tenants", JSON.stringify(valid));
        }
        payload.append("firstName", data.firstName.trim());
        payload.append("lastName", data.lastName.trim());
        payload.append("email", data.email.trim());
        payload.append("phone", data.phone.trim());
        payload.append("address", data.address.trim());
        payload.append("quoteRequestMode", mode === "insp" ? "inspection" : "quote");
        payload.append("sourcePage", window.location.pathname);
        if (captchaToken) payload.append("cf-turnstile-response", captchaToken);
        if (canBook && date && time) {
          payload.append("inspectionDate", date);
          payload.append("inspectionTime", time);
        }
      }
      if (useSmartChecklist) {
        payload.append(SMART_QUOTE_KEY, JSON.stringify(cleanSmartAreas(smartAreas)));
        if (checklistRequest?.summaryNotes) payload.append("smartQuoteNotes", checklistRequest.summaryNotes);
      } else {
        const job = describeJobChecklist(checklist, leaking, additionalBalconies);
        payload.append("message", job.message);
        payload.append("areas", job.areas);
        payload.append("service", job.service);
        payload.append("enquiry", job.service);
        payload.append("damagedTiles", job.damagedTiles);
        payload.append("leaking", job.leaking);
        payload.append("checklist", JSON.stringify(job.quoteChecklist));
        if (additionalBalconies.length) payload.append("additionalBalconies", JSON.stringify(additionalBalconies));
        if (additionalShowers.length) {
          payload.append("additionalShowers", JSON.stringify(additionalShowers.map(({ checklist, leaking }) => ({ checklist, leaking }))));
        }
      }
      if (!useSmartChecklist && checklist.customAnswers.length) payload.append("checklistCustomAnswers", JSON.stringify(checklist.customAnswers));
      if (uploaded.length) payload.append("uploadedPhotos", JSON.stringify(uploaded));
      else selectedPhotos.forEach(({ file, category }) => {
        payload.append("photos", file);
        payload.append("photoCategory", category);
      });

      const endpoint = checklistRequest ? `/api/checklist/${encodeURIComponent(checklistRequest.leadId)}/job` : "/api/quote";
      const res = await fetch(endpoint, { method: "POST", body: payload });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        if (body.errors) setJobErrors(body.errors);
        if (body.settings) setLoadedJobSettings(sanitizeJobChecklistSettings(body.settings));
        // Slot taken between loading and submitting: reload live times and let them re-pick.
        if (body.slotConflict) {
          setTime("");
          setInspError(body.error || "That time is no longer available. Please pick another.");
          loadAvailability(address);
          back();
          turnstileRef.current?.reset();
          setCaptchaToken("");
          return;
        }
        if (body.errors) focusFirstJobError();
        throw new Error(body.error || "Something went wrong. Please try again.");
      }
      const result = await res.json();
      if (useSmartChecklist) {
        try { localStorage.removeItem(draftKey); } catch { /* Storage is optional. */ }
      }
      setDone({
        mode,
        booked: result.inspectionBooked && date && time && avail.status === "ok" ? `${dayLabel(date)}, ${formatSlotRange(time, avail.durationMinutes)}` : null,
      });
      if (!checklistRequest) trackEvent("quote_submit", { form: "quote_form_v2", mode });
      requestAnimationFrame(scrollTop);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      turnstileRef.current?.reset();
      setCaptchaToken("");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setDone(null);
    setMode(DEFAULT_MODE);
    setStep("details");
    setChecklist(emptyChecklist);
    setSmartAreas([{ type: "", answers: {} }]);
    setDraftMessage("");
    setAdditionalBalconies([]);
    setAdditionalShowers([]);
    setAreaDraft(null);
    setAreaErrors({});
    setIsPM(false);
    setLeaking("");
    setJobErrors({});
    setData({ firstName: "", lastName: "", agency: "", phone: "", email: "", address: "" });
    setErrors({});
    setTenants([{ name: "", phone: "", email: "" }]);
    setTenantIdx(0);
    setTenantErrors({});
    setPhotos([]);
    setPhotoCategory("");
    setPhotoError("");
    setDate("");
    setTime("");
    setCalendarOpen(false);
    setInspError("");
    setSubmitError("");
    closePhotoAsk();
    deferredPhotos.current.clear();
    setStarted(false);
    setCaptchaToken("");
    availabilityRequest.current++;
    setAvail({ status: "idle" });
    setAvailFor("");
  };

  const clearJobErrors = (fields: string[]) => {
    setJobErrors(current => {
      const next = { ...current };
      for (const field of fields) delete next[field];
      return next;
    });
  };

  const focusJobField = (fieldId: string) => {
    requestAnimationFrame(() => {
      const field = document.getElementById(fieldId);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: "center" });
    });
  };

  const openArea = (area?: EditableArea) => {
    setAreaDraft(area ?? { id: nextAreaId.current++, checklist: emptyChecklist, leaking: "" });
    const index = area ? additionalShowers.findIndex(item => item.id === area.id) : -1;
    const prefix = `shower-${index + 1}-`;
    setAreaErrors(index < 0 ? {} : Object.fromEntries(Object.entries(jobErrors)
      .filter(([field]) => field.startsWith(prefix))
      .map(([field, message]) => [field.slice(prefix.length), message])));
    focusJobField(`${P}-area-heading`);
  };

  const closeArea = () => {
    setAreaDraft(null);
    focusJobField(additionalShowers.some(area => area.id === areaDraft?.id)
      ? `${P}-edit-area-${areaDraft?.id}` : `${P}-add-area`);
  };

  const saveArea = () => {
    if (!areaDraft) return;
    const validation = jobChecklistErrors(areaDraft.checklist, areaDraft.leaking, [], [], jobSettings);
    if (Object.keys(validation).length) {
      setAreaErrors(validation);
      requestAnimationFrame(() => document.getElementById(`${P}-area-editor`)?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setAdditionalShowers(current => current.some(area => area.id === areaDraft.id)
      ? current.map(area => area.id === areaDraft.id ? areaDraft : area)
      : [...current, areaDraft]);
    const index = additionalShowers.findIndex(area => area.id === areaDraft.id);
    if (index >= 0) clearJobErrors(Object.keys(jobErrors).filter(field => field.startsWith(`shower-${index + 1}-`)));
    closeArea();
  };

  /* ---------- pieces ---------- */
  const input = (name: keyof typeof data, lbl: React.ReactNode, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <FloatInput
      id={`${P}-${name}`}
      label={lbl}
      value={data[name]}
      onChange={(e) => {
        setData((p) => ({ ...p, [name]: e.target.value }));
        if (errors[name]) setErrors((x) => ({ ...x, [name]: "" }));
      }}
      error={errors[name]}
      {...props}
    />
  );

  const days = avail.status === "ok" ? avail.days : [];
  const selectedDay = days.find((d) => d.date === date);
  const stripDays = (() => {
    if (!days.length) return [];
    const i = Math.max(0, days.findIndex((d) => d.date === date));
    const start = i >= 5 ? i - 4 : 0;
    return days.slice(start, start + 5);
  })();

  const pickDay = (d: string) => {
    setDate(d);
    setTime("");
    setInspError("");
  };

  const timeSelect = (id: string) =>
    selectedDay && avail.status === "ok" ? (
      <div className="mt-1.5">
        <label htmlFor={id} className="sr-only">Arrival time</label>
        <select
          id={id}
          value={time}
          onChange={(e) => { setTime(e.target.value); setInspError(""); }}
          className="h-10 w-full appearance-none rounded-[10px] border-[1.5px] border-[#CDD8EA] bg-[#FBFCFE] bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2212%22%20height=%228%22%20fill=%22none%22%20stroke=%22%231a2a8c%22%20stroke-width=%222%22%3E%3Cpath%20d=%22M1%201l5%205%205-5%22/%3E%3C/svg%3E')] bg-[length:12px_8px] bg-[right_14px_center] bg-no-repeat pl-3 pr-9 text-[15px] text-neutral-900 focus:border-[#1A2A8C] focus:outline-none focus:ring-[3px] focus:ring-[#2F63CC]/15"
        >
          <option value="">Choose arrival time for {dayLabel(selectedDay.date)}…</option>
          {selectedDay.slots.map((s) => (
            <option key={s.time} value={s.time} disabled={s.booked}>
              {formatSlotRange(s.time, avail.durationMinutes)}{s.booked ? " (Booked)" : ""}
            </option>
          ))}
        </select>
      </div>
    ) : null;

  const calendar = () => {
    const m = calMonth ?? (days[0] ? parseYmd(days[0].date) : new Date());
    const first = new Date(m.getFullYear(), m.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7;
    const count = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const ymd = (d: number) => `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const months = Array.from(new Set(days.map((d) => d.date.slice(0, 7))));
    const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`;
    const mi = months.indexOf(key);
    const navBtn = "flex h-8 w-8 items-center justify-center rounded-lg border-[1.5px] border-[#DBE3F0] text-lg leading-none text-neutral-600 disabled:opacity-30";
    return (
      <div>
        <div className="mb-1.5 flex items-center justify-between font-bold text-[#1A2A8C]">
          <button type="button" aria-label="Previous month" disabled={mi <= 0} onClick={() => mi > 0 && setCalMonth(parseYmd(`${months[mi - 1]}-01`))} className={navBtn}>‹</button>
          <span>{MONTH[m.getMonth()]} {m.getFullYear()}</span>
          <button type="button" aria-label="Next month" disabled={mi < 0 || mi >= months.length - 1} onClick={() => mi < months.length - 1 && setCalMonth(parseYmd(`${months[mi + 1]}-01`))} className={navBtn}>›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-neutral-500">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d}>{d}</span>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: lead }, (_, i) => <span key={`e${i}`} />)}
          {Array.from({ length: count }, (_, i) => {
            const v = ymd(i + 1);
            const ok = days.some((d) => d.date === v && d.slots.some((s) => !s.booked));
            const sel = v === date;
            return (
              <button key={v} type="button" disabled={!ok} aria-label={dayLabel(v)} aria-pressed={sel} onClick={() => pickDay(v)}
                className={`h-8 rounded-lg border-[1.5px] text-[13px] font-semibold ${
                  sel ? "border-[#1A2A8C] bg-[#1A2A8C] text-white" : ok ? "border-[#DBE3F0] bg-white text-neutral-900 hover:border-[#2F63CC]" : "border-transparent font-medium text-neutral-300"
                }`}>
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const nav = (cta: React.ReactNode) => (
    <div className="mt-auto flex gap-2 pt-3">
      {stepIndex > 0 && !checklistRequest && (
        <button type="button" onClick={back} disabled={loading} className={backBtn}>← Back</button>
      )}
      <div className="min-w-0 flex-1">{cta}</div>
    </div>
  );

  /* ---------- render ---------- */
  const jobPhotoPicker = showJobPhotos && (
    <div className="space-y-2"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        if (photoCategory) addFiles(event.dataTransfer.files);
        else setPhotoError("Choose a photo category first.");
      }}>
      <label className="block text-xs font-semibold" htmlFor={`${P}-photo-category`}>{jobSettings.copy.photoCategory}</label>
      <div className="flex flex-wrap gap-2">
        <select id={`${P}-photo-category`} value={photoCategory} onChange={(event) => { setPhotoCategory(event.target.value); setPhotoError(""); }}
          className="h-9 min-w-0 max-w-full grow basis-48 rounded-lg border border-[#DBE3F0] bg-white px-2 text-[13px]">
          <option value="">Choose a category</option>
          {jobSettings.photoCategories.map((category) => <option key={category}>{category}</option>)}
        </select>
        <button type="button" disabled={!photoCategory} onClick={openPhotoPicker}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#001F97] px-3 text-[13px] font-semibold text-white disabled:opacity-50">
          <ImagePlus className="h-4 w-4" aria-hidden="true" /> Add photos
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(event) => {
          if (event.target.files) addFiles(event.target.files);
          event.target.value = "";
        }} />
        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(event) => {
          if (event.target.files) addFiles(event.target.files);
          event.target.value = "";
        }} />
      </div>
      <FieldError msg={photoError} />
      {Boolean(checklistRequest?.photoCount) && <p className="text-xs text-neutral-600">{checklistRequest?.photoCount} existing photo(s) on your request.</p>}
      {selectedPhotos.length > 0 && <>
        <ul className="space-y-1" aria-label="Added photos">
          {photos.map(({ file, category, area }, index) => area === undefined && (
            <li key={thumbs[index]} className="flex items-center gap-2 text-xs">
              <span className="h-8 w-8 shrink-0 rounded bg-slate-100 bg-cover bg-center" style={{ backgroundImage: `url(${thumbs[index]})` }} />
              <span className="min-w-0 grow break-words"><strong>{category}</strong><br />{file.name}</span>
              <button type="button" onClick={() => removePhoto(index)} className="p-2" aria-label={`Remove photo ${index + 1}: ${file.name}`}>
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <p className="text-xs text-neutral-500">{formatBytes(photoBytes)} of {formatBytes(MAX_TOTAL_BYTES)}</p>
      </>}
    </div>
  );

  return (
    <div
      ref={rootRef}
      data-default-service={defaultService || undefined}
      className={`relative flex w-full scroll-mt-28 flex-col bg-white px-4 pb-3 pt-4 text-[15px] leading-[1.45] text-neutral-900 sm:px-6 ${
        variant === "modal"
          ? "min-h-[100dvh] pb-6 sm:min-h-0 sm:rounded-2xl sm:pb-3 sm:shadow-[0_24px_70px_rgba(0,0,0,0.45)]"
          : "rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.28)]"
      }`}
      aria-label="Request a quote"
      role="form"
    >
      {done ? (
        <div className="m-auto px-1 py-10 text-center" aria-live="polite">
          <div className="mx-auto mb-4 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <Check className="h-9 w-9" aria-hidden="true" />
          </div>
          <p className="mb-1.5 text-[15px] font-bold uppercase tracking-[1.5px] text-emerald-700">
            {done.booked ? "Inspection requested" : "Details received"}
          </p>
          <h3 className="mb-3 text-[26px] font-bold leading-tight text-[#001F97] sm:text-[28px]">Thank you for choosing Groutix</h3>
          <p className="mx-auto max-w-[420px] text-[17px] leading-relaxed text-slate-700">
            {done.booked ? (
              <>Your preferred inspection time, <strong>{done.booked}</strong>, has been received.</>
            ) : done.mode === "quote" ? (
              "Your quote request has been received. Our team will review it shortly."
            ) : (
              "Your details have been received. Our team will contact you to arrange your inspection."
            )}
          </p>
          <p className="mx-auto mt-2 max-w-[420px] text-[15px] leading-relaxed text-neutral-500">
            {done.booked ? "We'll keep that time wherever possible and only contact you if we need to arrange an alternative." : "We look forward to helping you."}
          </p>
          <p className="mt-4 text-lg font-bold text-neutral-900">Stay Sealed. Stay Smiling.</p>
          <p className="mt-5 text-[15px] text-neutral-500">Need it sooner?</p>
          <a href={tel} className="mt-2 inline-block rounded-xl border-[1.5px] border-[#1A2A8C] px-5 py-2.5 text-[17px] font-bold text-[#1A2A8C] hover:bg-[#EEF3FF]">
            Call {phoneDisplay}
          </a>
          {!checklistRequest && <button type="button" onClick={reset} className="mx-auto mt-4 block text-[15px] text-neutral-500 underline">
            Submit another request
          </button>}
        </div>
      ) : (
        <>
          {!areaDraft && (checklistRequest || step === "details") && (
            <h2 className="text-[20px] font-bold leading-tight text-[#001F97]">{checklistRequest ? jobSettings.copy.emailedTitle : "Request a Quote"}</h2>
          )}

          {!checklistRequest && !areaDraft && (
            <>
              {step === "details" ? WEBSITE_INSPECTIONS_PAUSED ? (
                <p className="my-3 rounded-lg bg-[#EEF3FF] px-3 py-2 text-xs text-[#001F97]">{WEBSITE_INSPECTION_NOTICE}</p>
              ) : <div className="mb-2.5 mt-3.5 grid grid-cols-2 gap-2.5">
                {([
                  ["quote", "Just get a quote", "Send details and photos"],
                  ["insp", "Book free inspection", "Pick a day, we come to you"],
                ] as const).map(([m, t, s]) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    disabled={loading}
                    onClick={() => {
                      setMode(m);
                      setInspError("");
                      setCalendarOpen(false);
                      if (!startedRef.current) {
                        startedRef.current = true;
                        trackEvent("form_start", { form: "quote_form_v2", mode: m });
                      }
                    }}
                    className={`relative rounded-xl border-[1.5px] px-3 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2F63CC]/40 ${
                      mode === m ? "border-[#001F97] bg-[#EEF3FF] shadow-[0_0_0_3px_rgba(47,99,204,0.15)]" : "border-[#DBE3F0] bg-white hover:border-[#2F63CC]"
                    }`}
                  >
                    {m === "insp" && (
                      <span className="absolute -top-2.5 right-2.5 rounded-[10px] bg-[#001F97] px-2 py-0.5 text-[10.5px] font-bold leading-tight text-white">Recommended</span>
                    )}
                    <strong className="block text-sm leading-snug">{t}</strong>
                    <span className="block text-xs leading-snug text-neutral-500">{s}</span>
                  </button>
                ))}
              </div> : loadedJobSettings && !useSmartChecklist ? <ChecklistBanner title={jobSettings.copy.banner} /> : null}

              <div className="mb-1.5 flex gap-1.5" aria-hidden="true">
                {steps.map((s, i) => (
                  <i key={s} className={`h-[5px] flex-1 rounded-sm transition-colors ${i <= stepIndex ? "bg-[#2F63CC]" : "bg-slate-200"}`} />
                ))}
              </div>
              <div className="mb-1 flex justify-between text-xs text-neutral-500" aria-live="polite">
                <span>Step {stepIndex + 1} of {steps.length} · {stepLabels[step]}</span>
                {step === "details" && <span>Just a few details</span>}
              </div>
            </>
          )}

          {/* STEP 1: DETAILS */}
          {step === "details" && (
            <div className="flex flex-1 flex-col gap-2.5 pt-2">
              <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-[#1F2D4D]"><input type="checkbox" checked={isPM} onChange={(e) => setIsPM(e.target.checked)} className="h-4 w-4 accent-[#001F97]" />I am a Property Manager / agent</label>
              <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
                {input("firstName", <>{isPM ? "Manager first name" : "First name"} {req}</>, { autoComplete: "given-name", placeholder: "e.g. Alex" })}
                {input("lastName", <>{isPM ? "Manager last name" : "Last name"} {req}</>, { autoComplete: "family-name", placeholder: "e.g. Taylor" })}
              </div>
              {isPM && input("agency", <>Real estate agency / company <span className="font-normal">(optional)</span></>, { autoComplete: "organization", placeholder: "e.g. Example Realty" })}
              <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
                {input("phone", <>{isPM ? "Manager mobile" : "Mobile"} {req}</>, { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "e.g. 0491 570 006" })}
                {input("email", <>{isPM ? "Manager email" : "Email"} {req}</>, { type: "email", autoComplete: "email", placeholder: "e.g. alex@example.com" })}
              </div>
              <div className="relative">
                <div className="relative">
                  <input
                    id={`${P}-address`}
                    value={data.address}
                    onChange={(e) => onAddress(e.target.value)}
                    onFocus={() => suggestions.length > 0 && setSuggestOpen(true)}
                    onBlur={() => setTimeout(() => setSuggestOpen(false), 150)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !(suggestOpen && activeSuggest >= 0)) { e.preventDefault(); setSuggestOpen(false); next(); return; }
                      if (!suggestOpen || !suggestions.length) return;
                      if (e.key === "ArrowDown") { e.preventDefault(); setActiveSuggest((i) => (i + 1) % suggestions.length); }
                      else if (e.key === "ArrowUp") { e.preventDefault(); setActiveSuggest((i) => (i - 1 + suggestions.length) % suggestions.length); }
                      else if (e.key === "Enter") { e.preventDefault(); pickSuggestion(suggestions[activeSuggest]); }
                      else if (e.key === "Escape") { e.preventDefault(); setSuggestOpen(false); }
                    }}
                    role="combobox"
                    aria-expanded={suggestOpen}
                    aria-controls={`${P}-address-list`}
                    aria-autocomplete="list"
                    aria-invalid={!!errors.address}
                    autoComplete="off"
                    placeholder="e.g. 12 Smith St, Richmond VIC 3121"
                    className={`${floatField} ${errors.address ? fieldBad : ""}`}
                  />
                  <label htmlFor={`${P}-address`} className={floatLabel}>Full address {req}</label>
                </div>
                {suggestOpen && (
                  <ul id={`${P}-address-list`} role="listbox" className="absolute left-0 right-0 top-full z-30 mt-0.5 max-sm:bottom-full max-sm:top-auto max-sm:mb-1 max-sm:mt-0 overflow-hidden rounded-[10px] border-[1.5px] border-[#DBE3F0] bg-white py-1 shadow-[0_10px_24px_rgba(15,23,42,0.16)]">

                    {suggestions.map((s, i) => (
                      <li key={s} role="option" aria-selected={i === activeSuggest}>
                        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pickSuggestion(s)}
                          className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13.5px] hover:bg-[#EEF3FF] ${i === activeSuggest ? "bg-[#EEF3FF]" : ""}`}>
                          <MapPin className="h-4 w-4 shrink-0 text-[#1A2A8C]" aria-hidden="true" />
                          {s}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {suggestionLoading && <p role="status" className="mt-1 text-[11px] text-neutral-500">Finding complete property addresses…</p>}
                {suggestionMessage && <p role="status" className="mt-1 text-[11px] text-amber-800">{suggestionMessage}</p>}
                {suggestOpen && suggestionAttribution && <p className="mt-1 text-[10px] text-neutral-500">Address suggestions: {suggestionAttribution}</p>}
                <FieldError msg={errors.address} />
                <p className="mt-1 text-[11px] text-neutral-500">Include the street number, street name, suburb, state and postcode.</p>
              </div>
              {isPM && (
                <section className="pt-2">
                  <h3 className="mb-2 text-sm font-bold">Tenant access details <small className={opt}>(so we can arrange access)</small></h3>
                  <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                    {tenants.map((_, i) => (
                      <button key={i} type="button" aria-pressed={i === tenantIdx} onClick={() => { setTenantIdx(i); setTenantErrors({}); }}
                        className={`min-h-8 rounded-full border-[1.5px] px-3 text-[13px] font-semibold ${i === tenantIdx ? "border-[#1A2A8C] bg-[#EEF3FF] text-[#1A2A8C]" : "border-[#DBE3F0] bg-white"}`}>
                        Tenant {i + 1}
                      </button>
                    ))}
                    {tenants.length < 6 && (
                      <button type="button" onClick={() => { setTenants((t) => [...t, { name: "", phone: "", email: "" }]); setTenantIdx(tenants.length); setTenantErrors({}); }}
                        className="min-h-8 rounded-full border-[1.5px] border-dashed border-[#B8C5DC] px-3 text-[13px] font-semibold text-[#2F63CC]">
                        + Add tenant
                      </button>
                    )}
                    {tenants.length > 1 && (
                      <button type="button" onClick={() => { setTenants((t) => t.filter((_, i) => i !== tenantIdx)); setTenantIdx(0); setTenantErrors({}); }}
                        className="ml-auto min-h-8 px-1 text-[12.5px] text-neutral-500 underline">Remove tenant {tenantIdx + 1}</button>
                    )}
                  </div>
                  {(() => {
                    const t = tenants[tenantIdx] ?? tenants[0];
                    const upd = (k: keyof Tenant, v: string) => {
                      setTenants((all) => all.map((x, i) => (i === tenantIdx ? { ...x, [k]: v } : x)));
                      if (tenantErrors[k]) setTenantErrors((e) => ({ ...e, [k]: undefined }));
                    };
                    return (
                      <div className="flex flex-col gap-2.5">
                        <FloatInput id={`${P}-tn`} label={<>Tenant {tenantIdx + 1} name {req}</>} placeholder="e.g. Jamie Lee" value={t.name} onChange={(e) => upd("name", e.target.value)} error={tenantErrors.name} />
                        <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
                          <FloatInput id={`${P}-tp`} type="tel" inputMode="tel" label={<>Tenant phone {req}</>} placeholder="e.g. 0491 570 006" value={t.phone} onChange={(e) => upd("phone", e.target.value)} error={tenantErrors.phone} />
                          <FloatInput id={`${P}-te`} type="email" label={<>Tenant email <span className="font-normal">(optional)</span></>} placeholder="e.g. jamie@example.com" value={t.email} onChange={(e) => upd("email", e.target.value)} error={tenantErrors.email} />
                        </div>
                      </div>
                    );
                  })()}
                </section>
              )}
              {mode === "insp" && (
                <section>
                  {!calendarOpen && (
                    <>
                      <div className="mb-1.5 mt-2 flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold">Choose your inspection day <small className={opt}>(free)</small></h3>
                        <button type="button" onClick={() => setShowHow((v) => !v)} aria-expanded={showHow} className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-semibold text-[#2F63CC] hover:underline">
                          <Info className="h-3.5 w-3.5" aria-hidden="true" /> How it works
                        </button>
                      </div>
                      {showHow && (
                        <p className="mb-1.5 rounded-xl border-[1.5px] border-[#2F63CC] bg-white px-3 py-2 text-[12.5px] text-slate-700">
                          Free on-site inspections are available across our service area. Addresses close to our base can be booked on most days; further out we visit one part of Melbourne per day, so you&apos;ll see the days our inspector is already in your area. For properties more than 50 km away, or in coastal areas, our team arranges the time with you directly.
                        </p>
                      )}
                    </>
                  )}
                  {avail.status === "idle" && !isCompletePropertyAddress(address) && (
                    <p className="text-[13px] text-neutral-600">Enter the full property address to see available inspection times.</p>
                  )}
                  {(avail.status === "loading" || (avail.status === "idle" && isCompletePropertyAddress(address))) && (
                    <div className="grid grid-cols-6 gap-1.5" role="status" aria-label="Loading available days">
                      {Array.from({ length: 6 }, (_, i) => <span key={i} className="h-[44px] animate-pulse rounded-[10px] bg-slate-100" />)}
                    </div>
                  )}
                  {avail.status === "error" && (
                    <div className="rounded-[10px] border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
                      We couldn&apos;t load inspection times just now. Submit your details and we&apos;ll call you to book a time.{" "}
                      <button type="button" onClick={() => loadAvailability(address, true)} className="font-bold underline">Try again</button>
                    </div>
                  )}
                  {avail.status === "outside" && (
                    <div className="rounded-[10px] border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
                      <b className="block text-sm">{avail.reason === "coastal" ? "Coastal area" : "More than 50 km from our base"}</b>
                      Online times aren&apos;t offered for this address. Submit your details and our team will arrange your inspection directly.
                    </div>
                  )}
                  {avail.status === "ok" && !canBook && (
                    <div className="rounded-[10px] border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
                      No online times are open in the next few weeks. Submit your details and we&apos;ll call you to book a time.
                    </div>
                  )}
                  {avail.status === "ok" && canBook && !calendarOpen && (
                    <>
                      {avail.zoneDay && !time && (
                        <p className="mb-1.5 rounded-lg bg-[#EEF3FF] px-2.5 py-1 text-xs text-[#1A2A8C]">
                          Our inspector visits {avail.suburb ? `the ${avail.suburb} area` : "your area"} on {avail.zoneDay}.
                        </p>
                      )}
                      <div className="grid grid-cols-6 gap-1.5">
                        {stripDays.map((d) => {
                          const dt = parseYmd(d.date);
                          const sel = d.date === date;
                          const full = !d.slots.some((s) => !s.booked);
                          return (
                            <button key={d.date} type="button" disabled={full} aria-pressed={sel} aria-label={dayLabel(d.date)} onClick={() => pickDay(d.date)}
                              className={`rounded-[10px] border-[1.5px] px-0.5 py-[3px] text-center transition-colors ${sel ? "border-[#1A2A8C] bg-[#1A2A8C] text-white" : "border-[#DBE3F0] bg-white hover:border-[#2F63CC] disabled:opacity-40"}`}>
                              <small className={`block text-[10.5px] ${sel ? "text-[#CFE0FF]" : "text-neutral-500"}`}>{WD[dt.getDay()]}</small>
                              <b className="block text-[15px] leading-tight">{dt.getDate()}</b>
                            </button>
                          );
                        })}
                        <button type="button" onClick={() => { setCalendarOpen(true); setCalMonth(date ? parseYmd(date) : parseYmd(days[0].date)); }}
                          className="rounded-[10px] border-[1.5px] border-[#2F63CC] bg-[#EEF3FF] px-0.5 py-[3px] text-center">
                          <small className="block text-[10.5px] text-neutral-500">More</small>
                          <CalendarDays className="mx-auto h-[19px] w-[19px] text-[#1A2A8C]" aria-hidden="true" />
                        </button>
                      </div>
                      {time && selectedDay ? (
                        <div className="mt-1.5 rounded-[10px] border border-[#BFE6D0] bg-[#EFFAF4] px-3 py-1">
                          <div className="flex items-center justify-between gap-2 text-[13px] leading-snug text-[#0F6B43]">
                            <span>✓ Preferred time: <b>{dayLabel(selectedDay.date)}, {formatSlotRange(time, avail.durationMinutes)}</b></span>
                            <button type="button" onClick={() => setTime("")} className="shrink-0 text-xs font-bold text-[#1A2A8C] underline">Change time</button>
                          </div>
                          <p className="text-[11px] leading-tight text-[#4B6B5C]">If this time becomes unavailable, our team will contact you to arrange an alternative.</p>
                        </div>
                      ) : (
                        timeSelect(`${P}-time`)
                      )}
                    </>
                  )}
                  {avail.status === "ok" && canBook && calendarOpen && (
                    <div className="mt-1.5">
                      <h3 className="mb-1 text-sm font-bold">Pick a date <small className={opt}>(free inspection)</small></h3>
                      {calendar()}
                      <h3 className="mb-0 mt-2 text-sm font-bold">Choose a time</h3>
                      {timeSelect(`${P}-cal-time`)}
                      <button type="button" onClick={() => setCalendarOpen(false)} className="mt-2 h-10 w-full rounded-[10px] bg-[#1A2A8C] text-sm font-bold text-white">
                        {date && time ? `Confirm ${shortDay(date)}, ${formatSlotRange(time, avail.durationMinutes)}` : "Back to days"}
                      </button>
                    </div>
                  )}
                  {inspError && <p role="alert" className="mt-1.5 text-[12.5px] font-medium text-red-700">{inspError}</p>}
                </section>
              )}
              {!calendarOpen && nav(<button type="button" onClick={next} className={primaryBtn}>Continue</button>)}
            </div>
          )}

          {/* STEP 2: JOB CHECKLIST */}
          {step === "job" && areaDraft && (
            <section id={`${P}-area-editor`} aria-labelledby={`${P}-area-heading`} className="space-y-2">
              <button type="button" onClick={closeArea} className={backBtn}>← Back to checklist</button>
              <h2 id={`${P}-area-heading`} tabIndex={-1} className="text-[20px] font-bold leading-tight text-[#001F97]">{jobSettings.copy.areaTitle}</h2>
              <p className="text-xs text-neutral-600">{jobSettings.copy.areaHint}</p>
              <QuoteChecklist id={`${P}-area`} checklist={areaDraft.checklist} leaking={areaDraft.leaking} errors={areaErrors} sectionsOnly settings={jobSettings}
                onChange={patch => {
                  setAreaDraft(current => current && { ...current, checklist: { ...current.checklist, ...patch } });
                  setAreaErrors(current => {
                    const next = { ...current };
                    for (const field of Object.keys(patch)) delete next[field];
                    for (const answer of patch.customAnswers ?? []) delete next[`custom-${answer.id}`];
                    if (patch.leakAreas?.length) delete next.location;
                    return next;
                  });
                }}
                onLeakChange={value => {
                  setAreaDraft(current => current && { ...current, leaking: value });
                  setAreaErrors(current => ({ ...current, leaking: "" }));
                }} />
              <button type="button" onClick={saveArea} className={primaryBtn}>Save area</button>
            </section>
          )}
          {step === "job" && !loadedJobSettings && <p role="status" className="py-3 text-sm text-neutral-600">Loading checklist…</p>}
          {step === "job" && !areaDraft && loadedJobSettings && (
            <div className="flex flex-1 flex-col pt-2">
              {!useSmartChecklist && jobSettings.copy.intro && <p className="mb-2 text-sm text-neutral-600">{jobSettings.copy.intro}</p>}
              {useSmartChecklist ? <>
                <SmartQuoteChecklist id={P} areas={smartAreas} errors={jobErrors} equalWidthAreaOptions={equalWidthAreaOptions}
                  photos={photos.flatMap(({ file, area, group }, index) => area !== undefined && group && thumbs[index]
                    ? [{ area, group, name: file.name, preview: thumbs[index], index }] : [])}
                  onAddPhotos={addFiles} onRemovePhoto={removePhoto}
                  onChange={(areas, resetArea, removed) => {
                    setSmartAreas(areas);
                    if (resetArea !== undefined) {
                      deferredPhotos.current.clear();
                      setPhotos(current => current.filter(photo => photo.area !== resetArea).map(photo =>
                        removed && photo.area !== undefined && photo.area > resetArea ? { ...photo, area: photo.area - 1 } : photo));
                    }
                    setDraftMessage("");
                    setJobErrors(current => Object.keys(current).length ? smartQuoteErrors(cleanSmartAreas(areas)) : current);
                  }} />
                {requiresPhoto && (
                  <div className="mt-2 space-y-2 rounded-lg border border-[#DBE3F0] p-2.5">
                    <label htmlFor={P + "-quote-photos"} className="block text-sm font-semibold">Job photos</label>
                    <p id={P + "-quote-photo-hint"} className="text-xs text-neutral-600">Add at least one photo here or in an area checklist above.</p>
                    <input id={P + "-quote-photos"} type="file" accept="image/*" multiple
                      aria-describedby={P + "-quote-photo-hint"} aria-invalid={photoError === QUOTE_PHOTO_REQUIRED || undefined}
                      className="block w-full text-xs file:mr-2 file:rounded-md file:border-0 file:bg-[#EEF3FF] file:px-2 file:py-1.5 file:font-semibold file:text-[#001F97]"
                      onChange={event => {
                        if (event.target.files) addFiles(event.target.files, "Job photos", -1);
                        event.target.value = "";
                      }} />
                    {photos.some(photo => photo.area === -1) && <ul className="space-y-1" aria-label="General job photos">
                      {photos.map(({ file, area }, index) => area === -1 && (
                        <li key={thumbs[index]} className="flex items-center gap-2 text-xs">
                          <span className="min-w-0 grow break-words">{file.name}</span>
                          <button type="button" onClick={() => removePhoto(index)} aria-label={"Remove " + file.name} className="p-1">
                            <X className="size-4" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>}
                  </div>
                )}
                <FieldError msg={photoError} />
                {Object.keys(jobErrors).length > 0 && <p role="alert" className="mt-2 rounded-lg border border-red-200 bg-red-50 p-2 text-xs font-semibold text-red-800">
                  Please complete the highlighted required information.
                </p>}
              </> : <>
                <QuoteChecklist
                  id={P}
                  settings={jobSettings}
                  checklist={checklist}
                  leaking={leaking}
                  additionalBalconies={additionalBalconies}
                  onBalconiesChange={(balconies) => {
                    setAdditionalBalconies(balconies);
                    setJobErrors((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith("balcony-"))));
                  }}
                  photos={jobPhotoPicker}
                  errors={jobErrors}
                  onChange={(patch) => {
                    setChecklist((current) => ({ ...current, ...patch }));
                    clearJobErrors([...Object.keys(patch), ...(patch.leakAreas?.length ? ["location"] : []), ...(patch.customAnswers ?? []).map(answer => `custom-${answer.id}`)]);
                  }}
                  onLeakChange={(value) => {
                    setLeaking(value);
                    clearJobErrors(["leaking"]);
                  }}
                />
                {additionalShowers.length > 0 && (
                  <ul className="mt-3 divide-y divide-[#DBE3F0] rounded-lg border border-[#DBE3F0]" aria-label="Additional areas">
                    {additionalShowers.map((area, index) => {
                      const label = additionalAreaLabel(area, index);
                      const needsReview = Object.keys(jobErrors).some(field => field.startsWith(`shower-${index + 1}-`));
                      return (
                        <li key={area.id} className="flex flex-wrap items-center justify-between gap-x-3 px-3 py-1.5">
                          <span className="text-sm font-semibold">{label}{needsReview && <span className="ml-2 text-xs text-red-700">Review answers</span>}</span>
                          <div className="flex items-center gap-3">
                            <button id={`${P}-edit-area-${area.id}`} type="button" aria-label={`Edit ${label.toLowerCase()}`} onClick={() => openArea(area)}
                              disabled={loading} className="min-h-9 text-xs font-semibold text-[#001F97] underline">Edit</button>
                            <button type="button" aria-label={`Remove ${label.toLowerCase()}`} disabled={loading} onClick={() => {
                              setAdditionalShowers(current => current.filter(item => item.id !== area.id));
                              clearJobErrors(Object.keys(jobErrors).filter(field => field.startsWith("shower-")));
                              focusJobField(`${P}-add-area`);
                            }} className="min-h-9 text-xs font-semibold text-red-700 underline">Remove</button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <button id={`${P}-add-area`} type="button" disabled={loading} onClick={() => openArea()}
                  className="mt-2 min-h-10 w-full cursor-pointer rounded-lg border border-[#2F63CC] bg-[#EEF3FF] px-3 text-[13px] font-semibold text-[#001F97] hover:bg-[#DCE8FF]">
                  + {jobSettings.copy.addArea}
                </button>
              </>}
              {photoAsk && (
                <dialog ref={photoAskRef} data-qf-popup aria-labelledby={`${P}-photo-ask`} aria-describedby={`${P}-photo-ask-note`}
                  onCancel={() => closePhotoAsk()}
                  className="m-auto w-11/12 max-w-sm rounded-xl border border-[#DBE3F0] bg-white p-5 shadow-xl backdrop:bg-[#0A123F]/50">
                  <h3 id={`${P}-photo-ask`} className="text-base font-bold text-[#001F97]">
                    {photoAsk === "general" ? "No photos attached" : photoAsk.title}
                  </h3>
                  <p id={`${P}-photo-ask-note`} className="mt-1.5 text-sm text-neutral-600">
                    {photoAsk === "general"
                      ? "Photos help us prepare a more accurate quote. You can upload them now or submit your request and send them later."
                      : <>
                        <strong>{photoAsk.areaLabel}{photoAsk.area > 0 ? ` · Additional area ${photoAsk.area}` : ""}</strong>
                        {photoAsk.group === "shower" ? ". Add a full shower photo or a close-up." : ". Add a photo of the leak, water marks, or affected tiles."}
                      </>}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" onClick={uploadPhotosNow} className="inline-flex min-h-10 grow items-center justify-center gap-1.5 rounded-lg bg-[#001F97] px-3 text-sm font-semibold text-white">
                      <ImagePlus className="h-4 w-4" aria-hidden="true" /> Upload now
                    </button>
                    <button type="button" onClick={uploadPhotosLater} className="min-h-10 grow rounded-lg border border-[#DBE3F0] px-3 text-sm font-semibold text-[#001F97]">
                      Upload later
                    </button>
                  </div>
                </dialog>
              )}
              {submitError && <p role="alert" className="mt-2 rounded-lg bg-red-50 px-2.5 py-2 text-[13px] text-red-700">{submitError}</p>}
              {useSmartChecklist ? nav(
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={loading} onClick={() => {
                    try {
                      localStorage.setItem(draftKey, JSON.stringify(cleanSmartAreas(smartAreas)));
                      setDraftMessage("Draft saved on this device.");
                    } catch {
                      setDraftMessage("Browser storage is unavailable.");
                    }
                  }} className="min-h-10 rounded-lg border border-[#b8d4ff] bg-[#eef5ff] px-3 text-sm font-bold text-[#0755bc]">Save Draft</button>
                  <button type="button" onClick={submitChecklist} disabled={loading}
                    className="min-h-10 grow rounded-lg bg-linear-to-r from-[#0753c8] to-[#087ce9] px-3 text-sm font-bold text-white disabled:opacity-50">
                    {loading ? "Sending…" : "Get My Free Quote"}
                  </button>
                </div>
              ) : nav(
                <button type="button" onClick={submitChecklist} disabled={loading} className={primaryBtn}>
                  {loading ? "Sending…" : submitLabel}
                </button>
              )}
              {useSmartChecklist && draftMessage && <p role="status" className="mt-2 rounded-lg bg-green-50 p-2 text-xs text-green-800">{draftMessage}</p>}
            </div>
          )}

          {/* Photo source chooser (mobile/tablet only): the box tap — and the reminder
              popup's Upload button — open this instead of jumping straight into the
              gallery picker, which has no camera option. Never shown on desktop. */}
          {photoMenu && (
            <div className="absolute inset-0 z-40 flex items-end justify-center rounded-2xl bg-[#0A123F]/45 p-4 backdrop-blur-[2px] sm:items-center" onClick={() => setPhotoMenu(false)}>
              <div role="dialog" aria-modal="true" data-qf-popup aria-labelledby={`${P}-photo-menu`} onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[380px] rounded-2xl bg-white p-5 text-center shadow-[0_20px_50px_rgba(0,0,0,0.35)]">
                <h3 id={`${P}-photo-menu`} className="text-lg font-bold text-[#001F97]">Add photos</h3>
                <p className="mt-1.5 text-sm text-slate-600">Take a new photo or pick from your gallery.</p>
                <button ref={photoMenuBtnRef} type="button" onClick={() => { setPhotoMenu(false); camRef.current?.click(); }}
                  className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#2F63CC] to-[#001F97] text-[15px] font-bold text-white">
                  <Camera className="h-4 w-4" aria-hidden="true" /> Take a photo
                </button>
                <button type="button" onClick={() => { setPhotoMenu(false); fileRef.current?.click(); }}
                  className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#DBE3F0] text-[15px] font-semibold text-neutral-700 hover:border-[#2F63CC] hover:text-neutral-900">
                  <ImagePlus className="h-4 w-4" aria-hidden="true" /> Pick from gallery
                </button>
                <button type="button" onClick={() => setPhotoMenu(false)}
                  className="mt-2 h-10 w-full rounded-xl text-sm font-semibold text-neutral-500 hover:text-neutral-800">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Bot check: loads once the visitor moves past the contact details step. */}
          {TURNSTILE_SITE_KEY && started && (
            <div className="mt-1 empty:hidden">
              <Turnstile
                ref={turnstileRef}
                siteKey={TURNSTILE_SITE_KEY}
                onSuccess={(t) => { setCaptchaToken(t); setSubmitError(""); }}
                onExpire={() => setCaptchaToken("")}
                onError={() => setCaptchaToken("")}
                options={{ theme: "light", size: "flexible", appearance: "interaction-only" }}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
