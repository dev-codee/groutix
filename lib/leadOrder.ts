import { apptInstantMs, melbourneYmd } from "./scheduling";
import { activeInspectionBookings } from "./leadBookings";
import type { Lead } from "@/components/admin/types";

type DatedLead = { id?: string; createdAt?: string; received?: string };
type ScheduledLead = DatedLead & {
  inspectionAt?: string; inspectionEndAt?: string; inspectionWorkSegments?: { date: string }[];
  jobAt?: string; jobEndAt?: string; jobWorkSegments?: { date: string }[];
  activeBooking?: { start: string };
};

function visitEndDay(lead: ScheduledLead, field: "inspectionAt" | "jobAt"): string | null {
  const end = field === "jobAt" ? lead.jobEndAt : lead.inspectionEndAt;
  const segments = field === "jobAt" ? lead.jobWorkSegments : lead.inspectionWorkSegments;
  const lastSegment = segments?.map(segment => segment.date).filter(Boolean).sort().at(-1);
  const endInstant = apptInstantMs(end);
  const startInstant = apptInstantMs(lead.activeBooking?.start || lead[field]);
  return [Number.isFinite(startInstant) ? melbourneYmd(new Date(startInstant)) : null,
    Number.isFinite(endInstant) ? melbourneYmd(new Date(endInstant)) : null, lastSegment]
    .filter((day): day is string => Boolean(day)).sort().at(-1) || null;
}

function inspectionSortVisit(lead: Lead, today: string) {
  const visits = activeInspectionBookings(lead).flatMap(booking => {
    const start = `${booking.date}T${booking.time}`;
    const time = apptInstantMs(start);
    if (!Number.isFinite(time)) return [];
    const endDay = visitEndDay({ inspectionAt: start, inspectionEndAt: booking.endAt, inspectionWorkSegments: booking.workSegments }, "inspectionAt");
    return endDay ? [{ time, endDay }] : [];
  });
  return visits.find(visit => visit.endDay >= today) || visits.at(-1);
}

function createdTime(lead: DatedLead): number {
  for (const value of [lead.createdAt, lead.received]) {
    const time = value ? Date.parse(value) : NaN;
    if (Number.isFinite(time)) return time;
  }
  return 0;
}

/** Sort before pagination; scheduling and subsequent edits do not change age. */
export function newestLeadsFirst<T extends DatedLead>(leads: readonly T[]): T[] {
  return [...leads].sort((a, b) => createdTime(b) - createdTime(a)
    || (b.id || "").localeCompare(a.id || ""));
}

/** Keep today's visits in the active order through the end of Melbourne's day. */
export function dashboardLeadsFirst<T extends Lead>(leads: readonly T[], role: string, now = Date.now()): T[] {
  const field = role === "inspection" || role === "field" ? "inspectionAt"
    : role === "technician" ? "jobAt" : null;
  if (!field) return newestLeadsFirst(leads);
  const today = melbourneYmd(new Date(now));
  return newestLeadsFirst(leads).map(lead => {
    const visit = field === "inspectionAt" ? inspectionSortVisit(lead, today) : undefined;
    const day = field === "inspectionAt" ? visit?.endDay : visitEndDay(lead, field);
    const time = field === "inspectionAt" ? visit?.time ?? 0 : apptInstantMs(lead.activeBooking?.start || lead[field]);
    return { lead, time, group: !day ? 2 : day >= today ? 0 : 1 };
  }).sort((a, b) => a.group - b.group || (a.group === 0 ? a.time - b.time : a.group === 1 ? b.time - a.time : 0)).map(entry => entry.lead);
}

/** An active field visit remains on the work board until completion or date end. */
export function roleVisitVisibleThroughDay(lead: Lead, role: string, now = Date.now()): boolean {
  const today = melbourneYmd(new Date(now));
  if (role === "inspection" || role === "field") {
    const visit = inspectionSortVisit(lead, today);
    return Boolean(visit && visit.endDay >= today);
  }
  const day = visitEndDay(lead, "jobAt");
  return !day || day >= today;
}

export function hasScheduledInspection(lead: Lead): boolean {
  return activeInspectionBookings(lead).some(booking => Number.isFinite(apptInstantMs(`${booking.date}T${booking.time}`)));
}
