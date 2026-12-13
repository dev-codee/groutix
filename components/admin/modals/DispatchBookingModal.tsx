"use client";

import { BookingTimingEditor, BookingTimingSummary } from "@/components/admin/BookingTimingEditor";
import { staffBookingRules } from "@/lib/staffBookingRules";

import { useEffect, useRef, useState } from "react";
import { X, ArrowLeft, CalendarCheck, Loader2 } from "lucide-react";
import { useAdminPageCtx } from "@/components/admin/AdminPageContext";
import type { Lead } from "../types";
import { useBookingRules } from "@/lib/useBookingRules";
import { dispatchBookingIssue } from "@/lib/dispatchTimeline";
import { bookingEndForDuration, bookingSegments, type BookingSegment } from "@/lib/bookingSpan";
import { todayAU } from "@/lib/scheduling";
import { matchesLeadBrand, type LeadBrand } from "@/lib/leadBrand";

export type DispatchBookingPlan = {
  leadId: string;
  type: "inspection" | "job";
  date: string;
  time: string;
  endAt: string;
  segments: BookingSegment[];
  customer: { name: string; email: string; phone: string; address: string };
  service: string;
  assigneeId: string;
  assigneeName: string;
};

export function DispatchBookingModal({ date: initialDate, time: initialTime, staffName, initialEnd, initialType = "inspection", initialLeadId, leadBrand, onBeforeSave, onPlan, onClose, onBooked }: {
  leadBrand?: LeadBrand;
  initialLeadId?: string; onBeforeSave?: () => boolean;
  // When provided, the confirmed details are handed back instead of being saved
  // immediately, so the caller can stage the booking and finalise the day in one step.
  onPlan?: (plan: DispatchBookingPlan) => void;
  initialEnd?: string;
  date: string; time: string; staffName?: string; initialType?: "inspection" | "job"; onClose: () => void; onBooked: (date: string, message: string) => void;
}) {
  const { scopedLeads, assignableTechnicians, inspectionStaff, upsertLead } = useAdminPageCtx();
  const rules = staffBookingRules(useBookingRules());
  const [type, setType] = useState<"inspection" | "job">(initialType);
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState(initialTime);
  const [finish, setFinish] = useState(initialEnd || "");
  let endAt = "", timingError = "";
  let segments: BookingSegment[] = [];
  try {
    endAt = finish || bookingEndForDuration(type, `${date}T${time}`, rules[type].slotMinutes, rules);
    segments = bookingSegments(type, `${date}T${time}`, endAt, rules);
  } catch (error) { timingError = error instanceof Error ? error.message : "Choose valid start and end times."; }
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [search, setSearch] = useState("");
  const [customerId, setCustomerId] = useState(initialLeadId || "");
  const initialLead = scopedLeads.find(lead => lead.id === initialLeadId && matchesLeadBrand(lead, leadBrand));
  const [customer, setCustomer] = useState({ name: initialLead?.name || "", email: initialLead?.email || "", phone: initialLead?.phone || "", address: initialLead?.address || "" });
  const [service, setService] = useState(initialLead?.service || "");
  const defaultAssignee = (bookingType: "inspection" | "job") => {
    const people = (bookingType === "job" ? assignableTechnicians : inspectionStaff).filter(person => person.active);
    return people.find(person => person.name === staffName)?.id
      || (bookingType === "inspection" ? people.find(person => /^johnny?$/i.test(person.name.trim()))?.id || (people.length === 1 ? people[0].id : "") : "");
  };
  const [assignee, setAssignee] = useState(defaultAssignee(initialType));
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [notifyEmail, setNotifyEmail] = useState(false);
  const [notifySms, setNotifySms] = useState(false);
  const savedLead = useRef<Lead | null>(null);
  const saving = useRef(false);
  const dialog = useRef<HTMLDivElement>(null);
  const choices = type === "job"
    ? assignableTechnicians.filter(t => t.active).map(t => ({ key: t.id, name: t.name }))
    : inspectionStaff.filter(t => t.active).map(t => ({ key: t.id, name: t.name }));
  const matches = scopedLeads.filter(l => matchesLeadBrand(l, leadBrand) && `${l.name} ${l.email} ${l.phone} ${l.address}`.toLowerCase().includes(search.toLowerCase()));
  const input = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    return () => previous?.focus();
  }, []);

  async function checkAvailability() {
    if (timingError) throw new Error(timingError);
    const response = await fetch(`/api/admin/slots?from=${date}&to=${endAt.slice(0, 10)}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not check availability.");
    const issues: string[] = [];
    for (const segment of segments) {
    const issue = dispatchBookingIssue({ leadId: "new-dispatch-booking", type, ...segment,
      ...(type === "job" ? { technicianId: assignee, technician: choices.find(c => c.key === assignee)?.name } : { inspectorId: assignee, assigned: choices.find(c => c.key === assignee)?.name }) }, data.appointments, rules, assignableTechnicians);
    if (issue) issues.push(`${segment.date}: ${issue}`);
    }
    setWarnings(issues);
  }

  async function submit() {
    if (saving.current) return;
    saving.current = true; setBusy(true); setError("");
    try {
      if (mode === "existing" && !customerId) throw new Error("Select an existing customer, or choose New customer.");
      if (mode === "existing" && leadBrand && !scopedLeads.some(lead => lead.id === customerId && matchesLeadBrand(lead, leadBrand))) {
        throw new Error("Select a customer for this brand.");
      }
      if (!customer.name.trim() || !customer.address.trim() || !service.trim() || !assignee) throw new Error("Enter the customer, property address, service and assigned specialist.");
      if (!onPlan) {
        if (notifyEmail && !customer.email.trim()) throw new Error("Add an email address for the email confirmation, or turn off email notifications below.");
        if (notifySms && !customer.phone.trim()) throw new Error("Add a phone number for the SMS confirmation, or turn off SMS notifications below.");
      }
      await checkAvailability();
      if (!review) { setReview(true); return; }
      // Staged bookings are created when the caller finalises the day, so the
      // customer is only notified once the route is saved.
      if (onPlan && mode === "existing") {
        const specialist = choices.find(c => c.key === assignee)!;
        onPlan({ leadId: customerId, type, date, time, endAt, segments, customer, service, assigneeId: assignee, assigneeName: specialist.name });
        return;
      }
      // Reuse the selected lead; only a genuinely new customer needs a new record.
      // Keep this ID after a conflict so retrying never creates a second record.
      // Existing selections always PATCH their ID, even after the list refreshes.
      // Never turn a missing/stale selection into permission to create a lead.
      if (mode === "new" && !savedLead.current) {
        const response = await fetch("/api/admin/submissions", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...customer, service, source: "Dispatch board", leadBrand }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not create the booking record.");
        savedLead.current = data.item;
        upsertLead(data.item);
      }
      if (onBeforeSave && !onBeforeSave()) return;
      const leadId = mode === "existing" ? customerId : savedLead.current!.id;
      const specialist = choices.find(c => c.key === assignee)!;
      const updates: Partial<Lead> = {
        ...(type === "job" ? { jobAt: `${date}T${time}`, jobEndAt: endAt, jobWorkSegments: segments, technicianId: assignee, technician: specialist.name }
          : { inspectionAt: `${date}T${time}`, inspectionEndAt: endAt, inspectionWorkSegments: segments, assigned: specialist.name, inspectorId: assignee }) };
      const response = await fetch(`/api/admin/submissions/${leadId}`, { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...updates, appendBooking: true, bookingNotifications: { email: notifyEmail, sms: notifySms } }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not reserve this time.");
      // The response contains the canonical lead and all its bookings. Do not
      // replace the primary visit locally with this additional visit.
      if (data.item) upsertLead(data.item);
      const channels = [notifyEmail ? "Email" : null, notifySms ? "SMS" : null].filter(Boolean);
      const confirmation = channels.length
        ? data.notificationWarnings?.length ? data.notificationWarnings.join(" ") : `${channels.join(" and ")} confirmation${channels.length > 1 ? "s" : ""} sent.`
        : "No customer notification sent (by your choice).";
      onBooked(date, `${type === "job" ? "Job" : "Inspection"} booked for ${customer.name}. ${confirmation}`);
    } catch (err) {
      setError(`${err instanceof Error ? err.message : "Could not save. Please try again."}${savedLead.current ? " The customer record is saved; retry here to complete the booking." : ""}`);
    } finally { saving.current = false; setBusy(false); }
  }

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
    <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="dispatch-create-title"
      className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl" onKeyDown={event => {
        if (event.key === "Escape" && !busy) onClose();
        if (event.key === "Tab") {
          const nodes = dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]');
          if (!nodes?.length) return;
          const first = nodes[0], last = nodes[nodes.length - 1];
          if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      }}>
      <div className="flex items-center justify-between border-b p-5">
        <div><h2 id="dispatch-create-title" className="font-bold text-lg">{review ? "Confirm booking" : "New booking"}</h2><p className="text-xs text-slate-500">{review ? (onPlan ? "Review the details before adding this booking to the day." : notifyEmail || notifySms ? "Review the details before booking and notifying the customer." : "Review the details before booking. No customer notification will be sent.") : "Choose a time, customer and specialist. All times are Melbourne time."}</p></div>
        <button type="button" aria-label="Close booking" disabled={busy} onClick={onClose}><X className="h-5 w-5" /></button>
      </div>
      <form onSubmit={event => { event.preventDefault(); void submit(); }}>
        <fieldset disabled={busy} className="p-5 space-y-4">
          {review ? <div className="space-y-3 text-sm">
            <div className="rounded-xl bg-blue-50 p-4"><p className="font-bold capitalize">{type} · {date} at {time}</p><p>Ends {endAt.replace("T", " at ")} · {segments.reduce((total, segment) => total + segment.scheduledMinutes, 0) / 60} hours · Melbourne time</p></div>
            <BookingTimingSummary type={type} start={`${date}T${time}`} end={endAt} rules={rules} />
            <p><strong>{customer.name}</strong><br />{customer.address}</p>
            <p>{service}<br />Assigned to <strong>{choices.find(c => c.key === assignee)?.name}</strong></p>
            <div className="rounded-xl border p-3 space-y-1"><p className="font-semibold">Customer notifications</p><p>Email: {notifyEmail ? customer.email || "Not available — email will not be sent" : "Off (not sent)"}</p><p>SMS: {notifySms ? customer.phone || "Not available — SMS will not be sent" : "Off (not sent)"}</p>{!notifyEmail && !notifySms && <p className="text-xs text-amber-700">No notifications will be sent to the customer.</p>}</div>
            {onPlan
              ? <p className="text-xs text-slate-500">Adding this booking stages it in the day. You choose whether to notify the customer when you review and save the route.</p>
              : <p className="text-xs text-slate-500">Confirming creates a new booking record and reserves this time{notifyEmail || notifySms ? " and sends confirmations through the configured email/SMS services" : " without sending any customer notifications"}. Existing bookings remain unchanged.</p>}
          </div> : <>
            <div className="grid grid-cols-2 gap-3">{(["inspection", "job"] as const).map(value => <button key={value} type="button" aria-pressed={type === value} onClick={() => { setType(value); setAssignee(defaultAssignee(value)); setFinish(""); }} className={`rounded-xl border p-3 font-semibold capitalize ${type === value ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200"}`}>{value}</button>)}</div>
            <BookingTimingEditor type={type} start={`${date}T${time}`} end={finish} rules={rules} minDate={todayAU()} disabled={busy}
              onChange={(start, end) => { setDate(start.slice(0, 10)); setTime(start.slice(11, 16)); setFinish(end); }} />
            <div className="flex gap-3">{(["existing", "new"] as const).map(value => <button type="button" key={value} aria-pressed={mode === value} onClick={() => { setMode(value); savedLead.current = null; setCustomerId(""); setCustomer({ name: "", email: "", phone: "", address: "" }); setService(""); }} className={`text-sm rounded-lg px-3 py-2 ${mode === value ? "bg-slate-900 text-white" : "bg-slate-100"}`}>{value === "existing" ? "Existing customer" : "New customer"}</button>)}</div>
            {mode === "existing" && <div><label className="text-sm">Find customer<input className={input} placeholder="Search name, phone, email or address" value={search} onChange={e => setSearch(e.target.value)} /></label><label className="text-sm">Customer<select required className={input} value={customerId} onChange={e => { const lead = scopedLeads.find(l => l.id === e.target.value); setCustomerId(e.target.value); if (lead) { setCustomer({ name: lead.name || "", email: lead.email || "", phone: lead.phone || "", address: lead.address || "" }); setService(lead.service || ""); } }}><option value="">Select a customer ({matches.length} matches)</option>{matches.map(l => <option key={l.id} value={l.id}>{l.name} · {l.address || l.phone} · {l.jobNo}</option>)}</select></label></div>}
            <div className="grid grid-cols-2 gap-3">{(["name", "email", "phone", "address"] as const).map(field => <label key={field} className={`text-sm capitalize ${field === "address" ? "col-span-2" : ""}`}>{field === "address" ? "Property address" : field}<input readOnly={mode === "existing"} required={field === "name" || field === "address"} type={field === "email" ? "email" : field === "phone" ? "tel" : "text"} className={input} value={customer[field]} onChange={e => setCustomer({ ...customer, [field]: e.target.value })} /></label>)}</div>
            <label className="block text-sm">Service<input readOnly={mode === "existing"} required className={input} value={service} onChange={e => setService(e.target.value)} placeholder="e.g. Shower regrouting" /></label>
            <label className="block text-sm">{type === "job" ? "Technician" : "Inspector"}<select required className={input} value={assignee} onChange={e => setAssignee(e.target.value)}><option value="">Select a specialist</option>{choices.map(c => <option key={c.key} value={c.key}>{c.name}</option>)}</select></label>
            <fieldset className="rounded-xl border border-slate-200 p-3">
              <legend className="px-1 text-sm font-semibold text-slate-700">Customer notifications</legend>
              <p className="mb-2 text-xs text-slate-500">Both are off by default. Select a channel to notify the customer.</p>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={notifyEmail} onChange={e => setNotifyEmail(e.target.checked)} /> Send email confirmation</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={notifySms} onChange={e => setNotifySms(e.target.checked)} /> Send SMS confirmation</label>
              </div>
            </fieldset>
          </>}
          {warnings.length > 0 && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{warnings.join(" ")} Staff override: you can confirm this booking anyway.</p>}
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <div className="flex justify-between border-t pt-4"><button type="button" onClick={() => review ? setReview(false) : onClose()} className="flex items-center gap-1 text-sm"><ArrowLeft className="h-4 w-4" />{review ? "Edit details" : "Cancel"}</button><button type="submit" className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarCheck className="h-4 w-4" />}{busy ? "Checking / saving…" : review ? (onPlan ? "Add to day" : notifyEmail || notifySms ? "Confirm & notify customer" : "Confirm booking (no notification)") : "Review booking"}</button></div>
        </fieldset>
      </form>
    </div>
  </div>;
}
