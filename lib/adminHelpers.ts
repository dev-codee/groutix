// Pure helpers for the admin CRM — no React dependencies.
// Row components and page.tsx both import from here.

import type { Lead } from "@/components/admin/types";
import type { Role } from "./roles";
import type { StageGroup } from "./pipeline";
import { STAGES, FIELD_STATUSES, STATUS_KEYS, INTAKE_STATUSES, INSPECTION_STATUSES, TECHNICIAN_STATUSES, FINANCE_STATUSES } from "./pipeline";
import { formatAppt } from "./scheduling";
import { isPrimaryBooking, selectedJobBooking, leadBookings } from "./leadBookings";

// ── Job number constants ──────────────────────────────────────────────────────
export const JOB_NO_START = 1201;
export const JOB_NO_PREFIX = "Job No-";
const NEW_LEADS_CUTOFF_KEY = "gx_new_leads_cutoff_ms";
const DEFAULT_LEGACY_CUTOFF_MS = 1789102800000;

export const STATUS_LIST: string[] = STATUS_KEYS;

// The manager-facing status filter dropdown (Leads view) only surfaces the
// primary pipeline stages — a few rarely-used micro-stages that overlap with
// an adjacent stage (Negotiation ~ Quote Sent, Won ~ Job Booked, Scheduled ~
// Job Confirmed, Job Started ~ Job In Progress) are left out to keep the list
// short. Leads that happen to sit in one of those hidden statuses are still
// counted under "All statuses" and can still be reached via links elsewhere
// in the app (e.g. dashboard cards) — they're just not offered as a filter.
const MANAGER_STATUS_FILTER_HIDDEN = new Set(["Quote Pending", "Negotiation", "Won", "Scheduled", "Job Started"]);
export const MANAGER_STATUS_FILTER_LIST: string[] = STATUS_LIST.filter(
  (s) => !MANAGER_STATUS_FILTER_HIDDEN.has(s)
);

// Manual status changes include quote acceptance in its pipeline position.
export const MANAGER_STATUS_OPTIONS_LIST: string[] = STATUS_LIST.filter(
  (s) => !isProgressStatus(s) && (s === "Won" || MANAGER_STATUS_FILTER_LIST.includes(s))
);

// The technician status dropdown only needs the stages a technician actually
// works through (Job Booked -> En Route -> Arrived -> In Progress -> Done),
// plus the inspection stages for dual-role staff. Micro-stages that overlap
// an adjacent stage and are never set by the technician themselves (Won ~
// Job Booked, Scheduled/Job Confirmed ~ Job Booked, Job Started ~ Job In
// Progress) are hidden to keep the list short.
const TECHNICIAN_STATUS_OPTIONS_HIDDEN = new Set(["Won", "Scheduled", "Job Confirmed", "Job Started"]);
export const TECHNICIAN_STATUS_OPTIONS_LIST: string[] = TECHNICIAN_STATUSES.filter(
  (s) => !TECHNICIAN_STATUS_OPTIONS_HIDDEN.has(s)
);

// ── Visit micro-stages ────────────────────────────────────────────────────────
export type VisitStep = { label: string; status: string };
export const INSPECTION_STEPS: VisitStep[] = [
  { label: "On the Way", status: "Inspection En Route" },
  { label: "Reached", status: "Inspection Arrived" },
  { label: "Start", status: "Inspection In Progress" },
  { label: "Complete", status: "Inspection Completed" },
];
export const JOB_STEPS: VisitStep[] = [
  { label: "On the Way", status: "Job En Route" },
  { label: "Reached", status: "Job Arrived" },
  { label: "Start", status: "Job In Progress" },
  { label: "Job Done", status: "Job Done" },
];
export const INSPECTION_PHASE = [
  "Inspection Booked",
  "Inspection En Route",
  "Inspection Arrived",
  "Inspection In Progress",
];
export const JOB_PHASE = [
  "Won",
  "Job Booked",
  "Scheduled",
  "Job Confirmed",
  "Job En Route",
  "Job Arrived",
  "Job Started",
  "Job In Progress",
];

// ── Jobs view filter/tab groups ────────────────────────────────────────────────
// Single source of truth for the "Jobs Pipeline by Stage" tabs shown in JobsView,
// so status-changing actions (On the Way / Reached / Start / Job Done, etc.) can
// look up which tab a lead's new status now belongs to and follow it there,
// instead of the lead disappearing from the currently active filter.
export type JobsGroupDef = {
  label: string;
  group: StageGroup;
  statuses: string[];
  /** Shows total scoped lead count and clears the status filter when clicked. */
  totalCount?: boolean;
  /** Shows the completed-records count and navigates to the completed view when clicked. */
  completedCount?: boolean;
  /** Inline icon to prefix to the label in the pipeline card. */
  icon?: string;
};

function singleStageGroups(keys: string[]): JobsGroupDef[] {
  return STAGES.filter((s) => keys.includes(s.key)).map((s) => ({
    label: s.label,
    group: s.group,
    statuses: [s.key],
  }));
}

export function getJobsGroups(role: Role): JobsGroupDef[] {
  if (role === "intake") {
    // Ordered exactly as the 10-box pipeline layout the user requested:
    // 1. Total Leads  2. New Leads  3. Contacted  4. Inspection Booked
    // 5. Inspection in Progress  6. Inspection Completed  7. Quotes
    // 8. Pending Quotes  9. Job Booked  10. All Completed Records
    return [
      { label: "Total Leads", group: "lead", statuses: [], totalCount: true },
      { label: "New Leads", group: "lead", statuses: ["New"] },
      { label: "Contacted", group: "lead", statuses: ["Contacted", "Waiting for Info"] },
      {
        label: "Inspection Booked",
        group: "booking",
        statuses: ["Inspection Booked"],
      },
      {
        label: "Inspection in Progress",
        group: "booking",
        statuses: [
          "Inspection En Route",
          "Inspection Arrived",
          "Inspection In Progress",
        ],
      },
      {
        label: "Inspection Completed",
        group: "booking",
        statuses: ["Inspection Completed"],
      },
      {
        label: "Quotes",
        group: "quote",
        // "Inspection Completed" = inspection done, quote must be built & sent now.
        // "Quote Pending"        = quote is being drafted (internally pending send).
        statuses: ["Inspection Completed", "Quote Pending"],
      },
      {
        label: "Quote waiting for approval",
        group: "quote",
        // After the quote is sent the lead moves here until the customer responds.
        statuses: ["Quote Sent", "Negotiation", "Won"],
      },
      { label: "Job Booked", group: "job", statuses: ["Job Booked", "Scheduled", "Job Confirmed"] },
      { label: "All Completed Records", group: "closed", statuses: [], completedCount: true },
    ];
  }
  if (role === "finance") {
    return singleStageGroups([
      "Job Done",
      "Payment Pending",
      "Payment Received",
      "Warranty Sent",
      "Completed",
    ]);
  }
  if (role === "inspection" || role === "field") {
    return [
      { label: "Booked", group: "booking", statuses: ["Inspection Booked"] },
      {
        label: "In Progress",
        group: "job",
        statuses: ["Inspection En Route", "Inspection Arrived", "Inspection In Progress"],
      },
      { label: "Completed", group: "finance", statuses: ["Inspection Completed"] },
    ];
  }
  if (role === "technician") {
    return [
      {
        label: "Booked",
        group: "job",
        statuses: ["Won", "Job Booked", "Scheduled", "Job Confirmed", "Inspection Booked"],
      },
      {
        label: "In Progress",
        group: "job",
        statuses: [
          "Job En Route",
          "Job Arrived",
          "Job Started",
          "Job In Progress",
          "Inspection En Route",
          "Inspection Arrived",
          "Inspection In Progress",
        ],
      },
      { label: "Completed", group: "finance", statuses: ["Job Done", "Completed", "Inspection Completed"] },
    ];
  }
  if (role === "manager") {
    return [
      { label: "New leads", group: "lead", statuses: ["New"] },
      { label: "Contacted", group: "lead", statuses: ["Contacted", "Waiting for Info"] },
      {
        label: "Inspection",
        group: "booking",
        statuses: [
          "Inspection Booked",
          "Inspection En Route",
          "Inspection Arrived",
          "Inspection In Progress",
          "Inspection Completed",
        ],
      },
      {
        label: "Quotes",
        group: "quote",
        statuses: ["Quote Pending", "Quote Sent", "Negotiation", "Won"],
      },
      { label: "Quote waiting for approval", group: "quote", statuses: ["Quote Pending"] },
      {
        label: "Job Booked",
        group: "job",
        statuses: ["Job Booked", "Scheduled", "Job Confirmed", "Job En Route", "Job Arrived", "Job In Progress"],
      },
      { label: "Job Done", group: "finance", statuses: ["Job Done"] },
      { label: "Payment Pending", group: "finance", statuses: ["Payment Pending"] },
      {
        label: "Payment Received",
        group: "finance",
        statuses: ["Payment Pending", "Payment Received"],
      },
      { label: "Warranty Sent", group: "finance", statuses: ["Warranty Sent"] },
      { label: "Completed 🏆", group: "closed", statuses: ["Completed"] },
      { label: "Total Leads", group: "lead", statuses: [], totalCount: true },
    ];
  }
  return [
    ...STAGES.filter((s) => FIELD_STATUSES.includes(s.key) || FINANCE_STATUSES.includes(s.key)).map((s) => ({
      label: s.label,
      group: s.group,
      statuses: [s.key],
    })),
    { label: "Total Leads", group: "lead", statuses: [], totalCount: true },
  ];
}

// Given a role and a lead's (new) status, find the Jobs-view tab it belongs to.
export function findJobsGroupForStatus(role: Role, status: string): JobsGroupDef | undefined {
  return getJobsGroups(role).find((g) => !g.totalCount && !g.completedCount && g.statuses.includes(status));
}

export const STAGE_GROUP_ACCENT: Record<StageGroup, { dot: string; value: string }> = {
  lead: { dot: "bg-blue-500", value: "text-blue-600" },
  quote: { dot: "bg-amber-500", value: "text-amber-600" },
  booking: { dot: "bg-violet-500", value: "text-violet-600" },
  job: { dot: "bg-sky-500", value: "text-sky-600" },
  finance: { dot: "bg-emerald-500", value: "text-emerald-600" },
  closed: { dot: "bg-slate-400", value: "text-slate-500" },
};

// ── Job number helpers ────────────────────────────────────────────────────────

export function getNewLeadsCutoffMs(): number {
  if (typeof window === "undefined") return DEFAULT_LEGACY_CUTOFF_MS;
  const existing = window.localStorage.getItem(NEW_LEADS_CUTOFF_KEY);
  if (existing) {
    const n = parseInt(existing, 10);
    if (!isNaN(n) && n > 0) return Math.min(n, DEFAULT_LEGACY_CUTOFF_MS);
  }
  try {
    window.localStorage.setItem(NEW_LEADS_CUTOFF_KEY, String(DEFAULT_LEGACY_CUTOFF_MS));
  } catch { /* ignore */ }
  return DEFAULT_LEGACY_CUTOFF_MS;
}

export function isLegacyLead(lead: Lead, cutoffMs: number): boolean {
  if (lead.jobNo) return false;
  const t = new Date(lead.createdAt).getTime();
  return isNaN(t) ? false : t < cutoffMs;
}

export function extractJobNoNumeric(jobNo?: string): number | null {
  if (!jobNo) return null;
  const match = jobNo.match(/^(?:GQ|JobNo|JOBNO|Job No)-(\d+)$/i);
  return match ? parseInt(match[1], 10) : null;
}

export function generateJobNos(leads: Lead[], cutoffMs: number): Lead[] {
  const byId = new Map<string, Lead>();
  for (const l of leads) {
    let jNo = isLegacyLead(l, cutoffMs) ? undefined : l.jobNo;
    if (jNo && /^(?:GQ|JobNo|JOBNO)-/i.test(jNo)) {
      jNo = jNo.replace(/^(?:GQ|JobNo|JOBNO)-/i, JOB_NO_PREFIX);
    }
    byId.set(l.id, { ...l, jobNo: jNo });
  }

  const newOnly = leads
    .filter((l) => !isLegacyLead(l, cutoffMs))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  let maxExisting = JOB_NO_START - 1;
  const usedNumbers = new Set<number>();

  for (const ref of newOnly) {
    const l = byId.get(ref.id)!;
    const n = extractJobNoNumeric(l.jobNo);
    if (n !== null) {
      if (usedNumbers.has(n)) {
        l.jobNo = undefined;
      } else {
        usedNumbers.add(n);
        if (n > maxExisting) maxExisting = n;
      }
    }
  }

  let next = maxExisting + 1;
  for (const ref of newOnly) {
    const l = byId.get(ref.id)!;
    if (!l.jobNo) {
      while (usedNumbers.has(next)) next++;
      l.jobNo = `${JOB_NO_PREFIX}${next}`;
      usedNumbers.add(next);
      next++;
    } else if (/^(?:GQ|JobNo|JOBNO)-/i.test(l.jobNo)) {
      l.jobNo = l.jobNo.replace(/^(?:GQ|JobNo|JOBNO)-/i, JOB_NO_PREFIX);
    }
  }

  return leads
    .map((l) => byId.get(l.id)!)
    .sort((a, b) => {
      const na = extractJobNoNumeric(a.jobNo);
      const nb = extractJobNoNumeric(b.jobNo);
      if (na !== null && nb !== null) return nb - na;
      if (na !== null) return 1;
      if (nb !== null) return -1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
}

// ── Visit step helpers ────────────────────────────────────────────────────────

export function visitStepsFor(status: string): VisitStep[] | null {
  if (INSPECTION_PHASE.includes(status)) return INSPECTION_STEPS;
  if (JOB_PHASE.includes(status)) return JOB_STEPS;
  return null;
}

// ── Status helpers ────────────────────────────────────────────────────────────

export function getRoleStatusOptions(role: Role, currentStatus?: string): string[] {
  let base: string[];
  if (role === "intake") base = INTAKE_STATUSES;
  else if (role === "inspection" || role === "field") base = INSPECTION_STATUSES;
  else if (role === "technician") base = TECHNICIAN_STATUS_OPTIONS_LIST;
  else if (role === "finance") base = FINANCE_STATUSES;
  else base = STATUS_LIST;

  if (currentStatus && !base.includes(currentStatus)) {
    return [currentStatus, ...base];
  }
  return base;
}

/** Progress is recorded by visit actions, rather than selected manually. */
export function isProgressStatus(status: string): boolean {
  return /\bin progress\b/i.test(status);
}

export function getManualStatusOptions(role: Role, currentStatus?: string): string[] {
  const options = getRoleStatusOptions(role, currentStatus).filter(s => !isProgressStatus(s) && s !== "Quote Pending" && normalizeStatus(s) !== "Payment Pending");
  // Keep the existing value as a hidden, disabled option so editing another
  // field never silently changes a record that is already in progress.
  return currentStatus && (isProgressStatus(currentStatus) || currentStatus === "Quote Pending" || normalizeStatus(currentStatus) === "Payment Pending") ? [currentStatus, ...options] : options;
}

export function normalizeStatus(s?: string): string {
  if (!s) return "New";
  const lower = s.toLowerCase().trim();
  const aliases: Record<string, string> = { "invoice sent": "Payment Pending", "new lead": "New", "paid": "Payment Received", "payment request": "Payment Pending", "quote accepted": "Won", "in progress": "Job In Progress" };
  if (aliases[lower]) return aliases[lower];
  if (lower === "new") return "New";
  if (lower === "read") return "Contacted";
  if (lower === "archived") return "Lost";
  const matched = STATUS_LIST.find((x) => x.toLowerCase() === lower);
  return matched || s;
}

// ── Formatting helpers ────────────────────────────────────────────────────────

export function esc(s?: string) {
  return s || "";
}

export function fmtDate(iso?: string) {
  if (!iso) return "—";
  return (
    formatAppt(iso, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) || "—"
  );
}

export function fmtDateOnly(iso?: string) {
  if (!iso) return "—";
  return (
    formatAppt(iso, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }) || "—"
  );
}

export function fmtDateBadge(iso?: string) {
  if (!iso) return "—";
  return (
    formatAppt(iso, { day: "numeric", month: "short", year: "numeric" }).toUpperCase() || "—"
  );
}

export function fmtTimeBadge(iso?: string) {
  if (!iso) return "";
  return formatAppt(iso, { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase();
}

export function getLeadQuoteTotal(l: Lead): number {
  const items = Array.isArray(l.quoteItems) ? l.quoteItems : [];
  const sub = items.reduce((a, x) => a + Number(x.price || 0) * Number(x.qty || 1), 0);
  const isEx = l.quoteTaxMode === "exclusive" || !l.quoteTaxMode;
  return (
    l.quoteAmount ||
    (isEx ? sub * (1 + (l.quoteTaxRate || 10) / 100) : sub)
  );
}

export function getWhatsAppLink(phone?: string, text?: string): string {
  if (!phone) return "#";
  const clean = phone.replace(/[^0-9+]/g, "");
  if (!clean) return "#";
  const num = clean.startsWith("+")
    ? clean.replace("+", "")
    : clean.startsWith("0")
    ? "61" + clean.slice(1)
    : clean;
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${num}${query}`;
}

export function isTerminalStatus(s?: string): boolean {
  return Boolean(s && /^(lost|cancelled|closed|no response)/i.test(s));
}

export function getEffectiveWorkflowStatus(lead: Lead): string {
  if (isTerminalStatus(lead.status)) {
    return normalizeStatus(lead.previousStatus);
  }
  return normalizeStatus(lead.status);
}

/** Exact recorded transitions only: a later stage does not prove earlier actions happened. */
function recordedStatus(lead: Lead, status: string, type?: "inspection" | "job"): boolean {
  const booking = type === "job" ? selectedJobBooking(lead) : type === "inspection"
    ? leadBookings(lead).find(item => item.type === "inspection" && (lead.activeBooking?.type === "inspection"
      ? lead.activeBooking.bookingId ? item.bookingId === lead.activeBooking.bookingId : `${item.date}T${item.time}` === lead.activeBooking.start
      : isPrimaryBooking(lead, item))) : undefined;
  const rawBooking = booking && lead.bookings?.find(item => booking.bookingId
    ? item.bookingId === booking.bookingId : item.type === type && item.date === booking.date && item.time === booking.time);
  const primary = !booking || isPrimaryBooking(lead, booking);
  const current = normalizeStatus(type && rawBooking?.status ? rawBooking.status : getEffectiveWorkflowStatus(lead));
  if (current === status && (primary || Boolean(rawBooking?.status) || Boolean(lead.activeBooking))) return true;
  if (type === "job" && (current === "Cancelled" || STATUS_LIST.indexOf(current) < STATUS_LIST.indexOf(status))) return false;
  const start = booking ? `${booking.date}T${booking.time}` : type === "inspection" ? lead.inspectionAt?.slice(0, 16) : undefined;
  const history = type === "job" && lead.activity?.length
    ? lead.activity
    : [...(lead.activity || []), ...(lead.recordedWorkflowSteps || [])];
  for (let index = history.length - 1; index >= 0; index--) {
    const entry = history[index];
    const detail = entry.detail || "";
    if (entry.action === "Booking status changed") {
      // Scope booking history by identity; ambiguous legacy same-time visits cannot prove an action.
      if (type && entry.bookingId && entry.bookingId !== booking?.bookingId) continue;
      if (type && !entry.bookingId && (lead.bookings || []).filter(item => item.type === type && `${item.date}T${item.time}` === start).length > 1) continue;
      if (type && (!start || !detail.startsWith(`${type} ${start}: `))) continue;
    } else if (entry.action !== "Status changed" || !primary) continue;
    const destination = normalizeStatus(detail.split(" → ")[1]?.replace(/ \(day .*$/, "").trim());
    if (destination === status) return true;
    // A job reset starts a fresh visit workflow, even at the same appointment time.
    if (type === "job" && destination === "Job Booked") break;
  }
  return false;
}

export function getVisitStepActive(lead: Lead, type: "inspection" | "job", status: string): boolean {
  return recordedStatus(lead, status, type)
    || (type === "inspection" && status === "Inspection Completed" && lead.inspectionReport?.status === "completed");
}

/** Keep skipped actions neutral without allowing an old button to rewind the workflow. */
export function isVisitStepUnavailable(lead: Lead, type: "inspection" | "job", status: string): boolean {
  const current = type === "job" ? selectedJobBooking(lead)?.status || getEffectiveWorkflowStatus(lead) : getEffectiveWorkflowStatus(lead);
  const index = STATUS_LIST.indexOf(normalizeStatus(current));
  return isTerminalStatus(lead.status) || index >= STATUS_LIST.indexOf(status);
}

export function getStepActive(lead: Lead, step: string): boolean {
  switch (step) {
    case "New": return true;
    case "Inspection Booked": return Boolean(lead.inspectionAt) || recordedStatus(lead, step);
    case "Inspection Completed": return getVisitStepActive(lead, "inspection", step);
    case "Job Booked": return Boolean(lead.jobAt) || recordedStatus(lead, step);
    case "Job Done": return getVisitStepActive(lead, "job", step);
    case "Quote Sent": return Boolean(lead.quoteSentAt) || recordedStatus(lead, step);
    case "Invoice Sent": return Boolean(lead.invoiceSentAt) || recordedStatus(lead, step);
    case "Warranty":
    case "Warranty Sent": return Boolean(lead.warranty?.sentAt) || recordedStatus(lead, "Warranty Sent");
    default: return recordedStatus(lead, normalizeStatus(step));
  }
}

export function getLatestStepIndex(lead: Lead, steps: { step: string }[]): number {
  let latestIdx = -1;
  for (let i = 0; i < steps.length; i++) {
    if (getStepActive(lead, steps[i].step)) latestIdx = i;
  }
  return latestIdx;
}

export function calcResponseTime(received?: string, contacted?: string) {
  if (!received || !contacted) return "—";
  const m = Math.max(
    0,
    Math.round((new Date(contacted).getTime() - new Date(received).getTime()) / 60000)
  );
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const parts: string[] = [];
  if (h > 0) parts.push(`${h}h`);
  if (mm > 0 || parts.length === 0) parts.push(`${mm}m`);
  return parts.join(" ");
}

export function isRedundantScope(service?: string, scope?: string): boolean {
  if (!service || !scope) return false;
  const norm = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const svc = norm(service);
  const scp = norm(scope);
  if (!svc || !scp) return false;
  return svc === scp || svc.includes(scp) || scp.includes(svc);
}

export function getBadgeColor(status: string) {
  switch (status) {
    case "Won":
    case "Payment Received":
    case "Job Done":
    case "Warranty Sent":
    case "Inspection Completed":
    case "Completed":
      return "bg-emerald-50 text-emerald-700 border-emerald-200/80 font-semibold";
    case "Inspection En Route":
    case "Inspection Arrived":
    case "Inspection In Progress":
    case "Job En Route":
    case "Job Arrived":
    case "Job Started":
    case "Job In Progress":
      return "bg-amber-50 text-amber-700 border-amber-200/80 font-semibold";
    case "Lost":
      return "bg-slate-100 text-slate-500 border-slate-200/80 font-medium";
    case "New":
      return "bg-blue-50 text-blue-700 border-blue-200/80 font-semibold";
    case "Quote Sent":
    case "Quote Pending":
      return "bg-indigo-50 text-indigo-700 border-indigo-200/80 font-semibold";
    case "Job Booked":
    case "Scheduled":
    case "Job Confirmed":
    case "Inspection Booked":
      return "bg-sky-50 text-sky-700 border-sky-200/80 font-semibold";
    case "Payment Pending":
      return "bg-rose-50 text-rose-700 border-rose-200/80 font-semibold";
    default:
      return "bg-slate-50 text-slate-700 border-slate-200/80 font-medium";
  }
}

export function getFollowupPrompt(lead: Lead): string {
  const status = lead.status || "New";
  if (isTerminalStatus(status)) return `${status} — No follow-up required`;
  if (status === "Completed") return "Completed — No follow-up required";
  const actions: Record<string, string> = {
    "New": "Contact customer",
    "Contacted": "Arrange inspection",
    "Waiting for Info": "Request missing information",
    "Inspection Booked": "Confirm inspection and property access",
    "Inspection En Route": "Inspector on the way",
    "Inspection Arrived": "Start inspection",
    "Inspection In Progress": "Complete inspection report",
    "Inspection Completed": "Prepare and send quote",
    "Quote Pending": "Prepare and send quote",
    "Quote Sent": lead.quoteAcceptedAt || lead.quoteSignedAt ? "Quote accepted — Book job" : lead.quoteDeclinedAt ? "Quote declined — Review with customer" : lead.quoteOpenedAt ? "Quote opened — Follow up for approval" : "Follow up for quote approval",
    "Negotiation": "Discuss quote and confirm approval",
    "Won": "Book job",
    "Job Booked": "Confirm job and property access",
    "Scheduled": "Confirm job and property access",
    "Job Confirmed": "Attend scheduled job",
    "Job En Route": "Technician on the way",
    "Job Arrived": "Start job",
    "Job Started": "Complete job",
    "Job In Progress": "Complete job",
    "Job Done": "Prepare and send invoice",
    "Payment Request": "Follow up payment",
    "Payment Pending": "Follow up payment",
    "Partial Payment": "Follow up remaining balance",
    "Payment Received": lead.warrantyProvided === false || lead.warranty?.provided === false ? "Mark job completed — No warranty required" : lead.warranty?.sentAt ? "Mark job completed" : "Issue warranty",
    "Warranty Sent": "Mark job completed",
  };
  let text = `${status} — ${actions[status] || "Review next action"}`;
  const scheduled = lead.follow || (status === "Quote Sent" ? lead.followUpNext : undefined);
  if (scheduled) text += ` • Follow up: ${fmtDate(scheduled)}`;
  return text;
}
