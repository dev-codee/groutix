import type { Lead } from "./types";
import { activeInspectionBookings, bookingLead, canonicalLeadBookings } from "@/lib/leadBookings";
import { formatApptDate } from "@/lib/scheduling";
import { formatLeadBookingTime } from "@/lib/bookingPresentation";
import type { ReactNode } from "react";

/** Use the same saved visit records as Dispatch and Calendar, including additional inspections. */
export function InspectionBookingDates({ lead, empty = null }: { lead: Lead; empty?: ReactNode }) {
  const canonical = canonicalLeadBookings(lead);
  const inspections = activeInspectionBookings(lead);
  if (!inspections.length) return empty;
  return <div className="space-y-1 text-[10px] font-medium text-slate-600">
    {inspections.map(booking => <div key={booking.bookingId || `${booking.date}T${booking.time}:${booking.inspectorId || booking.assigned || ""}`}>
      {formatApptDate(`${booking.date}T${booking.time}`)} · {formatLeadBookingTime(bookingLead(canonical, booking), "inspection")}{inspections.length > 1 && booking.assigned ? ` · ${booking.assigned}` : ""}
    </div>)}
  </div>;
}
