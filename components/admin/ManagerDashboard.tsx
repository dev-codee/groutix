"use client";

import { staffBookingRules } from "@/lib/staffBookingRules";
import { matchesQuoteStatusFilter, QUOTE_ACCEPTED_FILTER, QUOTE_WAITING_FILTER } from "@/lib/quoteAcceptance";
import { leadBookings, bookingLead } from "@/lib/leadBookings";
import { savedLeadBookingMinutes } from "@/lib/bookingDuration";

import { useState, useMemo, useCallback } from "react";
import {
  CalendarDays, Search, Wrench, Briefcase, Mail, Plus, CheckCircle2, ArrowRight, ShieldCheck, Camera, ClipboardList, ChevronRight, Truck, ChevronLeft, Phone, Inbox, ShieldAlert, UserPlus, PieChart, XCircle, Bell, HelpCircle, ChevronDown, Check, Menu, Eye
} from "lucide-react";
import { ManagerNotesCard } from "@/components/admin/ManagerNotesCard";
import { LeadsView } from "@/components/admin/views/LeadsView";
import { useAdminPageCtx } from "@/components/admin/AdminPageContext";
import { formatApptDate, formatApptTime } from "@/lib/scheduling";
import { dayHours, formatHHmm, toMinutes, WEEKDAY_NAMES } from "@/lib/bookingRules";
import { useBookingRules } from "@/lib/useBookingRules";
import { getLeadBrand, matchesLeadBrand, type LeadBrand } from "@/lib/leadBrand";
import type { Lead } from "@/components/admin/types";

declare global {
  interface Window {
    google?: any;
  }
}

export function ManagerDashboard() {
  const {
    role,
    scopedLeads,
    assignableTechnicians,
    unreadReplyCount,
    setCurrentView,
    openLeadsFiltered,
    openDispatch,
    openInbox,
    startNewLead,
    username,
    staff,
    inspectionStaff = [],
    isTechnicianName,
    globalSearch: searchQuery,
    setGlobalSearch: setSearchQuery,
  } = useAdminPageCtx();

  const [rosterWeekOffset, setRosterWeekOffset] = useState(0);
  const [rosterRoleFilter, setRosterRoleFilter] = useState<"all" | "inspectors" | "technicians">("all");

  const bookingRules = staffBookingRules(useBookingRules());
  const _now = useMemo(() => new Date(), []);
  // All "today/tomorrow" references must use Australian Eastern Time so the
  // dashboard rolls over at AU midnight, not UTC midnight.
  const _dayKey = (v?: string) => formatApptDate(v, { year: "numeric", month: "2-digit", day: "2-digit" });
  const _apptMinutes = (value?: string) => {
    if (!value) return null;
    const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(formatApptTime(value));
    if (!match) return null;
    const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === "PM" ? 12 : 0);
    return hour * 60 + Number(match[2]);
  };
  // Booking rules are keyed by ISO date (YYYY-MM-DD) so scheduled changeovers
  // resolve correctly; day keys above are the en-AU "DD/MM/YYYY" display form.
  const _ymd = (dayKey: string) => {
    const [d, m, y] = dayKey.split("/");
    return y && m && d ? `${y}-${m}-${d}` : "";
  };
  const fmtScheduleDate = (d: Date) =>
    d.toLocaleDateString("en-AU", { timeZone: "Australia/Sydney", weekday: "short", day: "numeric", month: "short", year: "numeric" });
  
  const rosterDays = useMemo(() => {
    const list = [];
    let step = 0;
    while (list.length < 6) {
      const d = new Date(_now);
      d.setDate(d.getDate() + (rosterWeekOffset * 7) + step);
      step++;
      // Skip weekdays closed for both inspections and jobs
      const iso = _ymd(_dayKey(d.toISOString()));
      if (!dayHours(bookingRules, "inspection", d.getDay(), iso).open && !dayHours(bookingRules, "job", d.getDay(), iso).open) {
        if (step > 14) break;
        continue;
      }
      list.push({
        dateObj: d,
        dateKey: _dayKey(d.toISOString()),
        dayOfWeek: d.getDay(),
        dayName: d.toLocaleDateString("en-AU", { weekday: "short" }),
        fullDate: d.toLocaleDateString("en-AU", { day: "numeric", month: "short" }),
      });
    }
    return list;
  }, [_now, rosterWeekOffset, bookingRules]);

  // Combined field staff list including all active inspectors and technicians
  const activeStaffRosterList = useMemo(() => {
    const list: Array<{
      id: string;
      name: string;
      username?: string;
      role: string;
      avatar: string;
      isInspector: boolean;
    }> = [];
    const seen = new Set<string>();

    // 1. All active inspectors (from inspectionStaff & staff with role "inspection" | "field")
    const allInspectors = [
      ...inspectionStaff.filter((s) => s.active !== false),
      ...(staff || []).filter(
        (s) => s.active !== false && (s.role === "inspection" || s.role === "field")
      ),
    ];
    for (const insp of allInspectors) {
      const name = (insp.name?.trim() || insp.username || "").trim();
      const key = ((insp.username || name) || "").toLowerCase().trim();
      if (name && !seen.has(key)) {
        seen.add(key);
        list.push({
          id: insp.id || key,
          name,
          username: insp.username,
          role: "Inspector (Inspection Only)",
          avatar: (name || "I")[0].toUpperCase(),
          isInspector: true,
        });
      }
    }

    // 2. All active technicians (from assignableTechnicians & staff with role "technician")
    const allTechs = assignableTechnicians.filter((t) => t.active !== false);
    for (const t of allTechs) {
      const name = (t.name?.trim() || (t as any).username || "").trim();
      const key = (((t as any).username || name) || "").toLowerCase().trim();
      if (name && !seen.has(key)) {
        seen.add(key);
        list.push({
          id: t.id || key,
          name,
          username: (t as any).username,
          role: t.role ? `${t.role}` : "Technician (Jobs Only)",
          avatar: (name || "T")[0].toUpperCase(),
          isInspector: false,
        });
      }
    }

    return list;
  }, [assignableTechnicians, inspectionStaff, staff]);

  const filteredRosterList = useMemo(() => {
    if (rosterRoleFilter === "inspectors") {
      return activeStaffRosterList.filter((s) => s.isInspector);
    }
    if (rosterRoleFilter === "technicians") {
      return activeStaffRosterList.filter((s) => !s.isInspector);
    }
    return activeStaffRosterList;
  }, [activeStaffRosterList, rosterRoleFilter]);

  const inspectorCount = useMemo(() => activeStaffRosterList.filter((s) => s.isInspector).length, [activeStaffRosterList]);
  const technicianCount = useMemo(() => activeStaffRosterList.filter((s) => !s.isInspector).length, [activeStaffRosterList]);

  // The dashboard roster grid uses a consistent 9 AM–5 PM window.
  const getRosterSlotsForDay = useCallback(() => {
    return Array.from({ length: 8 }, (_, k) => {
      const hour = 9 + k;
      return {
        hour,
        time: formatHHmm(`${String(hour).padStart(2, "0")}:00`),
      };
    });
  }, []);

  // Detailed hourly slot status for compact visual schedule matching Image 2
  const getStaffSlotHourStatus = useCallback(
    (
      member: { id: string; name: string; username?: string; isInspector: boolean },
      dateKey: string,
      dayOfWeek: number,
      hour: number
    ): { status: "available" | "booked" | "closed"; detail: string } => {
      // 1. Closed day or outside this member's configured hours (inspectors follow
      //    inspection hours, technicians follow job hours).
      const hrs = dayHours(bookingRules, member.isInspector ? "inspection" : "job", dayOfWeek, _ymd(dateKey));
      const technician = assignableTechnicians.find((tech) => tech.id === member.id);
      if (!member.isInspector && (!technician || !technician.active)) {
        return { status: "closed", detail: "Technician inactive" };
      }
      if (!hrs.open) {
        return { status: "closed", detail: `${WEEKDAY_NAMES[dayOfWeek]} Closed` };
      }
      if (hour < Math.floor(toMinutes(hrs.start) / 60) || hour >= Math.ceil(toMinutes(hrs.end) / 60)) {
        return { status: "closed", detail: `Outside Working Hours (${formatHHmm(hrs.start)} – ${formatHHmm(hrs.end)})` };
      }

      const lowerName = member.name.toLowerCase().trim();
      const lowerUser = (member.username || "").toLowerCase().trim();
      const sId = member.id;

      const memberLeads = scopedLeads.flatMap(lead => leadBookings(lead).filter(booking => booking.type === (member.isInspector ? "inspection" : "job") && booking.status !== "Cancelled").map(booking => bookingLead(lead, booking))).filter((l) => {
        if (l.status === "Lost" || l.status === "Cancelled") return false;

        if (member.isInspector) {
          if (sId && l.inspectorId && [sId, lowerName, lowerUser].includes(l.inspectorId.trim().toLowerCase())) return true;
          if (l.inspectionReport?.inspectorName) {
            const rep = l.inspectionReport.inspectorName.toLowerCase().trim();
            if (rep && !/^(?:inspector|field inspector)$/i.test(rep) && (rep === lowerName || rep === lowerUser)) return true;
          }
          if (l.assigned) {
            const ass = l.assigned.toLowerCase().trim();
            if (ass !== "unassigned" && (ass === lowerName || ass === lowerUser)) return true;
          }
          return false;
        } else {
          const matchesMember = (value?: string) => {
            const normalized = value?.trim().toLowerCase();
            return Boolean(normalized && normalized !== "unassigned" && [sId.toLowerCase(), lowerName, lowerUser].includes(normalized));
          };
          if (matchesMember(l.technician) || matchesMember(l.technicianId) || matchesMember(l.technicianUsername)) return true;
          if (matchesMember(l.assigned)) return true;
          return false;
        }
      });

      const dayLeads = memberLeads.filter((l) => {
        const segments = member.isInspector ? l.inspectionWorkSegments : l.jobWorkSegments;
        if (segments?.some(segment => segment.date === _ymd(dateKey))) return true;
        const d = member.isInspector ? (l.inspectionAt || l.jobAt) : (l.jobAt || l.inspectionAt);
        return Boolean(d && _dayKey(d) === dateKey);
      });

      // Check if this hour is booked
      for (const lead of dayLeads) {
        const segments = member.isInspector ? lead.inspectionWorkSegments : lead.jobWorkSegments;
        const dateSegments = segments?.filter(segment => segment.date === _ymd(dateKey)) || [];
        const d = member.isInspector ? (lead.inspectionAt || lead.jobAt) : (lead.jobAt || lead.inspectionAt);
        const endAt = member.isInspector ? lead.inspectionEndAt : lead.jobEndAt;
        const intervals = dateSegments.length
          ? dateSegments.map(segment => {
              const start = _apptMinutes(`${segment.date}T${segment.time}`);
              return start === null ? null : { start, end: start + segment.scheduledMinutes };
            }).filter((interval): interval is { start: number; end: number } => interval !== null)
          : (() => {
              if (!d || _dayKey(d) !== dateKey) return [];
              const start = _apptMinutes(d);
              if (start === null) return [];
              const end = endAt && _dayKey(endAt) === dateKey ? _apptMinutes(endAt) : null;
              const duration = end !== null && end > start
                ? end - start
                : savedLeadBookingMinutes(lead, member.isInspector ? "inspection" : "job");
              return [{ start, end: start + duration }];
            })();

        if (intervals.some(interval => (hour + 1) * 60 > interval.start && hour * 60 < interval.end)) {
          const jobNoStr = lead.jobNo ? `#${lead.jobNo.replace(/^(?:JobNo-|JOB-?)/i, "")}` : `#${lead.id.slice(-4)}`;
          const typeStr = member.isInspector ? "Inspection" : "Job";
          return {
            status: "booked",
            detail: `Booked: ${jobNoStr} ${lead.name || "Customer"} (${typeStr})`,
          };
        }

      }

      return { status: "available", detail: "Available (Free for Booking)" };
    },
    [scopedLeads, isTechnicianName, bookingRules, assignableTechnicians]
  );

  const statusCards = [
    {
      label: "Total Leads",
      icon: <Mail className="w-4 h-4 text-slate-700" />,
      iconBg: "bg-slate-200/80",
      cardBg: "bg-slate-50/80 border-slate-200/90 text-slate-700",
      countColor: "text-slate-900",
      statuses: [] as string[],
    },
    {
      label: "New Leads",
      icon: <UserPlus className="w-4 h-4 text-blue-600" />,
      iconBg: "bg-blue-100",
      cardBg: "bg-blue-50/80 border-blue-200/90 text-blue-800",
      countColor: "text-blue-600",
      statuses: ["New", "New Lead"],
    },
    {
      label: "Waiting for Information",
      icon: <Inbox className="w-4 h-4 text-amber-600" />,
      iconBg: "bg-amber-100",
      cardBg: "bg-amber-50/80 border-amber-200/90 text-amber-800",
      countColor: "text-amber-600",
      statuses: ["Waiting for Info", "Waiting for Information", "Pending Info"],
    },
    {
      label: "Contacted",
      icon: <Phone className="w-4 h-4 text-sky-600" />,
      iconBg: "bg-sky-100",
      cardBg: "bg-sky-50/80 border-sky-200/90 text-sky-800",
      countColor: "text-sky-600",
      statuses: ["Contacted"],
    },
    {
      label: "Inspection Booked",
      icon: <CalendarDays className="w-4 h-4 text-purple-600" />,
      iconBg: "bg-purple-100",
      cardBg: "bg-purple-50/80 border-purple-200/90 text-purple-800",
      countColor: "text-purple-600",
      statuses: ["Inspection Booked"],
    },
    {
      label: "Inspection In Progress",
      icon: <ClipboardList className="w-4 h-4 text-rose-600" />,
      iconBg: "bg-rose-100",
      cardBg: "bg-rose-50/80 border-rose-200/90 text-rose-800",
      countColor: "text-rose-600",
      statuses: ["Inspection In Progress", "Inspection En Route", "Inspection Arrived"],
    },
    {
      label: "Inspection Completed",
      icon: <Camera className="w-4 h-4 text-violet-600" />,
      iconBg: "bg-violet-100",
      cardBg: "bg-violet-50/80 border-violet-200/90 text-violet-800",
      countColor: "text-violet-600",
      statuses: ["Inspection Completed"],
    },
    {
      label: "Quote waiting for approval",
      // Quote sent → waiting for customer to accept / negotiate.
      icon: <Briefcase className="w-4 h-4 text-amber-700" />,
      iconBg: "bg-amber-200/70",
      cardBg: "bg-amber-100/70 border-amber-300 text-amber-900",
      countColor: "text-amber-700",
      statuses: [QUOTE_WAITING_FILTER],
    },
    {
      label: "Quote Accepted",
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
      iconBg: "bg-emerald-100",
      cardBg: "bg-emerald-50/80 border-emerald-200/90 text-emerald-800",
      countColor: "text-emerald-600",
      statuses: [QUOTE_ACCEPTED_FILTER],
    },
    {
      label: "Job Booked",
      icon: <CalendarDays className="w-4 h-4 text-blue-600" />,
      iconBg: "bg-blue-100",
      cardBg: "bg-blue-50/80 border-blue-200/90 text-blue-800",
      countColor: "text-blue-600",
      statuses: ["Job Booked", "Scheduled", "Job Confirmed"],
    },
    {
      label: "Job In Progress",
      icon: <Wrench className="w-4 h-4 text-amber-600" />,
      iconBg: "bg-amber-100",
      cardBg: "bg-amber-50/80 border-amber-200/90 text-amber-800",
      countColor: "text-amber-600",
      statuses: ["Job In Progress", "Job En Route", "Job Arrived"],
    },
    {
      label: "Job Done",
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
      iconBg: "bg-emerald-100",
      cardBg: "bg-emerald-50/80 border-emerald-200/90 text-emerald-800",
      countColor: "text-emerald-600",
      statuses: ["Job Done"],
    },
    {
      label: "Payment Pending",
      icon: <ArrowRight className="w-4 h-4 text-rose-600" />,
      iconBg: "bg-rose-100",
      cardBg: "bg-rose-50/80 border-rose-200/90 text-rose-800",
      countColor: "text-rose-600",
      statuses: ["Payment Pending"],
    },
    {
      label: "Partial Payment",
      icon: <PieChart className="w-4 h-4 text-indigo-600" />,
      iconBg: "bg-indigo-100",
      cardBg: "bg-indigo-50/80 border-indigo-200/90 text-indigo-800",
      countColor: "text-indigo-600",
      statuses: ["Partial Payment"],
    },
    {
      label: "Payment Received",
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
      iconBg: "bg-emerald-100",
      cardBg: "bg-emerald-50/80 border-emerald-200/90 text-emerald-800",
      countColor: "text-emerald-600",
      statuses: ["Payment Received", "Paid"],
    },
    {
      label: "Warranty Sent",
      icon: <ShieldCheck className="w-4 h-4 text-purple-600" />,
      iconBg: "bg-purple-100",
      cardBg: "bg-purple-50/80 border-purple-200/90 text-purple-800",
      countColor: "text-purple-600",
      statuses: ["Warranty Sent"],
    },
    {
      label: "Warranty Not Provided",
      icon: <ShieldAlert className="w-4 h-4 text-slate-600" />,
      iconBg: "bg-slate-200/80",
      cardBg: "bg-slate-100/90 border-slate-200/90 text-slate-700",
      countColor: "text-slate-700",
      statuses: ["Warranty Not Provided", "No Warranty"],
    },
    {
      label: "Completed",
      icon: <CheckCircle2 className="w-4 h-4 text-blue-300" />,
      iconBg: "bg-slate-700",
      cardBg: "bg-[#1E293B] border-slate-700 text-white shadow-xs",
      countColor: "text-white",
      statuses: ["Completed", "Closed"],
    },
    {
      label: "Lost / No Response",
      icon: <XCircle className="w-4 h-4 text-rose-600" />,
      iconBg: "bg-rose-100",
      cardBg: "bg-rose-50/80 border-rose-200/90 text-rose-800",
      countColor: "text-rose-600",
      statuses: ["Lost", "Lost / No Response", "Cancelled", "No Response"],
    },
  ];


  return (
    <div className="-mt-2 sm:-mt-4 space-y-4">
      {/* 1. Dynamic Header Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Search input */}
        <div className="flex items-center gap-3 flex-1 min-w-[280px]">
          <button type="button" className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 cursor-pointer">
            <Menu className="w-5 h-5" />
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (searchQuery.trim()) {
                setSearchQuery(searchQuery.trim());
                setCurrentView("leads");
              }
            }}
            className="relative flex-1 max-w-xl"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search job #, name, phone, email, service..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50/90 border border-slate-200/90 rounded-xl focus:outline-hidden focus:border-blue-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
            />
          </form>
        </div>

        {/* Right: Live Date selector, notification, help & user info */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200/90 bg-white text-xs font-semibold text-slate-700 shadow-2xs cursor-pointer hover:bg-slate-50">
            <CalendarDays className="w-4 h-4 text-blue-600" />
            <span>{fmtScheduleDate(_now)}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </div>

          <button type="button" onClick={() => openInbox()} className="relative p-2 text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 cursor-pointer transition-colors" title="Open Inbox">
            <Bell className="w-4 h-4" />
            {unreadReplyCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                {unreadReplyCount}
              </span>
            )}
          </button>

          <button type="button" className="p-2 text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 cursor-pointer transition-colors" title="Help">
            <HelpCircle className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              {(username || "Manager")[0].toUpperCase()}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-bold text-slate-900 leading-tight">{username || "Manager"}</div>
              <div className="text-[10px] text-slate-400 font-medium leading-tight capitalize">{role || "Administrator"}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>
      </div>

      {searchQuery.trim() ? <LeadsView /> : <>
      {(role === "manager" || role === "super_admin" || role === "intake") && <ManagerNotesCard key={username} />}
      {(["groutix", "groutncaulk"] as const satisfies readonly LeadBrand[]).map(brand => {
        const brandName = getLeadBrand(brand).name;
        const brandLeads = scopedLeads.filter(lead => matchesLeadBrand(lead, brand));
        return (
          <section key={brand} aria-label={`Today at a Glance – ${brandName}`} className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
            {/* Top Header Row */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-[#0B1E68] tracking-tight">
                  Today at a Glance <span className="text-slate-500">· {brandName}</span>
                </h2>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => startNewLead(brand)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Lead
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentView("dispatch", { brand })}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B1736] hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
                >
                  <Truck className="w-3.5 h-3.5 text-blue-300" /> Open Dispatch
                </button>

                <button
                  type="button"
                  onClick={openInbox}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E1B4B] hover:bg-indigo-950 text-white text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
                >
                  <Mail className="w-3.5 h-3.5 text-blue-300" /> Open Inbox
                </button>
              </div>
            </div>

            {/* Status Cards Grid (Compact 2-row view without scrolling) */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 lg:grid-cols-10 xl:grid-cols-11 gap-1.5 sm:gap-2 pt-1">
              {(role === "intake" ? statusCards.slice(0, statusCards.findIndex(c => c.label === "Job Done") + 1) : statusCards).map(c => {
                const statusFilter = c.statuses.join("|");
                const count = statusFilter ? brandLeads.filter(lead => matchesQuoteStatusFilter(lead, statusFilter)).length : brandLeads.length;
                return (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => openLeadsFiltered(c.statuses, brand)}
                  className={`flex flex-col items-center justify-between p-1.5 sm:p-2 rounded-xl border ${c.cardBg} transition-all hover:scale-[1.03] hover:shadow-xs cursor-pointer text-center group/card min-w-0 w-full min-h-[62px] shadow-2xs`}
                  title={`${c.label}: ${count} leads (click to view)`}
                >
                  <div className={`p-1 rounded-md ${c.iconBg} mb-0.5 shrink-0 transition-transform group-hover/card:scale-110 [&>svg]:w-3.5 [&>svg]:h-3.5`}>
                    {c.icon}
                  </div>
                  <span className="text-[10px] font-bold leading-tight truncate w-full px-0.5 text-slate-700" title={c.label}>
                    {c.label}
                  </span>
                  <span className={`text-base font-black tabular-nums leading-none mt-0.5 ${c.countColor}`}>
                    {count}
                  </span>
                </button>
                );
              })}
            </div>
          </section>
        );
      })}

      {role === "intake" ? <LeadsView /> : <>
      {/* 4. Dynamic Available Slots (Next 7 Days) Schedule Grid */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 space-y-4">
        {/* Header with Title, Role Filters, Legend & Date Navigator */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div>
              <h2 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                Available Slots (Working Days)
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Technician &amp; inspector work availability and booking status at a glance (Mon–Sat).
              </p>
            </div>

            {/* Quick Role Filter Pills */}
            <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/60 self-start sm:self-auto sm:ml-2">
              <button
                type="button"
                onClick={() => setRosterRoleFilter("all")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  rosterRoleFilter === "all"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All Team ({activeStaffRosterList.length})
              </button>
              <button
                type="button"
                onClick={() => setRosterRoleFilter("inspectors")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  rosterRoleFilter === "inspectors"
                    ? "bg-indigo-600 text-white shadow-2xs"
                    : "text-slate-600 hover:text-indigo-700"
                }`}
              >
                <Eye className="w-3 h-3" />
                Inspectors ({inspectorCount})
              </button>
              <button
                type="button"
                onClick={() => setRosterRoleFilter("technicians")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  rosterRoleFilter === "technicians"
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Wrench className="w-3 h-3" />
                Technicians ({technicianCount})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
            {/* Legend */}
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-600">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[2px] bg-[#4ade80]" />
                <span>Available</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[2px] bg-[#fb7185]" />
                <span>Booked</span>
              </div>
            </div>

            {/* Live Date Range Navigator */}
            <div className="flex items-center gap-2 px-3 py-1 rounded-xl border border-slate-200/90 bg-white text-slate-700 shadow-2xs">
              <button
                type="button"
                onClick={() => setRosterWeekOffset((v) => v - 1)}
                className="p-0.5 text-slate-400 hover:text-slate-800 cursor-pointer"
                title="Previous Week"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold">
                {rosterDays[0]?.dayName}, {rosterDays[0]?.fullDate} - {rosterDays[rosterDays.length - 1]?.dayName}, {rosterDays[rosterDays.length - 1]?.fullDate}
              </span>
              <button
                type="button"
                onClick={() => setRosterWeekOffset((v) => v + 1)}
                className="p-0.5 text-slate-400 hover:text-slate-800 cursor-pointer"
                title="Next Week"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Available Slots Table Grid (Matching Image 2 Compact Hourly Design) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 font-bold bg-slate-50/50">
                <th className="py-2.5 px-3 min-w-[150px] text-xs font-extrabold text-blue-950">Technician</th>
                <th className="py-2.5 px-2 min-w-[120px] text-xs font-extrabold text-blue-950">Role</th>
                {rosterDays.map((d, idx) => (
                  <th key={idx} className="py-2 px-1.5 text-center border-l border-slate-200/80 bg-slate-50/80">
                    <div className="font-extrabold text-xs text-blue-950">
                      {d.dayName}
                    </div>
                    <div className="text-[10px] text-slate-500 font-semibold">{d.fullDate}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRosterList.length === 0 && (
                <tr>
                  <td colSpan={rosterDays.length + 2} className="py-8 text-center text-slate-400 text-xs font-medium">
                    No field staff configured for this filter
                  </td>
                </tr>
              )}
              {filteredRosterList.map((member) => (
                <tr key={member.id} className="hover:bg-slate-50/40 transition-colors">
                  {/* Column 1: Technician Avatar & Name */}
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-full text-white flex items-center justify-center font-extrabold text-xs shrink-0 shadow-2xs ${
                          member.isInspector ? "bg-indigo-600" : "bg-slate-900"
                        }`}
                      >
                        {member.avatar}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 text-xs truncate">{member.name}</div>
                        {member.username && member.username !== member.name ? (
                          <div className="text-[10px] text-slate-400 font-normal truncate">@{member.username}</div>
                        ) : (
                          <div className="text-[10px] text-slate-400 font-normal truncate">{member.role.split(" ")[0]}</div>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Column 2: Role */}
                  <td className="py-2 px-2 align-middle">
                    {member.isInspector ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                        <Eye className="w-3 h-3 text-indigo-500" />
                        Inspector
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-slate-100 text-slate-700 border border-slate-200/80">
                        <Wrench className="w-3 h-3 text-slate-500" />
                        Technician
                      </span>
                    )}
                  </td>

                  {/* Day Slots: configured booking hours for each weekday */}
                  {rosterDays.map((day, dIdx) => {
                    const daySlots = getRosterSlotsForDay();
                    return (
                      <td key={dIdx} className="py-2 px-1 border-l border-slate-100 align-middle text-center">
                        <div className="inline-flex flex-col gap-0.5 p-1 rounded-md bg-white border border-slate-200/60 shadow-2xs">
                          <div className="grid grid-cols-9 gap-0.5">
                            {daySlots.map((slot) => <span key={slot.hour} className="text-[8px] font-bold text-slate-400 leading-none text-center select-none">{slot.hour % 12 || 12}</span>)}
                            <span className="text-[8px] font-bold text-slate-400 leading-none text-center select-none">5</span>
                          </div>
                          <div className="grid grid-cols-8 gap-0.5">
                            {(() => {
                              const statuses = daySlots.map(slot => ({ slot, info: getStaffSlotHourStatus(member, day.dateKey, day.dayOfWeek, slot.hour) }));
                              // Adjacent booked hours with the same booking detail share one box.
                              const groups: Array<{ start: number; count: number; status: typeof statuses[number]["info"]; slot: typeof daySlots[number] }> = [];
                              for (let i = 0; i < statuses.length; i++) {
                                const current = statuses[i];
                                const prevGroup = groups[groups.length - 1];
                                if (current.info.status === "booked" && prevGroup?.status.status === "booked" && prevGroup.status.detail === current.info.detail) prevGroup.count++;
                                else groups.push({ start: i, count: 1, status: current.info, slot: current.slot });
                              }
                              return groups.map((group) => (
                                <div key={group.start} style={{ gridColumn: `${group.start + 1} / span ${group.count}` }}
                                  onClick={() => openDispatch(member.isInspector ? "inspections" : "jobs", member.name)}
                                  className={`h-3.5 sm:h-4 rounded-[2px] cursor-pointer transition-all duration-150 hover:brightness-95 ${
                                    group.status.status === "booked" ? "bg-[#fb7185] shadow-2xs" : group.status.status === "closed" ? "bg-slate-200" : "bg-[#4ade80]"
                                  }`}
                                  title={`${member.name} • ${day.dayName} ${day.fullDate} (${group.slot.time})${group.count > 1 ? ` – ${formatHHmm(`${String(group.slot.hour + group.count).padStart(2, "0")}:00`)}` : ""}\n${group.status.detail}\nClick to view ${member.name}'s ${member.isInspector ? "inspections" : "jobs"} in Dispatch`}
                                />
                              ));
                            })()}
                          </div>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Dynamic Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 px-1 text-xs text-slate-400 font-medium">
        <div>© {new Date().getFullYear()} Groutix. All rights reserved.</div>
        <div className="text-blue-600 font-semibold">Cleaner Spaces, Healthier Homes.</div>
      </div>
      </>}
      </>}
    </div>
  );
}
