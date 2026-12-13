import { isPrimaryBooking } from "@/lib/leadBookings";
import { bookingSegments, bookingEndForDuration } from "@/lib/bookingSpan";
import { appointmentDurationMinutes, savedLeadBookingMinutes } from "@/lib/bookingDuration";
import { applyBookingCapacity } from "@/lib/bookingAvailabilityDays";
import { dayHours, toMinutes, weekdayOf } from "@/lib/bookingRules";
import { NextRequest, NextResponse } from "next/server";
import {
  getSubmission,
  updateSubmission,
  appendActivity,
  getNextJobNo,
  createTask,
  assignInspectorOnBooking,
} from "@/lib/submissions";
import { verifyBookingToken } from "@/lib/bookingToken";
import {
  resolveArea,
  resolveAreaByCoords,
  computeAvailability,
  shortlistDays,
  isSlotOffered,
  formatSlotRange,
  zoneDayName,
  type AreaInfo,
  type ZoneRules,
} from "@/lib/scheduling";
import { listUpcomingBookings, createBooking } from "@/lib/bookings";
import { getBookingRules } from "@/lib/bookingRulesServer";
import { getZoneRules } from "@/lib/zoneRulesServer";
import { sendEmail, isEmailConfigured, wrapEmailHtml, getEmailLogoUrl } from "@/lib/email";
import { sendSms } from "@/lib/sms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const FROM_EMAIL = process.env.SMTP_FROM || process.env.SMTP_USER || "info@groutix.com";
const FROM_NAME = "Groutix";
const REPLY_TO = "info@groutix.com";

// Which pipeline statuses allow booking each appointment type.
const INSPECTION_OK = [
  "New",
  "Contacted",
  "Waiting for Info",
  "Inspection Booked",
  "Inspection En Route",
  "Inspection Arrived",
  "Inspection In Progress",
];
const JOB_OK = [
  // Quote stages — the customer receives the job-booking link in the quote email
  // before they sign, so allow booking from any quote status onward.
  "Quote Pending",
  "Quote Sent",
  "Negotiation",
  // Post-acceptance stages
  "Won",
  "Job Booked",
  "Scheduled",
  "Job Confirmed",
  "Job En Route",
  "Job Arrived",
  "Job In Progress",
];

function parseType(v: string | null): "inspection" | "job" | null {
  return v === "inspection" || v === "job" ? v : null;
}

function bookingAllowed(type: "inspection" | "job", status: string): boolean {
  return (type === "inspection" ? INSPECTION_OK : JOB_OK).includes(status);
}

function esc(v: string) {
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Resolve the customer's service area. Precise GPS coordinates (captured via the
// booking page "use my location" button) win over the lead's stored address text
// because they classify the inner Tullamarine circle and corridor day exactly.
function resolveLeadArea(
  lead: { address?: string | null; city?: string | null },
  lat: number | null | undefined,
  lng: number | null | undefined,
  zoneRules: ZoneRules
): AreaInfo {
  if (typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng)) {
    return resolveAreaByCoords(lat, lng, zoneRules);
  }
  return resolveArea(lead.address || lead.city, zoneRules);
}

import { listTechnicians } from "@/lib/technicians";

import type { BookingRules } from "@/lib/bookingRules";

function parseCoord(v: string | null | undefined): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// ── GET: availability for the customer's area ──────────────────────────────
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const type = parseType(req.nextUrl.searchParams.get("type"));
  const token = req.nextUrl.searchParams.get("token");
  if (!type) return NextResponse.json({ error: "Invalid booking type." }, { status: 400 });
  if (!verifyBookingToken(id, token)) {
    return NextResponse.json({ error: "This booking link is invalid or has expired." }, { status: 403 });
  }
  const lead = await getSubmission(id);
  if (!lead) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (!bookingAllowed(type, lead.status || "")) {
    return NextResponse.json(
      { error: "This booking link is no longer active. Please contact Groutix if you need to change your appointment." },
      { status: 409 }
    );
  }

  const lat = parseCoord(req.nextUrl.searchParams.get("lat"));
  const lng = parseCoord(req.nextUrl.searchParams.get("lng"));
  const [zoneRules, rules] = await Promise.all([getZoneRules(), getBookingRules()]);
  const area = resolveLeadArea(lead, lat, lng, zoneRules);
  let appointments;
  let technicians;
  try {
    [appointments, technicians] = await Promise.all([listUpcomingBookings({ strict: true }), listTechnicians({ strict: true })]);
  } catch {
    return NextResponse.json({ error: "Could not load booking availability. Please try again." }, { status: 503 });
  }
  const sameZoneDates = new Set(appointments.filter((entry) => entry.zone === area.zone || area.inner).map((entry) => entry.date));
  const durationMinutes = (type === "inspection" ? lead.inspectionAt : lead.jobAt) ? savedLeadBookingMinutes(lead, type) : appointmentDurationMinutes({ type }, rules);
  const days = shortlistDays(applyBookingCapacity(
    computeAvailability(area, new Map(), sameZoneDates, type, rules, zoneRules), appointments,
    { bookingId: lead.bookings?.find(b => b.type === type && isPrimaryBooking(lead, b))?.bookingId, leadId: id, type, scheduledMinutes: durationMinutes, technicianId: lead.technicianId, technician: lead.technician, technicianUsername: lead.technicianUsername },
    rules, technicians,
  ), { maxOptions: 14, maxDaysAhead: 35 });
  const already = type === "inspection" ? lead.inspectionAt : lead.jobAt;

  return NextResponse.json({
    durationMinutes,
    leadBrand: lead.leadBrand,
    customer: { name: lead.name || "", address: lead.address || "" },
    type,
    area: {
      label: area.label,
      inner: area.inner,
      suburb: area.suburb,
      zone: area.zone,
      // Outer 15 – 50 km areas are only visited on their zone's weekday; the UI
      // uses this to explain why only those days came back.
      zoneDay: zoneDayName(area.zone, zoneRules),
      distanceKm: area.distanceKm != null ? Math.round(area.distanceKm * 10) / 10 : null,
      serviced: area.serviced,
      located: lat != null && lng != null,
    },
    days: days.map(day => ({ ...day, slots: day.slots.map(({ time, booked }) => ({ time, booked })) })),
    current: already || null,
  });
}

// ── POST: lock a slot & confirm the booking ────────────────────────────────
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let body: { token?: string; type?: string; date?: string; time?: string; lat?: number; lng?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const type = parseType(body.type || null);
  if (!type) return NextResponse.json({ error: "Invalid booking type." }, { status: 400 });
  if (!verifyBookingToken(id, body.token)) {
    return NextResponse.json({ error: "This booking link is invalid or has expired." }, { status: 403 });
  }
  const date = (body.date || "").trim();
  const time = (body.time || "").trim().slice(0, 5).padStart(5, "0");
  if (!date || !time) return NextResponse.json({ error: "Pick a day and time." }, { status: 400 });

  const lead = await getSubmission(id);
  if (!lead) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (!bookingAllowed(type, lead.status || "")) {
    return NextResponse.json({ error: "This booking link is no longer active." }, { status: 409 });
  }

  const zoneRules = await getZoneRules();
  const area = resolveLeadArea(
    lead,
    typeof body.lat === "number" ? body.lat : null,
    typeof body.lng === "number" ? body.lng : null,
    zoneRules
  );
  if (type === "inspection" && (!area.serviced || area.zone === "outside" || area.zone === "coastal")) {
    return NextResponse.json(
      {
        error:
          area.zone === "coastal"
            ? "We don't run inspection routes through coastal / ocean areas. Please contact us directly."
            : "Free inspections are only offered within a 50 km radius of our base.",
      },
      { status: 400 }
    );
  }
  const rules = await getBookingRules();
  const durationMinutes = (type === "inspection" ? lead.inspectionAt : lead.jobAt) ? savedLeadBookingMinutes(lead, type) : appointmentDurationMinutes({ type }, rules);
  if (!isSlotOffered(area, date, time, type, rules, zoneRules)) {
    return NextResponse.json({ error: "That day/time isn't available. Please pick another." }, { status: 400 });
  }

  const hours = dayHours(rules, type, weekdayOf(date), date);
  if (toMinutes(time) + durationMinutes > toMinutes(hours.end)) {
    return NextResponse.json({ error: "The full job does not fit before closing. Choose an earlier time." }, { status: 400 });
  }

  let endAt: string | undefined;
  const previousStart = type === "job" ? lead.jobAt : lead.inspectionAt;
  const previousEnd = type === "job" ? lead.jobEndAt : lead.inspectionEndAt;
  if (previousStart && previousEnd) {
    try {
      const stored = type === "job" ? lead.jobWorkSegments : lead.inspectionWorkSegments;
      const minutes = (stored?.length ? stored : bookingSegments(type, previousStart.slice(0, 16), previousEnd, rules)).reduce((sum, segment) => sum + segment.scheduledMinutes, 0);
      endAt = bookingEndForDuration(type, `${date}T${time}`, minutes, rules);
    } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Please contact us to reschedule this booking." }, { status: 400 }); }
  }

  // Use assigned lead number (e.g. "JOBNO-1201") as the booking reference number.
  let reference = lead.jobNo;
  if (!reference) {
    reference = await getNextJobNo();
    await updateSubmission(id, { jobNo: reference });
  }
  const lock = await createBooking({
    scheduledMinutes: durationMinutes,
    endAt,
    leadId: id,
    type,
    date,
    time,
    zone: area.zone,
    suburb: area.suburb || undefined,
    reference,
  }, { bookingId: lead.bookings?.find(b => b.type === type && isPrimaryBooking(lead, b))?.bookingId });
  if (!lock.ok) {
    return NextResponse.json(
      { error: lock.error },
      { status: lock.conflict ? 409 : 500 }
    );
  }

  const whenIso = `${date}T${time}`;
  const [y, mNum, dNum] = date.split("-").map(Number);
  const dateObj = new Date(y, mNum - 1, dNum);
  const dayName = dateObj.toLocaleDateString("en-AU", {
    timeZone: "Australia/Sydney",
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
  const whenLabel = `${dayName} · ${formatSlotRange(time, durationMinutes)}${endAt ? ` — ends ${endAt.replace("T", " ")} (Melbourne time)` : ""}`;
  const now = new Date().toISOString();

  // Advance the lead + arm the 24h reminder for the fresh appointment.
  if (type === "inspection") {
    await updateSubmission(id, {
      inspectionAt: whenIso,
      inspectionEndAt: endAt,
      inspectionWorkSegments: endAt ? bookingSegments(type, whenIso, endAt, rules) : [{ date, time, scheduledMinutes: durationMinutes }],
      status: "Inspection Booked",
      inspectionReminderSent: false,
    });
    // Hand it to the inspection team, or it never reaches their dashboard.
    await assignInspectorOnBooking(id, lead.assigned);
  } else {
    await updateSubmission(id, {
      jobAt: whenIso,
      jobEndAt: endAt,
      jobWorkSegments: endAt ? bookingSegments(type, whenIso, endAt, rules) : [{ date, time, scheduledMinutes: durationMinutes }],
      status: "Job Booked",
      jobReminderSent: false,
    });
  }
  await appendActivity(id, {
    time: now,
    actor: "customer",
    action: type === "inspection" ? "Inspection booked online" : "Job booked online",
    detail: `${whenLabel} (${reference})`,
  });
  await createTask(
    `${type === "inspection" ? "Inspection" : "Job"} — ${lead.name || "Customer"} on ${whenLabel} [${reference}]`
  );

  // Confirmation to the customer (email + SMS, both best-effort).
  const logoUrl = await getEmailLogoUrl(lead.leadBrand);
  const title = type === "inspection" ? "Your Inspection is Booked" : "Your Job is Booked";
  const html = wrapEmailHtml(
    `
      <h2 style="margin:0 0 12px;color:#001f97;font-size:24px;">${title} ✅</h2>
      <p style="margin:0 0 16px;">Hi ${esc(lead.name || "there")}, your ${type} is confirmed. Here are the details:</p>
      <div style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;margin:20px 0;">
        <table style="border-collapse:collapse;width:100%;font-size:15px;text-align:left;">
          <tr><td style="padding:12px;background:#f8fafc;font-weight:600;width:130px;">When</td><td style="padding:12px;">${esc(whenLabel)}</td></tr>
          ${lead.address ? `<tr><td style="padding:12px;background:#f8fafc;font-weight:600;">Location</td><td style="padding:12px;">${esc(lead.address)}</td></tr>` : ""}
          <tr><td style="padding:12px;background:#f8fafc;font-weight:600;">Reference</td><td style="padding:12px;">${esc(reference)}</td></tr>
        </table>
      </div>
      <p style="margin:16px 0 0;color:#64748b;font-size:13px;">We'll send you a reminder the day before. Need to change it? Reply to this email, visit <a href="https://groutix.com" target="_blank" style="color:#001f97;font-weight:600;text-decoration:underline;">groutix.com</a>, or call us on <a href="tel:+61370238094" style="color:#001f97;font-weight:700;text-decoration:none;">(03) 7023 8094</a>.</p>
    `,
    `${title} — ${whenLabel}`,
    logoUrl
  );
  if (isEmailConfigured(lead.leadBrand) && lead.email) {
    try {
      await sendEmail({ leadBrand: lead.leadBrand,
        toEmail: lead.email,
        fromName: FROM_NAME,
        fromEmail: FROM_EMAIL,
        replyTo: REPLY_TO,
        subject: `${title} — ${whenLabel}`,
        html,
      });
    } catch (err) {
      console.error("booking confirmation email failed:", err);
    }
  }
  if (lead.phone) {
    await sendSms({ leadBrand: lead.leadBrand,
      to: lead.phone,
      body: `Groutix: Your ${type} is booked for ${whenLabel} (Ref: ${reference}). To reschedule, please email or call us using the contact details below.`,
    });
  }

  return NextResponse.json({ ok: true, reference, whenLabel });
}
