"use client";
import { getVisitStepActive, getStepActive, isVisitStepUnavailable } from "@/lib/adminHelpers";
import { InspectionBookingDates } from "../InspectionBookingDates";

import { isProgressStatus } from "@/lib/adminHelpers";
import { InspectionCompletionOptions } from "../InspectionCompletionControls";
import { inspectionStatusValue } from "@/lib/inspectionCompletion";

import { LeadServiceAreas } from "@/components/admin/LeadServiceAreas";
import { formatLeadBookingTime } from "@/lib/bookingPresentation";

import { QuoteDeliveryHistory } from "@/components/admin/QuoteDeliveryHistory";

import {
  Phone, Mail, MapPin, Wrench, MessageSquare, Send,
  ShieldAlert, ShieldCheck, Check, ChevronRight, ClipboardList,
} from "lucide-react";
import { useAdminPageCtx } from "@/components/admin/AdminPageContext";
import { getManualStatusOptions, getFollowupPrompt, getWhatsAppLink, isTerminalStatus } from "@/lib/adminHelpers";
import { formatApptDate, formatApptTime } from "@/lib/scheduling";
import type { Lead } from "@/components/admin/types";
import { useDistanceKm } from "@/lib/useDistanceKm";

export function IntakeLeadRow({ l }: { l: Lead }) {
  const distanceKm = useDistanceKm(l.address);
  const ctx = useAdminPageCtx();
  const {
    role,
    onTheWayLoading,
    isTechnicianName,
    updateLeadField,
    callCustomer,
    openGpsModal,
    handleOnTheWay,
    openInspectionModal,
    openPhotosModal,
    openMessagesModal,
    openQuoteModal,
    setEditingLead,
    setLeadModalOpen,
    staff,
    inspectionStaff,
    assignableTechnicians,
  } = ctx;

  const statusOptions = getManualStatusOptions("intake", l.status);
  const followupPrompt = getFollowupPrompt(l);
  const waUrl = getWhatsAppLink(l.phone);
  const hasCustomerUnread = (l.hasCustomerUnread ?? l.messages?.some((m) => m.from === "customer" && m.read === false));

  const isFinanceStage = [
    "Job Done",
    "Payment Request",
    "Payment Pending",
    "Partial Payment",
    "Payment Received",
    "Warranty Sent",
    "Completed",
  ].includes(l.status);
  const financeAssignee = l.assigned && !isTechnicianName(l.assigned)
    ? l.assigned
    : (staff?.find((s) => s.role === "finance")?.name || "Unassigned");

  const jobNoDisplay = l.jobNo
    ? (l.jobNo.startsWith("JobNo-") ? l.jobNo : `JobNo-${l.jobNo.replace(/^JOB-?/i, "")}`)
    : `JobNo-${l.id.slice(0, 4)}`;

  const dateTimeDisplay = (() => {
    const v = l.inspectionAt || l.jobAt;
    if (v) return `${formatApptDate(v)} ${formatLeadBookingTime(l, l.inspectionAt ? "inspection" : "job")}`;
    if (l.createdAt) return `${formatApptDate(l.createdAt)} ${formatApptTime(l.createdAt)}`;
    return "";
  })();

  const serviceDisplay = l.service && (l.notes || l.message)
    ? `${l.service} | ${l.notes || l.message}`
    : l.service || l.notes || l.message || "3 Bathrooms | Silicone Replacement";
  const notesDisplay = l.notes || l.message;



  const isNewDone = true;
  const isInspectionBookedDone = getStepActive(l, "Inspection Booked");
  const isInspectionCompletedDone = getStepActive(l, "Inspection Completed");
  const isQuoteSentDone = getStepActive(l, "Quote Sent");
  const isJobBookedDone = getStepActive(l, "Job Booked");

  // Action button "done" states
  const isOnTheWayDone = getVisitStepActive(l, "inspection", "Inspection En Route");
  const isReachedDone = getVisitStepActive(l, "inspection", "Inspection Arrived");
  const isStartDone = getVisitStepActive(l, "inspection", "Inspection In Progress");
  const isInspectionFormDone = l.inspectionReport?.status === "completed";
  const isCompleteDone = getVisitStepActive(l, "inspection", "Inspection Completed");
  const isQuoteCreatedDone = Boolean(l.quoteAmount || l.quoteItems?.length);
  const isSentDone = getStepActive(l, "Quote Sent");
  const isJobBookedBtnDone = getStepActive(l, "Job Booked");

  return (
    <div
      key={l.id}
      className="py-5 px-3 hover:bg-slate-50/60 transition-colors rounded-xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 xl:gap-6 items-start w-full divide-y divide-slate-100 lg:divide-y-0">
        {/* COLUMN 1: CLIENT */}
        <div className="col-span-12 lg:col-span-4 min-w-0 space-y-2.5">
          {/* Row 1: JobNo | Name | Date Time */}
          <div className="flex items-center gap-1.5 text-xs font-semibold truncate flex-wrap">
            <span className="text-blue-700 whitespace-nowrap font-bold">{jobNoDisplay}</span>
            <span className="text-slate-300 font-normal">|</span>
            {role === "inspection" || role === "field" || role === "technician" ? (
              <span className="text-slate-900 truncate font-semibold min-w-0" title={l.name || "Unnamed Customer"}>
                {l.name || "Unnamed Customer"}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingLead(l);
                  setLeadModalOpen(true);
                }}
                className="text-slate-900 hover:text-blue-600 hover:underline truncate cursor-pointer text-left font-semibold min-w-0"
                title={l.name || "Unnamed Customer"}
              >
                {l.name || "Unnamed Customer"}
              </button>
            )}
            <span className="text-slate-300 font-normal">|</span>
            <div className="text-right">{l.inspectionAt || l.bookings?.some(booking => booking.type === "inspection") ? <InspectionBookingDates lead={l} /> : <span className="text-slate-500 font-medium">{dateTimeDisplay}</span>}</div>
            {l.status === "Completed" && (
              <>
                <span className="text-slate-300 font-normal">|</span>
                {l.warrantyProvided === false || l.warranty?.provided === false ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 shrink-0 shadow-2xs">
                    <ShieldAlert className="w-3 h-3 text-rose-500" />
                    Warranty Not Provided
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0 shadow-2xs">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    Warranty Provided
                  </span>
                )}
              </>
            )}
          </div>

          {/* Row 2: Phone & Email */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-slate-700 font-medium truncate min-w-0">
              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{l.phone || "—"}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-700 font-medium truncate text-right min-w-0">
              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate" title={l.email}>{l.email || "—"}</span>
            </div>
          </div>

          {/* Row 3: Address */}
          <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium truncate">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate" title={l.address}>{l.address || "No address provided"}</span>
            {distanceKm !== null && (
              <span className="shrink-0 ml-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                {distanceKm} km
              </span>
            )}
          </div>

          {/* Row 4: Service */}
          <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium truncate">
            <Wrench className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate" title={serviceDisplay}>{serviceDisplay}</span>
          </div>
          <LeadServiceAreas areas={l.areas} />

          {/* Row 5: Notes */}
          {notesDisplay ? (
            <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium truncate">
              <MessageSquare className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate" title={`Notes: ${notesDisplay}`}>Notes: {notesDisplay}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-normal truncate">
              <MessageSquare className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">Notes: None</span>
            </div>
          )}

          {/* Row 6: 5 Action Buttons */}
          <div className="grid grid-cols-5 gap-1 pt-1">
            <button
              type="button"
              onClick={() => callCustomer(l)}
              className="flex items-center justify-center gap-1 py-1.5 px-0.5 bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 rounded-lg text-[10px] xl:text-[11px] font-bold transition-colors cursor-pointer min-w-0"
              title="Call"
            >
              <Phone className="w-3 h-3 text-blue-600 shrink-0" />
              <span className="truncate">Call</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!l.email) { alert("This customer does not have an email address saved."); return; }
                openMessagesModal(l);
              }}
              className="flex items-center justify-center gap-1 py-1.5 px-0.5 bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 rounded-lg text-[10px] xl:text-[11px] font-bold transition-colors cursor-pointer min-w-0"
              title="Email"
            >
              <Mail className="w-3 h-3 text-blue-600 shrink-0" />
              <span className="truncate">Email</span>
            </button>

            <button
              type="button"
              onClick={() => openMessagesModal(l, "sms")}
              className="flex items-center justify-center gap-1 py-1.5 px-0.5 bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 rounded-lg text-[10px] xl:text-[11px] font-bold transition-colors cursor-pointer min-w-0"
              title="SMS"
            >
              <MessageSquare className="w-3 h-3 text-blue-600 shrink-0" />
              <span className="truncate">SMS</span>
            </button>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1 py-1.5 px-0.5 bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 rounded-lg text-[10px] xl:text-[11px] font-bold transition-colors min-w-0"
              title="WhatsApp"
            >
              <Send className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="truncate">WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => openMessagesModal(l)}
              className="relative flex items-center justify-center gap-1 py-1.5 px-0.5 bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 rounded-lg text-[10px] xl:text-[11px] font-bold transition-colors cursor-pointer min-w-0"
              title="Conversation"
            >
              <MessageSquare className="w-3 h-3 text-blue-600 shrink-0" />
              <span className="truncate">Conversation</span>
              {hasCustomerUnread && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              )}
            </button>
          </div>
        </div>

        {/* COLUMN 2: INSPECTION & QUOTE */}
        <div className="col-span-12 lg:col-span-5 min-w-0 space-y-2.5 pt-4 lg:pt-0">
          {/* Row 1: STATUS, ASSIGNED, GPS */}
          <div className="flex items-end gap-1.5">
            <div className="flex-1 min-w-0">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-0.5">
                STATUS
              </label>
              <select
                value={inspectionStatusValue(l.status || "New", l.inspectionCompletionMethod)}
                onChange={(e) => {
                  const newStatus = e.target.value;
                  const updates: Partial<Lead> = { status: newStatus };
                  if (isTerminalStatus(newStatus)) {
                    updates.previousStatus = l.previousStatus || l.status || "New";
                  }
                  updateLeadField(l.id, updates);
                }}
                className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-hidden focus:border-blue-500 cursor-pointer hover:border-blue-400 shadow-2xs truncate"
              >
                {statusOptions.map((s) => s === "Inspection Completed"
                  ? <InspectionCompletionOptions key={s} showLegacy={l.status === s && !l.inspectionCompletionMethod} /> : (
                  <option key={s} value={s} hidden={isProgressStatus(s) || s === "Quote Pending"} disabled={isProgressStatus(s) || s === "Quote Pending"}>{s}</option>
                ))}
              </select>
            </div>

            <div className="flex-1 min-w-0">
              <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-0.5">
                ASSIGNED
              </label>
              <select
                value={
                  inspectionStaff.some((s) => s.name === l.assigned || s.username === l.assigned)
                    ? (inspectionStaff.find((s) => s.name === l.assigned || s.username === l.assigned)?.name || l.assigned)
                    : inspectionStaff.some((s) => s.name === l.inspectionReport?.inspectorName || s.username === l.inspectionReport?.inspectorName)
                    ? (inspectionStaff.find((s) => s.name === l.inspectionReport?.inspectorName || s.username === l.inspectionReport?.inspectorName)?.name || l.inspectionReport?.inspectorName || "Unassigned")
                    : (l.assigned && !isTechnicianName(l.assigned) ? l.assigned : isFinanceStage ? financeAssignee : "Unassigned")
                }
                onChange={(e) => {
                  const val = e.target.value;
                  updateLeadField(l.id, { assigned: val === "Unassigned" ? "" : val });
                }}
                className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-hidden focus:border-blue-500 cursor-pointer hover:border-blue-400 shadow-2xs truncate"
                title="Assign inspector or finance"
              >
                <option value="Unassigned">Unassigned</option>
                {inspectionStaff.map((s) => {
                  const label = s.name?.trim() || s.username;
                  return (
                    <option key={s.id} value={label}>
                      {label}
                    </option>
                  );
                })}
                {l.assigned &&
                  !isTechnicianName(l.assigned) &&
                  !inspectionStaff.some((s) => s.name === l.assigned || s.username === l.assigned) && (
                    <option value={l.assigned}>{l.assigned}</option>
                  )}
              </select>
            </div>

            <button
              type="button"
              onClick={() => openGpsModal(l)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 shadow-2xs transition-colors shrink-0 cursor-pointer h-[34px] ${l.gps ? "bg-blue-600 hover:bg-blue-700 text-white" : "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
              title={l.gps ? "GPS Location Recorded" : "GPS Check-in"}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>GPS</span>
            </button>
          </div>

          {/* Row 2: On the Way, Reached, Start, Inspection Form, Complete */}
          <div className="grid grid-cols-5 gap-1">
            <div
              className={`py-1.5 px-0.5 text-center text-[10px] xl:text-[11px] font-bold rounded-lg transition-colors cursor-default select-none truncate min-w-0 ${
                isOnTheWayDone
                  ? "bg-amber-500 text-white shadow-2xs"
                  : "border border-slate-200 bg-slate-100 text-slate-600"
              }`}
              title="On the Way"
            >
              On the Way
            </div>

            <div
              className={`py-1.5 px-0.5 text-center text-[10px] xl:text-[11px] font-bold rounded-lg transition-colors cursor-default select-none truncate min-w-0 ${
                isReachedDone
                  ? "bg-amber-500 text-white shadow-2xs"
                  : "border border-slate-200 bg-slate-100 text-slate-600"
              }`}
              title="Reached"
            >
              Reached
            </div>

            <div
              className={`py-1.5 px-0.5 text-center text-[10px] xl:text-[11px] font-bold rounded-lg transition-colors cursor-default select-none truncate min-w-0 ${
                isStartDone
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "border border-slate-200 bg-slate-100 text-slate-600"
              }`}
              title="Start"
            >
              Start
            </div>

            <button
              type="button"
              onClick={() => openInspectionModal(l)}
              className={`py-1.5 px-0.5 text-center text-[10px] xl:text-[11px] font-bold rounded-lg transition-colors cursor-pointer truncate min-w-0 flex items-center justify-center gap-1 ${isInspectionFormDone ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs" : "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
            >
              <ClipboardList className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Inspection Form</span>
            </button>

            <div
              className={`py-1.5 px-0.5 text-center text-[10px] xl:text-[11px] font-bold rounded-lg transition-colors cursor-default select-none truncate min-w-0 ${
                isCompleteDone
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "border border-slate-200 bg-slate-100 text-slate-600"
              }`}
              title="Complete"
            >
              Complete
            </div>
          </div>

          {/* Row 3: Quote, Sent, Job Booked, Assign Tech */}
          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={() => openQuoteModal(l)}
              className={`py-1.5 px-0.5 text-center text-[10px] xl:text-[11px] font-bold rounded-lg transition-colors cursor-pointer truncate min-w-0 ${isQuoteCreatedDone ? "bg-blue-600 text-white shadow-2xs" : "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
            >
              Quote
            </button>

            <button
              type="button"
              disabled={isSentDone || isVisitStepUnavailable(l, "inspection", "Quote Sent")}
              onClick={() => {
                if (isSentDone) return;
                updateLeadField(l.id, { status: "Quote Sent" });
              }}
              className={`py-1.5 px-0.5 text-center text-[10px] xl:text-[11px] font-bold rounded-lg transition-colors truncate min-w-0 ${
                isSentDone
                  ? "bg-blue-600 text-white shadow-2xs cursor-default select-none"
                  : "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
              }`}
            >
              Sent
            </button>

            <div className="min-w-0">
              <button
                type="button"
                disabled={isJobBookedBtnDone || isVisitStepUnavailable(l, "job", "Job Booked")}
                onClick={() => {
                  if (isJobBookedBtnDone) return;
                  updateLeadField(l.id, { status: "Job Booked" });
                }}
                className={`w-full py-1.5 px-0.5 text-center text-[10px] xl:text-[11px] font-bold rounded-lg transition-colors truncate min-w-0 ${
                  isJobBookedBtnDone
                    ? "bg-blue-600 text-white shadow-2xs cursor-default select-none"
                    : "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                }`}
              >
                Job Booked
              </button>
              {l.jobAt && (
                <div className="mt-1 px-1 py-0.5 bg-emerald-50 border border-emerald-200 rounded text-[9px] font-semibold text-emerald-700 text-center leading-tight">
                  {formatApptDate(l.jobAt, { day: "numeric", month: "short" })} {formatLeadBookingTime(l, "job")}
                </div>
              )}
            </div>

            <select
              value={
                assignableTechnicians.find(
                  (t) => t.id === l.technicianId || (l.technician && t.name.toLowerCase() === l.technician.toLowerCase())
                )?.id || ""
              }
              onChange={(e) => {
                const tech = assignableTechnicians.find((t) => t.id === e.target.value);
                updateLeadField(l.id, {
                  technicianId: e.target.value,
                  technician: tech?.name || "",
                  technicianUsername: tech?.username || "",
                });
              }}
              className="w-full text-[10px] xl:text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-1 py-1.5 shadow-2xs truncate min-w-0 cursor-pointer focus:outline-hidden hover:border-blue-400"
              title="Assign technician"
            >
              <option value="">Assign Tech</option>
              {assignableTechnicians.filter((t) => t.active !== false).map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
              {l.technicianId && !assignableTechnicians.some((t) => t.id === l.technicianId) && (
                <option value={l.technicianId}>{l.technician || "Former tech"}</option>
              )}
            </select>
          </div>
        </div>

        {/* COLUMN 3: WORKFLOW */}
        <div className="col-span-12 lg:col-span-3 min-w-0 space-y-1.5 pt-4 lg:pt-0">
          <div className="bg-[#ffe4e6] border border-rose-200 text-slate-800 text-xs px-2 py-0.5 rounded-lg flex items-center gap-1.5 min-w-0">
            <span className="font-black text-rose-600 uppercase tracking-wider text-[10px] shrink-0">FOLLOW-UP</span>
            <span title={followupPrompt} className="font-semibold text-slate-700 break-words whitespace-normal leading-tight text-[11px] min-w-0">
              {followupPrompt || l.followUpNext || "New enquiry – Contact customer"}
              {isFinanceStage && ` • Assigned to: ${financeAssignee}`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 min-w-0">
            <div className="space-y-1 min-w-0">
              <div
                className={`w-full px-1.5 py-1.5 rounded text-[10px] xl:text-[11px] font-bold flex items-center justify-between cursor-default select-none min-w-0 border ${
                  isNewDone
                    ? "bg-[#dcfce7] border-emerald-300 text-slate-900"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <span className="truncate">New</span>
                {isNewDone && <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3] shrink-0 ml-0.5" />}
              </div>

              <div
                className={`w-full px-1.5 py-1.5 rounded text-[10px] xl:text-[11px] font-bold flex items-center justify-between cursor-default select-none min-w-0 border ${
                  isInspectionCompletedDone
                    ? "bg-[#dcfce7] border-emerald-300 text-slate-900"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <span className="truncate">Inspection Completed</span>
                {isInspectionCompletedDone ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3] shrink-0 ml-0.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-0.5" />
                )}
              </div>

              <div
                className={`w-full px-1.5 py-1.5 rounded text-[10px] xl:text-[11px] font-bold flex items-center justify-between cursor-default select-none min-w-0 border ${
                  isJobBookedDone
                    ? "bg-[#dcfce7] border-emerald-300 text-slate-900"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <span className="truncate">Job Booked</span>
                {isJobBookedDone && <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3] shrink-0 ml-0.5" />}
              </div>
              {l.jobAt && (
                <div className="px-1.5 py-0.5 bg-emerald-50 border border-emerald-200 rounded text-[9px] font-semibold text-emerald-700 text-center leading-tight">
                  {formatApptDate(l.jobAt, { day: "numeric", month: "short" })} {formatLeadBookingTime(l, "job")}
                </div>
              )}
            </div>

            <div className="space-y-1 min-w-0">
              <div
                className={`w-full px-1.5 py-1.5 rounded text-[10px] xl:text-[11px] font-bold flex items-center justify-between cursor-default select-none min-w-0 border ${
                  isInspectionBookedDone
                    ? "bg-[#dcfce7] border-emerald-300 text-slate-900"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <span className="truncate">Inspection Booked</span>
                {isInspectionBookedDone && <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3] shrink-0 ml-0.5" />}
              </div>

              <div
                className={`w-full px-1.5 py-1.5 rounded text-[10px] xl:text-[11px] font-bold flex items-center justify-between cursor-default select-none min-w-0 border ${
                  isQuoteSentDone
                    ? "bg-[#dcfce7] border-emerald-300 text-slate-900"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <span className="truncate">Quote Sent</span>
                {isQuoteSentDone && <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3] shrink-0 ml-0.5" />}
              </div>
              <QuoteDeliveryHistory lead={l} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
