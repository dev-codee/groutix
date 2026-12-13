"use client";

import { flexiGroutItem, flexiGroutText, isPolymerGrout } from "@/lib/flexiGrout";
import { brandCustomerCopy, getLeadBrand, isLeadBrand, matchesLeadBrand, type LeadBrand } from "@/lib/leadBrand";
import { invoiceNumberForJob } from "@/lib/documentNumbers";
import { MailMessageActions } from "@/components/admin/MailMessageActions";
import { conversationRecipient } from "@/lib/conversationRecipient";
import { EmailBodyEditor, type EmailBodyEditorHandle } from "@/components/admin/EmailBodyEditor";
import { formatEmailReplyToHtml } from "@/lib/emailReplyFormatting";

import { publishCrmChange, subscribeCrmChanges } from "@/lib/crmChanges";
import { financeFilterStatus, financeWorkVisible, releaseFinanceCompletions, type FinanceCompletionHolds } from "@/lib/financeCompletion";
import { statusFilterAfterChange } from "@/lib/statusFilterTransition";

import { useInvoiceDeliveries, notifyInvoiceDeliveryChanged } from "@/components/admin/InvoiceDeliveryHistory";
import { SendInvoiceToQuickBooksButton } from "@/components/admin/SendInvoiceToQuickBooksButton";
import { invoiceBalance, invoicePaymentStatus } from "@/lib/invoiceBalance";
import { canDeleteInvoiceDraft } from "@/lib/invoiceDeletion";
import { invoiceDraftForLead } from "@/lib/invoiceDraft";
import { uploadJobPhotos } from "@/lib/uploadJobPhotos";
import { DEFAULT_INVOICE_ACCOUNT_NUMBER, invoiceAccountNumber as resolveInvoiceAccountNumber } from "@/lib/invoicePayment";

import { QuoteCuringNotice } from "@/components/QuoteCuringNotice";
import { InvoicePaymentModal, openInvoicePayment } from "@/components/admin/InvoicePaymentModal";
import { PaymentReceiptModal, openPaymentReceipt } from "@/components/admin/PaymentReceiptModal";
import { downloadAttachment } from "@/lib/downloadAttachment";
import { preferredCustomerQuote, customerQuoteLead } from "@/lib/customerQuoteSelection";
import { dashboardLeadsFirst, hasScheduledInspection, roleVisitVisibleThroughDay } from "@/lib/leadOrder";
import { EmailMessageText } from "@/components/admin/EmailMessageText";
import { matchesQuoteStatusFilter } from "@/lib/quoteAcceptance";

import { jobBookingRows, selectedJobBooking, leadRowKey, visibleInRole } from "@/lib/leadBookings";
import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import { normalizeBusinessPhoneText } from "@/lib/phone";
import { QuoteSaveButton } from "@/components/admin/QuoteSaveButton";
import { jobNumberChanges } from "@/lib/jobNumberChanges";
import { loadCrmLeads, loadLeadDetails } from "@/lib/loadCrmLeads";
import { saveLeadChanges } from "@/lib/saveLeadChanges";
import { QuoteLeadDetailsForm } from "@/components/admin/QuoteLeadDetailsForm";
import { quoteUnitPriceExGst } from "@/lib/quotePricing";
import { quoteLeadDetails } from "@/lib/quoteLeadDetails";
import type { CustomerQuote } from "@/lib/customerQuotes";
import { DocumentDeliveryStatus } from "@/components/admin/DocumentDeliveryStatus";
import { quoteDeliveryTimes } from "@/lib/quoteDelivery";
import { reorderItems } from "@/lib/reorderItems";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Boxes,
  Wallet,
  BarChart3,
  FileText,
  LogOut,
  RefreshCcw,
  Plus,
  Phone,
  Mail,
  FileSpreadsheet,
  Camera,
  Upload,
  Download,
  MessageSquare,
  MessageCircle,
  Navigation,
  Route,
  ShieldCheck,
  ShieldAlert,
  Edit3,
  Save,
  Trash2,
  Search,
  CheckSquare,
  Square,
  Menu,
  X,
  Printer,
  Paperclip,
  Send,
  ExternalLink,
  Users,
  Bell,
  Briefcase,
  UserCheck,
  Loader2,
  ZoomIn,
  Image as ImageIcon,
  Sparkles,
  CalendarDays,
  Check,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Clock,
  ArrowRight,
  ClipboardList,
  HardHat,
  Eye,
  CheckCircle2,
  Smartphone,
  MapPin,
  Wrench,
  Maximize2,
  Minimize2,
  Settings,
  Map as MapIcon,
  CalendarClock,
  GripHorizontal,
  RotateCcw,
  ArrowDown,
  Truck,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Heading2,
  Heading3,
  Link2,
  Minus,
  BookmarkPlus
} from "lucide-react";
import { useAdminBasePath, useAdminRole, useAdminUsername, useAdminWorkspace } from "@/components/admin/AdminProvider";
import { useSiteContent } from "@/components/SiteContentProvider";
import { prepareCustomerSms, smsReplyNotice, smsSegmentCount, SMS_MAX_CHARS } from "@/lib/smsMessage";
import { InboxView } from "@/components/admin/views/InboxView";
import ApplicationsPanel from "@/components/admin/ApplicationsPanel";
import { VisitNotificationDialog } from "@/components/admin/VisitNotificationDialog";
import type { VisitNotificationReport } from "@/lib/visitNotification";
import { getLeadConversation as getConversation, mergeConversationLead } from "@/lib/customerInbox";
import { leadEditChanges } from "@/lib/leadEdit";
import { canView as roleCanView, ROLE_DEFAULT_VIEW, ROLE_LABELS, isRole, type Role } from "@/lib/roles";
import { STATUS_KEYS, STAGES, type StageGroup, inRoleQueue, stageOwner, statusAfterBooking, JOB_STATUSES, INTAKE_STATUSES, INSPECTION_STATUSES, TECHNICIAN_STATUSES, FIELD_STATUSES, FINANCE_STATUSES, isFlowCompleted, isFlowInProgress } from "@/lib/pipeline";
import {
  SERVICE_TEMPLATES,
  DEFAULT_QUOTE_CONDITIONS,
  GROUTIX_QUOTE_TERMS,
  type ServiceTemplate
} from "@/lib/serviceTemplates";
import {
  parseCustomerServices,
  getMatchedQuoteItemsForLead,
  getQuoteMatchesForLead
} from "@/lib/serviceMatching";
import { checklistRequestText } from "@/lib/checklistOptions";
import { jobChecklistText, quoteCustomerMessage } from "@/lib/quoteJobChecklist";
import { TemplatePicker } from "@/components/admin/TemplatePicker";
import { isQuoteScopeHeading } from "@/lib/quoteScope";
import type { QboStatus } from "@/lib/quickbooks";
import { drawWarrantyCertificate, WARRANTY_CERTIFICATE_WIDTH, WARRANTY_CERTIFICATE_HEIGHT, WARRANTY_CERTIFICATE_TEMPLATE } from "@/lib/warrantyCertificate";
import { InspectionModal } from "@/components/admin/InspectionModal";
import type { InspectionReportDoc } from "@/lib/inspection";
import { stripQuotedReply } from "@/lib/emailClean";
import {
  EMAIL_TEMPLATES,
  renderEmailTemplate,
  DYNAMIC_EMAIL_TAGS,
  SAMPLE_TEMPLATE_CONTEXT,
  extractTemplateTags,
  formatEmailContentToHtml,
  type EmailTemplate,
  type DynamicTagInfo,
} from "@/lib/emailTemplates";
import { formatAppt, formatApptDate, formatApptTime, formatApptTimeRange } from "@/lib/scheduling";
import { ScopeOfWorkPanel } from "@/components/admin/ScopeOfWorkPanel";
import { AdminPageProvider } from "@/components/admin/AdminPageContext";
import { IntakeLeadRow } from "@/components/admin/rows/IntakeLeadRow";
import { FieldLeadRow } from "@/components/admin/rows/FieldLeadRow";
import { TechnicianLeadRow } from "@/components/admin/rows/TechnicianLeadRow";
import { FinanceLeadRow } from "@/components/admin/rows/FinanceLeadRow";
import { StandardLeadCard } from "@/components/admin/rows/StandardLeadCard";
import { ManagerDashboard } from "@/components/admin/ManagerDashboard";
import type { Lead, QuoteItem, CustomerMessage, GpsCheckin, WarrantyDoc, ActivityEntry, CrmTask, StaffMember } from "@/components/admin/types";
import {
  JOB_NO_START, JOB_NO_PREFIX, STATUS_LIST,
  getNewLeadsCutoffMs, isLegacyLead, extractJobNoNumeric, generateJobNos,
  visitStepsFor, INSPECTION_STEPS, JOB_STEPS, INSPECTION_PHASE, JOB_PHASE,
  getRoleStatusOptions, normalizeStatus, esc, fmtDate, fmtDateOnly,
  fmtDateBadge, fmtTimeBadge, getLeadQuoteTotal, getWhatsAppLink,
  getStepActive, getLatestStepIndex, calcResponseTime, isRedundantScope,
  getFollowupPrompt,
} from "@/lib/adminHelpers";
import { ScheduleView } from "@/components/admin/ScheduleView";
import { getUnassignedSchedulingType } from "@/lib/unassignedLeads";
import { ScheduleCalendarView } from "@/components/admin/ScheduleCalendarView";
import { ZonesView } from "@/components/admin/views/ZonesView";
import { DispatchView } from "@/components/admin/views/DispatchView";
import { AnalyticsView } from "@/components/admin/views/AnalyticsView";
import { LeadsView } from "@/components/admin/views/LeadsView";
import { QuotesView } from "@/components/admin/views/QuotesView";
import { JobsView } from "@/components/admin/views/JobsView";
import { CustomersView } from "@/components/admin/views/CustomersView";
import { TeamView } from "@/components/admin/views/TeamView";
import { TeamEarningsView } from "@/components/admin/views/TeamEarningsView";
import { MaterialsView } from "@/components/admin/views/MaterialsView";
import { TechniciansView } from "@/components/admin/views/TechniciansView";
import { CompletedView } from "@/components/admin/views/CompletedView";
import { RecycleBinView } from "@/components/admin/views/RecycleBinView";
import type { Stats } from "@/components/admin/views/AnalyticsView";
import { GpsModal } from "@/components/admin/modals/GpsModal";
import { PhotoLightbox, type PreviewPhoto } from "@/components/admin/modals/PhotoLightbox";
import { PhotosModal } from "@/components/admin/modals/PhotosModal";
import { TeamChatModal } from "@/components/admin/modals/TeamChatModal";
import { JobCardModal } from "@/components/admin/modals/JobCardModal";
import { inspectionStatusChange } from "@/lib/inspectionCompletion";
import { LeadEditModal } from "@/components/admin/modals/LeadEditModal";
import { useTechnicians, publishTechnicianChanges } from "@/lib/useTechnicians";
import { SiteContentView } from "@/components/admin/views/SiteContentView";
import { SettingsView, settingsSection, type SettingsSection } from "@/components/admin/views/SettingsView";

// How many rows/cards to show per page in the long list views.
const PAGE_SIZE = 20;


type DashboardView =
  | "dashboard"
  | "analytics"
  | "applications"
  | "leads"
  | "inbox"
  | "quotes"
  | "jobs"
  | "completed"
  | "dispatch"
  | "schedule"
  | "zones"
  | "settings"
  | "content"
  | "customers"
  | "team"
  | "earnings"
  | "materials"
  | "technicians"
  | "recyclebin";

export default function CrmDashboardPage() {
  const { business } = useSiteContent();
  const basePath = useAdminBasePath();
  const { workspaceName, otherWorkspaceUrl } = useAdminWorkspace();
  const otherWorkspaceName = workspaceName === "Groutix" ? "Grout & Caulk" : "Groutix";
  const realRole = useAdminRole();
  const username = useAdminUsername();
  const router = useRouter();

  // A manager can "Open Dashboard" for any staff member from the Team view to
  // preview that role's dashboard without logging out. This is a client-side
  // view override only: API calls still carry the manager's own session (which
  // has full access), so it never escalates privileges — it just narrows the UI
  // to what the chosen role sees. Non-managers can't set this.
  const isManager = realRole === "manager" || realRole === "super_admin";
  const [viewAs, setViewAs] = useState<{ role: Role; name: string } | null>(null);
  const role: Role = viewAs ? viewAs.role : realRole;
  const isTechnician = role === "technician";

  // Inspection, Technician, Intake / Office, and managers can dispatch
  // technicians to jobs. The API enforces this too; this gates the UI.
  const canManageTechs = role === "inspection" || role === "field" || role === "technician" || role === "manager" || role === "super_admin" || role === "intake";
  // Per-role visibility for the lead-row sections (managers/super-admins see all).
  // Field tools (live visit, job status, tech dispatch) reuse canManageTechs.
  const showFinanceTools = role === "finance" || role === "manager" || role === "super_admin";
  const showIntakeTools = role === "intake" || role === "manager" || role === "super_admin";

  // Human-friendly label for the effective role (e.g. "Finance / Completion").
  const roleLabel = ROLE_LABELS[role] || "Staff";

  // Which tabs this role is allowed to open.
  const canSee = useCallback((view: DashboardView) => roleCanView(role, view), [role]);

  // Navigation / Views — land on the tab this role owns.
  const [currentView, setCurrentView] = useState<DashboardView>(
    () => ROLE_DEFAULT_VIEW[role] as DashboardView
  );
  const [recycleFilter, setRecycleFilter] = useState<{ leadId?: string; unreadOnly?: boolean }>({});
  const [leadBrandFilter, setLeadBrandFilter] = useState<LeadBrand>();
  const [leadsStatusFilter, setLeadsStatusFilter] = useState("");

  const [settingsTab, setSettingsTab] = useState<SettingsSection>(() =>
    typeof window === "undefined" ? "booking-hours" : settingsSection(new URLSearchParams(window.location.search).get("section"))
  );

  // Safety net: a role must never sit on a view it isn't allowed to open. If
  // the current view ever falls outside this role's permitted tabs (stale state,
  // a programmatic jump, a role change), snap back to the role's home tab. This
  // enforces "each role sees only its own pages" on top of the sidebar gating.
  useEffect(() => {
    if (!roleCanView(role, currentView)) {
      setCurrentView(ROLE_DEFAULT_VIEW[role] as DashboardView);
    }
  }, [role, currentView]);

  // URL-synced navigation: updates the address bar when switching views so the
  // browser back/forward buttons work and the URL is shareable/bookmarkable.
  const navigateTo = useCallback((view: DashboardView, filter?: { leadId?: string; unreadOnly?: boolean; brand?: LeadBrand; status?: string }) => {
    setCurrentView(view);
    setLeadBrandFilter(filter?.brand);
    if (view === "leads" && filter?.status !== undefined) setLeadsStatusFilter(filter.status);
    if (view === "recyclebin") setRecycleFilter(filter ?? {});
    if (typeof window !== "undefined") {
      const defaultView = ROLE_DEFAULT_VIEW[role] as DashboardView;
      const params = new URLSearchParams({ view });
      if (view === "settings") params.set("section", settingsTab);
      if (view === "recyclebin" && filter?.leadId) params.set("lead", filter.leadId);
      if (view === "recyclebin" && filter?.unreadOnly) params.set("unread", "1");
      if (filter?.brand) params.set("brand", filter.brand);
      if (view === "leads" && filter?.status !== undefined) params.set("status", filter.status);
      const url = view === defaultView && !filter?.brand && filter?.status === undefined ? basePath : `${basePath}?${params}`;
      window.history.pushState({ view }, "", url);
    }
  }, [role, basePath, settingsTab]);

  // Sync view from URL when the user presses the browser back/forward buttons.
  useEffect(() => {
    const handler = () => {
      const params = new URLSearchParams(window.location.search);
      const requested = params.get("view");
      const v = requested === "zones" && roleCanView(role, "settings") ? "settings" : requested;
      if (v === "settings") setSettingsTab(requested === "zones" ? "service-zones" : settingsSection(params.get("section")));
      const target = (v && roleCanView(role, v)) ? v as DashboardView : ROLE_DEFAULT_VIEW[role] as DashboardView;
      const brand = params.get("brand");
      setLeadBrandFilter((target === "leads" || target === "inbox" || target === "dispatch") && isLeadBrand(brand) ? brand : undefined);
      if (target === "leads") setLeadsStatusFilter(params.get("status") || "");
      if (target === "recyclebin") setRecycleFilter({ leadId: params.get("lead") || undefined, unreadOnly: params.get("unread") === "1" });
      setCurrentView(target);
    };
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, [role]);

  // Deep linking: support ?viewAsRole=field&viewAsName=John or ?view=team from Team
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const vRole = params.get("viewAsRole");
    const vName = params.get("viewAsName");
    const requestedView = params.get("view");
    const vView = requestedView === "zones" && roleCanView(realRole, "settings") ? "settings" : requestedView;
    if (vView === "settings") setSettingsTab(requestedView === "zones" ? "service-zones" : settingsSection(params.get("section")));
    if (vRole && isRole(vRole)) {
      if (vRole === "manager" || vRole === "super_admin") {
        setViewAs(null);
        setCurrentView("dashboard");
      } else {
        setViewAs({ role: vRole, name: vName ? decodeURIComponent(vName) : (ROLE_LABELS[vRole] || vRole) });
        setCurrentView((ROLE_DEFAULT_VIEW[vRole] as DashboardView) || "leads");
      }
    } else if (vView && roleCanView(realRole, vView)) {
      if (vView === "recyclebin") setRecycleFilter({ leadId: params.get("lead") || undefined, unreadOnly: params.get("unread") === "1" });
      const brand = params.get("brand");
      if ((vView === "leads" || vView === "inbox" || vView === "dispatch") && isLeadBrand(brand)) setLeadBrandFilter(brand);
      if (vView === "leads") setLeadsStatusFilter(params.get("status") || "");
      setCurrentView(vView as DashboardView);
    }
  }, [realRole]);

  // Current page for the long list views. One shared page is fine because only
  // one view renders at a time; it resets whenever the view or filters change so
  // you never land on an out-of-range page.
  const [page, setPage] = useState(1);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Staff directory (all roles) for the Team view and assignee pickers.
  const [staff, setStaff] = useState<
    { id: string; username: string; name: string; role: string; active: boolean }[]
  >([]);

  // Field-technician roster (name + email) and staff technicians.
  const { technicians } = useTechnicians();
  const [techName, setTechName] = useState("");
  const [techEmail, setTechEmail] = useState("");
  const [techBusy, setTechBusy] = useState(false);
  const [techError, setTechError] = useState("");
  const [deletingTechId, setDeletingTechId] = useState<string | null>(null);

  // Internal team chat (staff-to-staff messaging from the Team view).
  const [chatWith, setChatWith] = useState<{
    username: string;
    name: string;
    role: string;
  } | null>(null);
  const [chatMessages, setChatMessages] = useState<
    { id: string; from: string; to: string; text: string; createdAt: string }[]
  >([]);
  const [chatText, setChatText] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  // Unread message counts keyed by the sender's username (badges the cards).
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [deletingStaffId, setDeletingStaffId] = useState<string | null>(null);

  // On-The-Way / GPS notification state
  const [onTheWayLoading, setOnTheWayLoading] = useState<string | null>(null);
  const [etaToast, setEtaToast] = useState<{ leadId: string; msg: string } | null>(null);
  const [notificationAttempt, setNotificationAttempt] = useState<{ lead: Lead; eventType: "en_route" | "arrived"; requestId: string } | null>(null);
  const [notifyPrompt, setNotifyPrompt] = useState<{ lead: Lead; eventType: "en_route" | "arrived" } | null>(null);
  const [startJobPrompt, setStartJobPrompt] = useState<{ lead: Lead } | null>(null);
  const [startJobDays, setStartJobDays] = useState(1);
  const [staffLocations, setStaffLocations] = useState<any[]>([]);
  const [locationTrackingActive, setLocationTrackingActive] = useState(false);
  const [customerTrackingActive, setCustomerTrackingActive] = useState(false);
  const [liveGpsCoords, setLiveGpsCoords] = useState<{ lat: number; lng: number; accuracy?: number; time: string } | null>(null);
  const locationWatchRef = useRef<number | null>(null);
  // Dispatch deep-link state — set by openDispatch() so DispatchView opens on the correct tab/filter/date
  const [dispatchInitialTab, setDispatchInitialTab] = useState<"all" | "leads" | "inspections" | "jobs">("all");
  const [dispatchInitialTechFilter, setDispatchInitialTechFilter] = useState<string>("all");
  const [dispatchInitialDate, setDispatchInitialDate] = useState<string | undefined>(undefined);
  const [dispatchInitialLeadId, setDispatchInitialLeadId] = useState<string | undefined>(undefined);
  const [dispatchInitialAction, setDispatchInitialAction] = useState<"view" | "reschedule" | undefined>(undefined);
  // Schedule view tab switcher: "upcoming" (Upcoming Bookings List) vs. "calendar" (Day Calendar & Route)
  const [scheduleBookingRequest, setScheduleBookingRequest] = useState<{ leadId: string; type: "inspection" | "job"; date?: string } | null>(null);
  const [scheduleRouteRequest, setScheduleRouteRequest] = useState<{ date: string; bookingId?: string } | null>(null);
  const [scheduleTab, setScheduleTab] = useState<"upcoming" | "calendar">("upcoming");
  const scheduleHeader = (
    <>
      <div className="flex items-center gap-1.5">
        <CalendarDays className="w-4 h-4 text-[#001f97]" />
        <div>
          <h2 className="text-xs font-bold text-slate-900 leading-tight">Schedule &amp; Calendar</h2>
        </div>
      </div>

      <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/90 shadow-2xs">
        <button
          type="button"
          onClick={() => setScheduleTab("upcoming")}
          className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
            scheduleTab === "upcoming"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
          }`}
        >
          <CalendarDays className="w-3.5 h-3.5 text-[#001f97]" />
          List
        </button>
        <button
          type="button"
          onClick={() => setScheduleTab("calendar")}
          className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
            scheduleTab === "calendar"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
          }`}
        >
          <Route className="w-3.5 h-3.5 text-emerald-600" />
          Calendar &amp; Route
        </button>
      </div>
    </>
  );

  // Live AUS clock — updates every second.
  // Both states start as "" so the server and first client render agree (no
  // hydration mismatch). useEffect fires immediately after mount and sets the
  // real time; the interval keeps it ticking every second from there.
  const [liveAusTime, setLiveAusTime] = useState("");
  const [liveAusDate, setLiveAusDate] = useState("");
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setLiveAusTime(now.toLocaleTimeString("en-AU", { timeZone: "Australia/Sydney", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }));
      setLiveAusDate(now.toLocaleDateString("en-AU", { timeZone: "Australia/Sydney", weekday: "short", day: "numeric", month: "short" }));
    };
    tick(); // populate immediately on mount
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Core Data
  const [leadRecords, setLeads] = useState<Lead[]>([]);
  const leads = useMemo(() => leadRecords.map(lead => ({ ...lead, status: normalizeStatus(lead.status) })), [leadRecords]);
  const [tasks, setTasks] = useState<CrmTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const financeCompletionHoldsRef = useRef<FinanceCompletionHolds>({});
  const financeRefreshHolds = useRef<FinanceCompletionHolds | null>(null);
  const [financeCompletionHolds, setFinanceCompletionHolds] = useState<FinanceCompletionHolds>({});
  const hasFullLeadSnapshot = useRef(false);
  const [error, setError] = useState("");
  const [globalSearch, setGlobalSearch] = useState("");
  const [syncingEmails, setSyncingEmails] = useState(false);
  const [queueStatusFilter, setStatusFilter] = useState("");
  const statusFilter = currentView === "leads" ? leadsStatusFilter : queueStatusFilter;
  // Finance cards: which leads have their "Previous Details" panel expanded.
  const [openDetails, setOpenDetails] = useState<Record<string, boolean>>({});
  const [priorityFilter, setPriorityFilter] = useState("");
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [newLeadsCutoffMs, setNewLeadsCutoffMs] = useState<number>(0);
  const [showLegacyLeads, setShowLegacyLeads] = useState(false);
  // Tracks the last-seen unread-reply count so we only fire a desktop
  // notification when the number actually goes UP (a genuinely new reply).
  const prevUnreadReplies = useRef<number | null>(null);

  // Analytics View State (Previous Dashboard)
  const [analyticsDays, setAnalyticsDays] = useState<number>(30);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  // Active Modals state
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Partial<Lead> | null>(null);
  const [addressSuggestions, setAddressSuggestions] = useState<string[]>([]);
  const [addressSuggestionsOpen, setAddressSuggestionsOpen] = useState(false);
  useEffect(() => {
    if (!leadModalOpen || !editingLead?.id || !editingLead.dashboardSummary) return;
    let disposed = false;
    void loadLeadDetails(editingLead as Lead).then(detail => {
      if (!disposed) setEditingLead(current => current?.id === detail.id ? { ...current, activity: detail.activity } : current);
    }).catch(error => { if (!disposed) setError(error instanceof Error ? error.message : "Could not load lead history."); });
    return () => { disposed = true; };
  }, [leadModalOpen, editingLead?.id]);
  const addressDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addressInputRef = useRef<HTMLInputElement | null>(null);
  const [addressDropdownStyle, setAddressDropdownStyle] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 0 });

  async function fetchAddressSuggestions(input: string) {
    if (input.length < 3) { setAddressSuggestions([]); setAddressSuggestionsOpen(false); return; }
    if (addressInputRef.current) {
      const rect = addressInputRef.current.getBoundingClientRect();
      setAddressDropdownStyle({ top: rect.bottom + window.scrollY, left: rect.left + window.scrollX, width: rect.width });
    }
    try {
      const res = await fetch(`/api/admin/address-autocomplete?input=${encodeURIComponent(input)}`);
      const data = await res.json();
      const preds = data.predictions || [];
      setAddressSuggestions(preds);
      setAddressSuggestionsOpen(preds.length > 0);
    } catch { setAddressSuggestions([]); setAddressSuggestionsOpen(false); }
  }

  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const quoteSaveSession = useRef(0);
  const quoteSaveInFlight = useRef<number | null>(null);
  const [quoteSaveError, setQuoteSaveError] = useState("");
  const [quoteFullscreen, setQuoteFullscreen] = useState(true);
  const [quoteViewTab, setQuoteViewTab] = useState<"split" | "form" | "preview">("form");
  const [activeQuoteLead, setActiveQuoteLead] = useState<Lead | null>(null);
  const quoteBrand = getLeadBrand(activeQuoteLead?.leadBrand);
  const [quoteMatchTemplates, setQuoteMatchTemplates] = useState(SERVICE_TEMPLATES);
  const [quoteMatchLibraryUnavailable, setQuoteMatchLibraryUnavailable] = useState(false);
  const quoteMatches = useMemo(
    () => activeQuoteLead ? getQuoteMatchesForLead(activeQuoteLead, quoteMatchTemplates) : { items: [], unmatched: [] },
    [activeQuoteLead, quoteMatchTemplates],
  );
  const writtenQuoteChecklist = !isTechnician && activeQuoteLead && jobChecklistText(
    activeQuoteLead.quoteChecklist, activeQuoteLead.leaking, activeQuoteLead.additionalBalconies, activeQuoteLead.additionalShowers, activeQuoteLead.jobChecklistCustomAnswers,
  );
  const detailedQuoteChecklist = !isTechnician && activeQuoteLead?.checklist?.answers?.pages?.length
    ? checklistRequestText(activeQuoteLead.checklist.answers)
    : "";
  const customerMessage = activeQuoteLead ? quoteCustomerMessage(activeQuoteLead, writtenQuoteChecklist || "") : "";
  const [customerQuotes, setCustomerQuotes] = useState<CustomerQuote[]>([]);
  const [activeCustomerQuote, setActiveCustomerQuote] = useState<CustomerQuote | null>(null);
  const [customerQuoteTitle, setCustomerQuoteTitle] = useState("");
  const [customerQuotesLoading, setCustomerQuotesLoading] = useState(false);
  const [customerQuoteBusy, setCustomerQuoteBusy] = useState(false);
  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>([]);
  const quoteDragFrom = useRef<number | null>(null);
  const [quoteDropIndex, setQuoteDropIndex] = useState<number | null>(null);
  const [quoteOrderNotice, setQuoteOrderNotice] = useState("");
  function moveQuoteItem(from: number, to: number) {
    if (savingTemplateIndex !== null || from === to) return;
    setQuoteItems(items => reorderItems(items, from, to));
    setTemplateSaveFeedback(null);
    setQuoteOrderNotice(`Item ${from + 1} moved to position ${to + 1}.`);
  }
  function clearQuoteDrag() {
    quoteDragFrom.current = null;
    setQuoteDropIndex(null);
  }
  const [quoteTaxMode, setQuoteTaxMode] = useState<"inclusive" | "exclusive" | "none">("inclusive");
  const [quoteTaxRate, setQuoteTaxRate] = useState<number>(10);
  const [quoteTerms, setQuoteTerms] = useState<string>(
    "Final scope is subject to the details stated in this quotation. Any additional work not listed will require approval before proceeding."
  );
  const [quoteScope, setQuoteScope] = useState<string>("");
  const templateSaveInFlight = useRef(false);
  const [savingTemplateIndex, setSavingTemplateIndex] = useState<number | null>(null);
  const [templateSaveFeedback, setTemplateSaveFeedback] = useState<{ idx: number; message: string; ok: boolean } | null>(null);

  const [photosModalOpen, setPhotosModalOpen] = useState(false);
  const [activePhotoLead, setActivePhotoLead] = useState<Pick<Lead, "id" | "name" | "photos" | "photosCount"> | null>(null);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const photoReadVersion = useRef(0);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [deletingPhotoIndex, setDeletingPhotoIndex] = useState<number | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ photos: PreviewPhoto[]; index: number } | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [messagesModalOpen, setMessagesModalOpen] = useState(false);
  const [activeMessageLead, setActiveMessageLead] = useState<Lead | null>(null);
  const messageBrand = getLeadBrand(activeMessageLead?.leadBrand);
  const [convFullscreen, setConvFullscreen] = useState(false);
  const [convSize, setConvSize] = useState<"small" | "large">("large");
  const [convPos, setConvPos] = useState<{ x: number; y: number } | null>(null);
  const convModalRef = useRef<HTMLDivElement>(null);
  const convScrollRef = useRef<HTMLDivElement>(null);
  const convDraggingRef = useRef<{ startX: number; startY: number; modalLeft: number; modalTop: number } | null>(null);
  const [isConvScrolledUp, setIsConvScrolledUp] = useState(false);
  const [emailTemplates, setEmailTemplates] = useState<EmailTemplate[]>(EMAIL_TEMPLATES);
  const availableEmailTemplates = activeMessageLead?.leadBrand === "groutncaulk"
    ? emailTemplates.filter(template => !isPolymerGrout({ service: template.name, description: template.subject }))
    : emailTemplates;
  const [manageTemplatesModalOpen, setManageTemplatesModalOpen] = useState(false);
  const [templateFormOpen, setTemplateFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [formCategory, setFormCategory] = useState("General");
  const [formName, setFormName] = useState("");
  const [formSubject, setFormSubject] = useState("");
  const [formBody, setFormBody] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [templateInsertTarget, setTemplateInsertTarget] = useState<"subject" | "body">("body");
  const [templatePreviewMode, setTemplatePreviewMode] = useState(false);
  const [selectedTagCategory, setSelectedTagCategory] = useState<string>("All");
  const templateSubjectRef = useRef<HTMLInputElement | null>(null);
  const templateBodyRef = useRef<HTMLTextAreaElement | null>(null);
  const [savingTemplate, setSavingTemplate] = useState(false);

  const detectedTemplateTags = useMemo(() => {
    return extractTemplateTags(`${formSubject} ${formBody}`);
  }, [formSubject, formBody]);

  const previewTemplateRendered = useMemo(() => {
    if (!templatePreviewMode) return { subject: "", body: "" };
    return renderEmailTemplate(
      { subject: formSubject || `Re: ${messageBrand.name} Enquiry`, body: formBody || "" },
      activeMessageLead ?? SAMPLE_TEMPLATE_CONTEXT
    );
  }, [templatePreviewMode, formSubject, formBody, activeMessageLead, messageBrand.name]);
  const [replyToEmail, setReplyToEmail] = useState("");
  const [replySubject, setReplySubject] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [replyText, setReplyText] = useState("");
  const replyBodyRef = useRef<EmailBodyEditorHandle | null>(null);
  const [replyPreviewMode, setReplyPreviewMode] = useState(false);
  // Files staged to email along with the next reply. `content` is base64 for the
  // API; the rest is metadata used for the chip UI and the logged message.
  const [replyAttachments, setReplyAttachments] = useState<
    { name: string; content: string; contentType?: string; size?: number }[]
  >([]);
  const [sendingReply, setSendingReply] = useState(false);
  const replyFileRef = useRef<HTMLInputElement | null>(null);

  // SMS messaging states (Texto integration)
  const [messageChannel, setMessageChannel] = useState<"email" | "sms">("email");
  const [convFilter, setConvFilter] = useState<"all" | "email" | "sms">("all");
  const [smsText, setSmsText] = useState("");
  const [sendingSms, setSendingSms] = useState(false);

  // Auto-scroll customer conversation to bottom (WhatsApp style)
  const scrollToLatestMessage = useCallback((smooth = true) => {
    if (convScrollRef.current) {
      convScrollRef.current.scrollTo({
        top: convScrollRef.current.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      });
    }
  }, []);

  const handleConvScroll = () => {
    if (!convScrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = convScrollRef.current;
    const isUp = scrollHeight - scrollTop - clientHeight > 80;
    setIsConvScrolledUp(isUp);
  };

  const handleConvPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || convFullscreen) return;
    const target = e.target as HTMLElement;
    if (target.closest("button, a, input, textarea, select")) return;

    const modalEl = convModalRef.current;
    if (!modalEl) return;

    const rect = modalEl.getBoundingClientRect();
    convDraggingRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      modalLeft: rect.left,
      modalTop: rect.top,
    };

    if (!convPos) {
      setConvPos({ x: rect.left, y: rect.top });
    }

    const handlePointerMove = (moveEv: PointerEvent) => {
      if (!convDraggingRef.current || !convModalRef.current) return;
      const dx = moveEv.clientX - convDraggingRef.current.startX;
      const dy = moveEv.clientY - convDraggingRef.current.startY;

      const modalRect = convModalRef.current.getBoundingClientRect();
      const rawX = convDraggingRef.current.modalLeft + dx;
      const rawY = convDraggingRef.current.modalTop + dy;

      const maxX = Math.max(10, window.innerWidth - modalRect.width - 10);
      const maxY = Math.max(10, window.innerHeight - 80);
      const clampedX = Math.min(Math.max(10, rawX), maxX);
      const clampedY = Math.min(Math.max(10, rawY), maxY);

      setConvPos({ x: clampedX, y: clampedY });
    };

    const handlePointerUp = () => {
      convDraggingRef.current = null;
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
  };

  useEffect(() => {
    if (!messagesModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMessagesModalOpen(false);
        setConvFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [messagesModalOpen]);

  useEffect(() => {
    if (messagesModalOpen) {
      const t = setTimeout(() => {
        scrollToLatestMessage(false);
      }, 50);
      return () => clearTimeout(t);
    }
  }, [messagesModalOpen, messageChannel, convFilter, activeMessageLead?.id, scrollToLatestMessage]);

  const [gpsModalOpen, setGpsModalOpen] = useState(false);
  const [activeGpsLead, setActiveGpsLead] = useState<Lead | null>(null);
  const [gpsStatusMessage, setGpsStatusMessage] = useState("");

  const [warrantyModalOpen, setWarrantyModalOpen] = useState(false);
  const [activeWarrantyLead, setActiveWarrantyLead] = useState<Lead | null>(null);
  const [warrantyTab, setWarrantyTab] = useState<"page1" | "page2">("page1");
  const [warrantyJobNo, setWarrantyJobNo] = useState("");
  const [warrantyCompletion, setWarrantyCompletion] = useState("");
  const [warrantyExpiry, setWarrantyExpiry] = useState("");
  const [warrantyCustomer, setWarrantyCustomer] = useState("");
  const [warrantyAddress, setWarrantyAddress] = useState("");
  const [warrantyAuthorised, setWarrantyAuthorised] = useState("GROUTIX PTY LTD");
  const [warrantyIssued, setWarrantyIssued] = useState("");
  const [warrantyProvided, setWarrantyProvided] = useState(true);
  const [warrantyLogo, setWarrantyLogo] = useState<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [warrantyTemplate, setWarrantyTemplate] = useState<HTMLImageElement | null>(null);
  const [warrantyTemplateError, setWarrantyTemplateError] = useState(false);

  useEffect(() => {
    if (!warrantyModalOpen || warrantyTemplate) return;
    let cancelled = false;
    const image = new Image();
    setWarrantyTemplateError(false);
    image.onload = () => { if (!cancelled) setWarrantyTemplate(image); };
    image.onerror = () => { if (!cancelled) setWarrantyTemplateError(true); };
    image.src = WARRANTY_CERTIFICATE_TEMPLATE;
    return () => { cancelled = true; };
  }, [warrantyModalOpen, warrantyTemplate]);
  const [siteLogoUrl, setSiteLogoUrl] = useState("/new_logo.jpeg");
  const [logoUploading, setLogoUploading] = useState(false);
  const [qboStatus, setQboStatus] = useState<QboStatus | null>(null);
  const [qboStatusError, setQboStatusError] = useState("");
  const [qboDisconnecting, setQboDisconnecting] = useState(false);
  const [recycleBinCount, setRecycleBinCount] = useState(0);
  const [deletedUnreadReplyCount, setDeletedUnreadReplyCount] = useState(0);
  const includeDeletedMail = role === "manager" || role === "super_admin";

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => { if (d.logoUrl) setSiteLogoUrl(d.logoUrl); })
      .catch(() => { });
  }, []);

  const loadQboStatus = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/qbo/status", { cache: "no-store" });
      if (!response.ok) throw new Error("QuickBooks status could not be loaded.");
      setQboStatus(await response.json());
      setQboStatusError("");
    } catch {
      setQboStatus(null);
      setQboStatusError("QuickBooks status could not be loaded. Please try again.");
    }
  }, []);

  useEffect(() => {
    if (currentView !== "settings" || settingsTab !== "quickbooks") return;
    void loadQboStatus();
    const timer = window.setInterval(() => { void loadQboStatus(); }, 60_000);
    return () => window.clearInterval(timer);
  }, [currentView, settingsTab, loadQboStatus]);

  const refreshDeletedReplySummary = useCallback((signal?: AbortSignal) => {
    if (!includeDeletedMail) return;
    void fetch("/api/admin/recycle-bin?view=summary", { cache: "no-store", signal })
      .then((r) => r.json())
      .then((d) => {
        if (signal?.aborted) return;
        if (typeof d.total === "number") setRecycleBinCount(d.total);
        if (typeof d.unread === "number") setDeletedUnreadReplyCount(d.unread);
      })
      .catch(() => { });
  }, [includeDeletedMail]);

  useEffect(() => {
    const controller = new AbortController();
    refreshDeletedReplySummary(controller.signal);
    return () => controller.abort();
  }, [refreshDeletedReplySummary, leads]);

  // Return OAuth results to QuickBooks inside the consolidated Settings view.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qbo = params.get("qbo");
    if (!qbo) return;
    if (qbo === "connected") {
      void loadQboStatus();
    } else {
      setQboStatusError("QuickBooks connection was not completed. Please try connecting again.");
    }
    // Strip the param from the URL without a reload.
    const url = new URL(window.location.href);
    url.searchParams.set("view", "settings");
    url.searchParams.set("section", "quickbooks");
    setSettingsTab("quickbooks");
    setCurrentView("settings");
    url.searchParams.delete("qbo");
    url.searchParams.delete("msg");
    window.history.replaceState({}, "", url.toString());
  }, [loadQboStatus]);

  // Preload the Groutix logo image so the warranty card renders the brand mark.
  useEffect(() => {
    const img = new Image();
    img.onload = () => setWarrantyLogo(img);
    img.src = siteLogoUrl;
  }, [siteLogoUrl]);

  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [activeInvoiceLead, setActiveInvoiceLead] = useState<Lead | null>(null);
  const invoiceBrand = getLeadBrand(activeInvoiceLead?.leadBrand);
  const groutCaulkInvoice = activeInvoiceLead?.leadBrand === "groutncaulk";
  const [invoiceCustomer, setInvoiceCustomer] = useState<Lead | null>(null);
  const [customerInvoices, setCustomerInvoices] = useState<Lead[]>([]);
  const [invoiceQuotes, setInvoiceQuotes] = useState<{ id: string; number?: string; title: string }[]>([]);
  const [invoiceListBusy, setInvoiceListBusy] = useState(false);
  const invoiceLoadVersion = useRef(0);
  const invoiceDelivery = useInvoiceDeliveries(invoiceModalOpen ? invoiceCustomer?.id : undefined);
  // Manager "Client Job Card" workflow modal (full pipeline timeline + advance).
  const [jobCardLead, setJobCardLead] = useState<Lead | null>(null);
  const [invoiceService, setInvoiceService] = useState("");
  const [invoiceDescription, setInvoiceDescription] = useState("");
  const [invoiceExtraWorkTitle, setInvoiceExtraWorkTitle] = useState("Additional Work");
  const [invoiceExtraWork, setInvoiceExtraWork] = useState("");
  const [invoiceExtraCharge, setInvoiceExtraCharge] = useState<number | string>(0);
  const [invoicePrice, setInvoicePrice] = useState<number>(0);
  const [invoiceGst, setInvoiceGst] = useState<number>(10);
  const [invoiceStatus, setInvoiceStatus] = useState("Unpaid");
  const [sendingInvoice, setSendingInvoice] = useState(false);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [invoiceSaveError, setInvoiceSaveError] = useState("");
  const invoiceSaveInFlight = useRef(false);
  const [invoiceBankName, setInvoiceBankName] = useState("ANZ");
  const [invoiceAccountName, setInvoiceAccountName] = useState("Groutix Pty Ltd");
  const [invoiceAccountNumber, setInvoiceAccountNumber] = useState(DEFAULT_INVOICE_ACCOUNT_NUMBER);
  const [invoiceBsb, setInvoiceBsb] = useState("013442");
  const [invoiceDueDate, setInvoiceDueDate] = useState("Within 7 days of invoice date");

  const [inspectionModalOpen, setInspectionModalOpen] = useState(false);
  const [activeInspectionLead, setActiveInspectionLead] = useState<Lead | null>(null);

  async function openInspectionModal(lead: Lead) {
    try { lead = await loadLeadDetails(lead); }
    catch (error) { setError(error instanceof Error ? error.message : "Could not load inspection details."); return; }
    setActiveInspectionLead(lead);
    setInspectionModalOpen(true);
  }

  const handleSyncEmails = async () => {
    setSyncingEmails(true);
    try {
      const res = await fetch("/api/cron/sync-emails", { cache: "no-store" });
      const result = await res.json();
      await loadData({ silent: true });
      if (res.ok && result.ok) {
        alert(result.hasMore ? "Emails synced. Remaining messages will continue syncing automatically." : "Emails synced successfully!");
      } else {
        alert(result.error === "not_configured" ? "Email sync is not configured. Check the mailbox credentials." : "Email sync could not finish. Please retry; saved replies are shown in the dashboard.");
      }
    } catch (err) {
      console.error(err);
      alert("Error syncing emails.");
    } finally {
      setSyncingEmails(false);
    }
  };

  // Load leads and tasks from database. Pass { silent: true } for background
  // polling so the refresh spinner doesn't flicker on every auto-refresh.
  const leadReadVersion = useRef(0);
  const leadLoadInFlight = useRef<Promise<void> | null>(null);
  const activeLeadReadVersion = useRef(0);
  const leadReloadQueued = useRef(false);
  const loadData = useCallback((opts?: { silent?: boolean; refresh?: boolean }): Promise<void> => {
    if (opts?.refresh) financeRefreshHolds.current = financeCompletionHoldsRef.current;
    if (leadLoadInFlight.current) {
      // A save invalidated this read: run one fresh snapshot when it finishes.
      if (activeLeadReadVersion.current !== leadReadVersion.current) leadReloadQueued.current = true;
      return leadLoadInFlight.current;
    }
    const readVersion = ++leadReadVersion.current;
    activeLeadReadVersion.current = readVersion;
    const showLoading = !opts?.silent || !hasFullLeadSnapshot.current;
    if (showLoading) setLoading(true);
    setError("");
    const cutoffMs = getNewLeadsCutoffMs();
    setNewLeadsCutoffMs(cutoffMs);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    // Tasks cannot hold the lead list or its loading spinner hostage.
    void fetch("/api/admin/tasks", { cache: "no-store", signal: AbortSignal.timeout(20_000) })
      .then(async response => {
        if (!response.ok) return;
        const data = await response.json();
        if (readVersion === leadReadVersion.current) setTasks(data.items || []);
      }).catch(() => {});
    const run = async () => {
      try {
        const rawItems = await loadCrmLeads(controller.signal, "dashboard", preview => {
          if (hasFullLeadSnapshot.current || readVersion !== leadReadVersion.current) return;
          setLeads(preview.map(lead => ({
            ...lead, status: normalizeStatus(lead.status),
            service: lead.service || lead.enquiry || lead.message || "General Quote Request",
            address: lead.address || [lead.city, lead.state].filter(Boolean).join(", ") || "",
          })));
        });
        if (readVersion !== leadReadVersion.current) return;
        const normalized = rawItems.map(l => ({
          ...l,
          status: normalizeStatus(l.status),
          service: l.service || l.enquiry || l.message || "General Quote Request",
          address: l.address || [l.city, l.state].filter(Boolean).join(", ") || "",
        }));
        const withJobNos = generateJobNos(normalized, cutoffMs);
        const changes = jobNumberChanges(rawItems, withJobNos);
        if (changes.length > 0) {
          Promise.all(changes.map(change => fetch(`/api/admin/submissions/${change.id}`, {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ jobNo: change.jobNo ?? null }),
            signal: AbortSignal.timeout(20_000),
          }).catch(() => {}))).catch(() => {});
        }
        if (financeRefreshHolds.current) {
          const next = releaseFinanceCompletions(financeCompletionHoldsRef.current, financeRefreshHolds.current);
          financeCompletionHoldsRef.current = next;
          setFinanceCompletionHolds(next);
          financeRefreshHolds.current = null;
        }
        hasFullLeadSnapshot.current = true;
        setInitialLoading(false);
        setLeads(withJobNos);
      } catch (error) {
        controller.abort(); // Cancel sibling page requests on any failure.
        if (readVersion === leadReadVersion.current) setError(
          error instanceof Error && error.name !== "AbortError"
            ? error.message : "Loading leads took too long. Your existing data is preserved. Please retry."
        );
      } finally {
        clearTimeout(timeout);
        if (showLoading) setLoading(false);
      }
    };
    const pending = run().finally(() => {
      leadLoadInFlight.current = null;
      if (leadReloadQueued.current) {
        leadReloadQueued.current = false;
        void loadData({ silent: true });
      }
    });
    leadLoadInFlight.current = pending;
    return pending;
  }, []);

  const loadAnalytics = useCallback(async (days: number) => {
    setLoadingStats(true);
    try {
      const res = await fetch(`/api/admin/stats?days=${days}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats || null);
      }
    } catch {
      /* ignore */
    } finally {
      setLoadingStats(false);
    }
  }, []);

  // Team-chat data loaders (declared before the polling effects that use them).
  const loadUnread = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/team-messages", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUnread(data.unread || {});
      }
    } catch {
      /* ignore */
    }
  }, []);

  const loadConversation = useCallback(async (withUsername: string) => {
    try {
      const res = await fetch(
        `/api/admin/team-messages?with=${encodeURIComponent(withUsername)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setChatMessages(data.messages || []);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Import incoming email as well as refreshing saved CRM data. A running
  // request is never overlapped within this tab, and hidden tabs stop polling.
  useEffect(() => {
    if (loading) return; // Finish the initial lead read before mailbox writes compete for the database.
    let running = false;
    let disposed = false;
    const controller = new AbortController();
    const sync = async () => {
      if (running || disposed || document.visibilityState === "hidden") return;
      running = true;
      try {
        const response = await fetch("/api/cron/sync-emails", { cache: "no-store", signal: controller.signal });
        const result = await response.json();
        if (!disposed && result.syncedCount > 0) await loadData({ silent: true });
        if (!response.ok && !disposed) console.error("Email sync failed:", result.error);
      } catch (error) {
        if (!disposed) console.error("Email sync failed:", error);
      } finally { running = false; }
    };
    void sync();
    const interval = setInterval(() => { void sync(); }, 60000);
    const onVisible = () => { if (document.visibilityState === "visible") void sync(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      disposed = true;
      controller.abort();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loadData, loading]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const unsubscribe = subscribeCrmChanges(item => {
      ++leadReadVersion.current;
      if (item && !item.activeBooking && !item.invoiceParentId) setLeads(current => [item, ...current.filter(lead => lead.id !== item.id)]);
      clearTimeout(timer);
      timer = setTimeout(() => { void loadData({ silent: true }); }, 150);
    });
    return () => { unsubscribe(); clearTimeout(timer); };
  }, [loadData]);

  // Auto-refresh leads/tasks in the background so customer replies synced by the
  // email cron appear without a manual page refresh. Silent so it doesn't spin
  // the refresh icon. Pauses while the tab is hidden to save the free-plan quota,
  // and refreshes immediately when the tab regains focus.
  useEffect(() => {
    const REFRESH_MS = 30000;
    const tick = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      loadData({ silent: true });
    };
    const id = setInterval(tick, REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") loadData({ silent: true });
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", tick);
    };
  }, [loadData]);

  useEffect(() => {
    if (currentView === "analytics") {
      loadAnalytics(analyticsDays);
    }
  }, [currentView, analyticsDays, loadAnalytics]);

  // Ask once for permission to show desktop notifications for new replies.
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "default"
    ) {
      Notification.requestPermission().catch(() => { });
    }
  }, []);

  // Reset to the first page whenever the view or any filter changes, so we never
  // show a stale/out-of-range page for the new (shorter) list.
  useEffect(() => {
    setPage(1);
  }, [currentView, statusFilter, priorityFilter, globalSearch, onlyUnread, showLegacyLeads, leadBrandFilter]);

  // Load the staff directory for every role (drives the Team view and all
  // assignee pickers) so nothing is hardcoded. Read-only names/roles only.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/staff", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setStaff(data.staff || []);
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, []);

  // Poll unread team-chat counts so the Team cards badge new messages, and keep
  // an open conversation live-updating while the chat panel is on screen.
  useEffect(() => {
    loadUnread();
    const id = setInterval(loadUnread, 20000);
    return () => clearInterval(id);
  }, [loadUnread]);

  useEffect(() => {
    if (!chatWith) return;
    const id = setInterval(() => loadConversation(chatWith.username), 6000);
    return () => clearInterval(id);
  }, [chatWith, loadConversation]);

  // Fetch dynamic email templates (persisted in DB or localStorage)
  const fetchTemplates = useCallback(async () => {
    const sanitizeTpls = (list: any[]) =>
      list.map((t) => ({
        ...t,
        subject: normalizeBusinessPhoneText(t.subject || "")
          .replace(/1300\s*476\s*884/gi, "(03) 7023 8094")
          .replace(/\(03\)\s*7023\s*8094/gi, "(03) 7023 8094")
          .replace(/groutix\.com\.au/gi, "groutix.com"),
        body: normalizeBusinessPhoneText(t.body || "")
          .replace(
            /📞\s*(?:1300\s*476\s*884|\(03\)\s*7023\s*8094|7023\s*8094)\s*\|\s*✉️\s*info@groutix\.com(?:\.au)?/gi,
            "📞 (03) 7023 8094\n✉️ info@groutix.com"
          )
          .replace(/1300\s*476\s*884/gi, "(03) 7023 8094")
          .replace(/\(03\)\s*7023\s*8094/gi, "(03) 7023 8094")
          .replace(/groutix\.com\.au/gi, "groutix.com"),
      }));

    try {
      if (typeof window !== "undefined") {
        const cached = localStorage.getItem("gx_email_templates");
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) {
              const cleaned = sanitizeTpls(parsed);
              setEmailTemplates(cleaned);
              localStorage.setItem("gx_email_templates", JSON.stringify(cleaned));
            }
          } catch { }
        }
      }
      const res = await fetch("/api/admin/email-templates");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.templates) && data.templates.length > 0) {
          const cleaned = sanitizeTpls(data.templates);
          setEmailTemplates(cleaned);
          if (typeof window !== "undefined") {
            localStorage.setItem("gx_email_templates", JSON.stringify(cleaned));
          }
        }
      }
    } catch (err) {
      console.error("Failed to load email templates:", err);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  // ── On-The-Way / GPS handlers ─────────────────────────────────────────────

  const jobUpdatesInFlight = useRef(new Set<string>());
  const [jobBookingsSaving, setJobBookingsSaving] = useState<Record<string, boolean>>({});

  async function updateJobBooking(lead: Lead, updates: Pick<Partial<Lead>, "status" | "jobTotalDays" | "jobDaysDone">) {
    const booking = selectedJobBooking(lead);
    if (!booking) return updateLeadField(lead.id, updates, message => alert(message));
    const key = `${lead.id}:job:${booking.bookingId || `${booking.date}T${booking.time}`}`;
    if (jobUpdatesInFlight.current.has(key)) return false;
    jobUpdatesInFlight.current.add(key);
    setJobBookingsSaving(current => ({ ...current, [key]: true }));
    try {
      const response = await fetch(`/api/admin/submissions/${lead.id}/bookings`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: booking.bookingId, type: "job", syncWorkflow: true, start: `${booking.date}T${booking.time}`, ...updates, status: updates.status || booking.status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update this booking.");
      ++leadReadVersion.current;
      setLeads(current => current.map(item => item.id === lead.id ? data.item : item));
      publishCrmChange(data.item);
      const savedBooking = selectedJobBooking({ ...data.item, activeBooking: { type: "job", bookingId: booking.bookingId, start: `${booking.date}T${booking.time}` } });
      setStatusFilter(filter => statusFilterAfterChange(filter,
        role === "technician" ? booking.status : leads.find(item => item.id === lead.id)?.status,
        role === "technician" ? savedBooking?.status : data.item.status));
      return true;
    } catch (error) {
      alert(error instanceof Error ? error.message : "Could not update this booking. Please try again.");
      return false;
    } finally {
      jobUpdatesInFlight.current.delete(key);
      setJobBookingsSaving(current => ({ ...current, [key]: false }));
    }
  }

  async function handleOnTheWay(
    lead: Lead,
    eventType: "en_route" | "arrived",
    phase?: "inspection" | "job"
  ) {
    // The caller tells us which live-visit row was clicked. Only fall back to
    // guessing from the status when it doesn't (e.g. legacy callers), because a
    // lead sitting on a non-"Inspection *" status (New, Contacted, Quote Sent…)
    // would otherwise get pushed into the Job pipeline from the inspection row.
    const isInspection = phase ? phase === "inspection" : Boolean(lead.status?.startsWith("Inspection"));
    if (isInspection) {
      const order: Record<string, number> = {
        "Inspection Booked": 0,
        "Inspection En Route": 1,
        "Inspection Arrived": 2,
        "Inspection In Progress": 3,
        "Inspection Completed": 4,
      };
      const cur = order[lead.status] ?? 0;
      const target = eventType === "en_route" ? 1 : 2;
      if (cur >= target) {
        if (eventType === "en_route" && cur === target) setNotifyPrompt({ lead, eventType });
        return;
      }
    } else {
      const order: Record<string, number> = {
        "Job Booked": 0,
        "Scheduled": 0,
        "Job Confirmed": 0,
        "Job En Route": 1,
        "Job Arrived": 2,
        "Job Started": 3,
        "Job In Progress": 3,
        "Job Done": 4,
        "Completed": 4,
      };
      const cur = order[selectedJobBooking(lead)?.status || lead.status] ?? 0;
      const target = eventType === "en_route" ? 1 : 2;
      if (cur >= target) {
        if (eventType === "en_route" && cur === target) {
          const booking = selectedJobBooking(lead);
          setNotifyPrompt({ lead: booking ? { ...lead, activeBooking: { type: "job", start: `${booking.date}T${booking.time}`, bookingId: booking.bookingId } } : lead, eventType });
        }
        return;
      }
    }

    // Save the selected visit before offering a customer notification.
    const newStatus =
      eventType === "en_route"
        ? isInspection
          ? "Inspection En Route"
          : "Job En Route"
        : isInspection
          ? "Inspection Arrived"
          : "Job Arrived";
    const saved = isInspection
      ? await updateLeadField(lead.id, { status: newStatus })
      : await updateJobBooking(lead, { status: newStatus });
    if (!saved) return;

    // 2. Ask staff whether to notify the customer
    const booking = !isInspection ? selectedJobBooking(lead) : undefined;
    setNotifyPrompt({ lead: booking ? { ...lead, activeBooking: { type: "job", start: `${booking.date}T${booking.time}`, bookingId: booking.bookingId } } : lead, eventType });
  }

  function executeOnTheWayNotification(lead: Lead, eventType: "en_route" | "arrived") {
    setNotifyPrompt(null);
    const key = `gx-visit-notification:${lead.id}:${eventType}:${lead.activeBooking?.bookingId || lead.activeBooking?.start || `${lead.inspectionAt || ""}|${lead.jobAt || ""}`}`;
    let requestId: string = crypto.randomUUID();
    try { requestId = sessionStorage.getItem(key) || requestId; sessionStorage.setItem(key, requestId); } catch { /* The server still guards retries within the open dialog. */ }
    setNotificationAttempt({ lead, eventType, requestId });
  }

  const applyVisitNotificationResult = useCallback((report: VisitNotificationReport) => {
    if (notificationAttempt?.eventType === "arrived") setCustomerTrackingActive(false);
    else if (report.trackingUrl) setCustomerTrackingActive(true);
    const messages = report.messages;
    if (!messages.length) return;
    setLeads(previous => previous.map(lead => lead.id === notificationAttempt?.lead.id
      ? { ...lead, messages: [...(lead.messages || []), ...messages.filter(message => !lead.messages?.some(existing => existing.id === message.id))] } : lead));
    setActiveMessageLead(previous => previous && previous.id === notificationAttempt?.lead.id
      ? { ...previous, messages: [...(previous.messages || []), ...messages.filter(message => !previous.messages?.some(existing => existing.id === message.id))] } : previous);
  }, [notificationAttempt]);
  const visitNotificationBusy = useCallback((busy: boolean) => {
    setOnTheWayLoading(busy && notificationAttempt ? leadRowKey(notificationAttempt.lead) : null);
  }, [notificationAttempt]);

  // Auto-share location in real-time for inspector / field / technician roles while dashboard is open
  useEffect(() => {
    if (role !== "inspection" && role !== "field" && role !== "technician" && !customerTrackingActive) {
      setLocationTrackingActive(false);
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) return;

    let lastSent = 0;
    const sendLocationUpdate = (lat: number, lng: number, accuracy?: number) => {
      const now = Date.now();
      if (now - lastSent >= 15000) {
        lastSent = now;
        fetch("/api/admin/staff/location", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lat, lng, accuracy }),
        }).catch(() => { });
      }
    };

    const receivePosition = (pos: GeolocationPosition) => {
      const coords = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        time: new Date().toISOString(),
      };
      setLiveGpsCoords(coords);
      setLocationTrackingActive(true);
      sendLocationUpdate(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
    };
    const watchId = navigator.geolocation.watchPosition(
      receivePosition,
      (err) => {
        console.warn("Continuous GPS watch warning:", err.message);
        // Fallback snapshot
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const coords = {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
              time: new Date().toISOString(),
            };
            setLiveGpsCoords(coords);
            setLocationTrackingActive(true);
            sendLocationUpdate(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
          },
          () => setLocationTrackingActive(false),
          { timeout: 10000, maximumAge: 30000 }
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );

    locationWatchRef.current = watchId;
    // Refresh GPS while stationary too, so a parked specialist remains live.
    const heartbeat = setInterval(() => {
      navigator.geolocation.getCurrentPosition(receivePosition, () => {}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 });
    }, 30000);

    return () => {
      clearInterval(heartbeat);
      if (locationWatchRef.current !== null) {
        navigator.geolocation.clearWatch(locationWatchRef.current);
        locationWatchRef.current = null;
      }
    };
  }, [role, customerTrackingActive]);

  // Load staff locations every 30s (managers/super_admin only)
  const loadStaffLocations = useCallback(async () => {
    if (role !== "manager" && role !== "super_admin") return;
    try {
      const res = await fetch("/api/admin/staff/location", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStaffLocations(data.locations || []);
      }
    } catch {
      // non-fatal
    }
  }, [role]);

  useEffect(() => {
    loadStaffLocations();
    const id = setInterval(loadStaffLocations, 30000);
    return () => clearInterval(id);
  }, [loadStaffLocations]);

  // Total unread team-chat messages across all senders — badges the Team nav.
  const totalUnread = useMemo(
    () => Object.values(unread).reduce((sum, n) => sum + (n || 0), 0),
    [unread]
  );

  // The customer-conversation modal reads a snapshot taken when it opened; re-derive
  // it from the latest `leads` so background refreshes surface new replies live.
  const activeMessageLeadLive = useMemo(
    () =>
      activeMessageLead
        ? mergeConversationLead(activeMessageLead, leads.find((l) => l.id === activeMessageLead.id))
        : null,
    [activeMessageLead, leads]
  );

  const activeMessageSummary = activeMessageLead ? leads.find(lead => lead.id === activeMessageLead.id) : undefined;
  useEffect(() => {
    if (!messagesModalOpen || !activeMessageSummary?.dashboardSummary) return;
    let disposed = false;
    void loadLeadDetails(activeMessageSummary).then(detail => {
      if (!disposed) setActiveMessageLead(current => current?.id === detail.id ? detail : current);
    }).catch(error => { if (!disposed) setError(error instanceof Error ? error.message : "Could not refresh this conversation."); });
    return () => { disposed = true; };
  }, [messagesModalOpen, activeMessageSummary]);

  const activeConversationVersion = activeMessageLeadLive
    ? getConversation(activeMessageLeadLive).map((message) => `${message.id}:${message.time}`).join("|")
    : "";

  useEffect(() => {
    if (!messagesModalOpen || isConvScrolledUp) return;
    const timer = setTimeout(() => scrollToLatestMessage(true), 50);
    return () => clearTimeout(timer);
  }, [activeConversationVersion, messagesModalOpen, isConvScrolledUp, scrollToLatestMessage]);

  // The server merges roster entries and portal accounts with stable IDs/aliases.
  const assignableTechnicians = technicians;

  // Staff accounts with the inspection feature/role
  const inspectionStaff = useMemo(
    () =>
      staff.filter(
        (s) => s.active !== false && (s.role === "inspection" || s.role === "field")
      ),
    [staff]
  );

  // Check if a given name or account corresponds to a field technician
  const isTechnicianName = useCallback(
    (name?: string) => {
      if (!name) return false;
      const lower = name.trim().toLowerCase();
      return (
        assignableTechnicians.some((t) => t.name.trim().toLowerCase() === lower || (t.username && t.username.toLowerCase() === lower)) ||
        staff.some((s) => s.role === "technician" && (s.name.trim().toLowerCase() === lower || s.username.trim().toLowerCase() === lower))
      );
    },
    [assignableTechnicians, staff]
  );

  // Build assignee options scoped to the role that owns a lead's current stage,
  // so e.g. an inspection-stage lead only offers Field staff, a quoting-stage
  // lead only offers Intake staff, etc. Falls back to all active staff when no
  // one holds that role (so the picker is never empty), and always keeps the
  // lead's current value visible. Technicians are excluded as they are dispatched
  // separately via the dedicated technician dropdown.
  const assigneeOptionsFor = useCallback(
    (status?: string, current?: string) => {
      const active = staff.filter(
        (s) => s.active && s.role !== "technician" && !isTechnicianName(s.name)
      );
      const owner = status ? stageOwner(status) : null;
      const pool = owner
        ? active.filter(
          (s) => s.role === owner || (owner === "inspection" && s.role === "field")
        )
        : active;
      const names = new Set<string>(pool.map((s) => s.name));
      if (current && current !== "Unassigned" && !isTechnicianName(current)) {
        names.add(current);
      }
      const list = Array.from(names).filter((n) => n && n !== "Unassigned");
      return ["Unassigned", ...list];
    },
    [staff, isTechnicianName]
  );

  // Options for the "Assigned To" picker in the lead modal (scoped to the
  // editing lead's stage owner), plus whatever it is currently assigned to.
  const assigneeOptions = useMemo(
    () => assigneeOptionsFor(editingLead?.status, editingLead?.assigned),
    [assigneeOptionsFor, editingLead?.status, editingLead?.assigned]
  );

  // Options for a row-level assignee picker (staff owning that lead's stage).
  const rowAssigneeOptions = useCallback(
    (current?: string, status?: string) => assigneeOptionsFor(status, current),
    [assigneeOptionsFor]
  );

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      /* ignore */
    }
    router.replace(`${basePath}/login`);
    router.refresh();
  }

  // ── Manager "Open Dashboard" (view-as) ──────────────────────────────────────
  // Preview a staff member's dashboard without logging out. Managers and super admins.
  function openAsRole(member: { role: string; name: string }) {
    if (!isManager || !isRole(member.role)) return;
    if (member.role === "manager" || member.role === "super_admin") {
      // The manager's own dashboard — just drop the override.
      returnToManager();
      return;
    }
    setViewAs({ role: member.role, name: member.name });
    setCurrentView(ROLE_DEFAULT_VIEW[member.role] as DashboardView);
    setPage(1);
  }

  function returnToManager() {
    setViewAs(null);
    setCurrentView("dashboard");
    setPage(1);
    if (typeof window !== "undefined" && window.location.search) {
      router.replace(basePath);
    }
  }

  // ── Team chat ───────────────────────────────────────────────────────────────
  async function openChat(member: { username: string; name: string; role: string }) {
    setChatWith(member);
    setChatMessages([]);
    setChatLoading(true);
    await loadConversation(member.username);
    setChatLoading(false);
    // Opening clears unread for this sender; refresh the badges. 
    loadUnread();
  }

  async function sendChat() {
    const text = chatText.trim();
    if (!text || !chatWith || chatSending) return;
    setChatSending(true);
    try {
      const res = await fetch("/api/admin/team-messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: chatWith.username, text }),
      });
      if (res.ok) {
        const { message } = await res.json();
        if (message) setChatMessages((prev) => [...prev, message]);
        setChatText("");
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Could not send message.");
      }
    } catch {
      alert("Network error while sending message.");
    } finally {
      setChatSending(false);
    }
  }

  async function handleDeleteStaff(member: { id: string; name: string }) {
    if (!isManager) return;
    if (!confirm(`Delete team member "${member.name}"? This cannot be undone.`)) return;
    setDeletingStaffId(member.id);
    try {
      const res = await fetch(`/api/admin/users/${member.id}`, { method: "DELETE" });
      if (res.ok) {
        setStaff((prev) => prev.filter((s) => s.id !== member.id));
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Could not delete team member.");
      }
    } catch {
      alert("Network error while deleting team member.");
    } finally {
      setDeletingStaffId(null);
    }
  }

  // ── Technician roster CRUD ───────────────────────────────────────────────────
  async function handleAddTechnician(e: React.FormEvent) {
    e.preventDefault();
    const name = techName.trim();
    const email = techEmail.trim();
    if (name.length < 2 || !email) {
      setTechError("Enter the technician's name and a valid email.");
      return;
    }
    setTechBusy(true);
    setTechError("");
    try {
      const res = await fetch("/api/admin/technicians", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.technician) {
        await publishTechnicianChanges();
        setTechName("");
        setTechEmail("");
      } else {
        setTechError(data.error || "Could not add technician.");
      }
    } catch {
      setTechError("Network error while adding technician.");
    } finally {
      setTechBusy(false);
    }
  }

  async function handleDeleteTechnician(t: { id: string; name: string }) {
    if (!confirm(`Remove technician "${t.name}" from the roster?`)) return;
    setDeletingTechId(t.id);
    try {
      const res = await fetch(`/api/admin/technicians/${t.id}`, { method: "DELETE" });
      if (res.ok) {
        await publishTechnicianChanges();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Could not remove technician.");
      }
    } catch {
      alert("Network error while removing technician.");
    } finally {
      setDeletingTechId(null);
    }
  }

  // Lead CRUD Operations
  async function handleSaveLead(e: React.FormEvent, original: Partial<Lead>) {
    e.preventDefault();
    if (!editingLead?.name?.trim()) {
      return "Customer name is required.";
    }

    // Booking an appointment here advances the lead the same way a customer
    // self-booking does (/api/book/[id]): a lead that skipped the inspection at
    // intake shouldn't stay on "New" once staff put a time in. Only a newly set
    // time counts. Rescheduling preserves the current stage; an explicit
    // status edit in the same save wins.
    const before = editingLead.id ? original : undefined;
    const payload: Partial<Lead> = { ...editingLead };
    const editedFields = leadEditChanges(payload, before || {});
    if (!before || payload.status === before.status) {
      if (editedFields.inspectionAt && !before?.inspectionAt) {
        payload.status = statusAfterBooking("inspection", payload.status) ?? payload.status;
      }
      if (editedFields.jobAt && !before?.jobAt) {
        payload.status = statusAfterBooking("job", payload.status) ?? payload.status;
      }
    }

    try {
      if (payload.id) {
        const changes = leadEditChanges(payload, before || {});
        if (payload.status === "Inspection Completed" && payload.inspectionCompletionMethod &&
          (changes.status || payload.inspectionCompletionMethod !== before?.inspectionCompletionMethod)) {
          changes.status = payload.status;
          changes.inspectionCompletionMethod = payload.inspectionCompletionMethod;
        }
        const confirmJobBooking = Boolean(changes.jobAt && !before?.jobAt);
        const res = await fetch(`/api/admin/submissions/${payload.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...changes, ...(changes.status ? { expectedStatus: before?.status } : {}), ...(confirmJobBooking ? { bookingNotifications: true } : {}) })
        });
        if (res.ok) {
          const result = await res.json().catch(() => ({}));
          if (result.recycled) {
            ++leadReadVersion.current;
            publishCrmChange();
            setLeads(prev => prev.filter(lead => lead.id !== payload.id));
            setRecycleBinCount(count => count + 1);
            setLeadModalOpen(false);
            return;
          }
          setLeads((prev) =>
            prev.map((l) => (l.id === payload.id ? ({ ...l, ...changes, ...result.item } as Lead) : l))
          );
          ++leadReadVersion.current;
          if (changes.status === "Completed" && (result.item?.status || changes.status) === "Completed" && role === "finance") {
            const next = { ...financeCompletionHoldsRef.current, [payload.id]: { previousStatus: before?.status || "Job Done" } };
            financeCompletionHoldsRef.current = next;
            setFinanceCompletionHolds(next);
          } else if (changes.status) setStatusFilter(filter => statusFilterAfterChange(filter, before?.status, result.item?.status || changes.status));
          publishCrmChange(result.item);
          setLeadModalOpen(false);
          if (confirmJobBooking) {
            setEtaToast({
              leadId: payload.id,
              msg: result.notificationWarnings?.length
                ? `Job booked. ${result.notificationWarnings.join(" ")}`
                : "Job booked. Email and SMS confirmations sent.",
            });
            setTimeout(() => setEtaToast(null), 8000);
          }
        } else {
          const error = await res.json().catch(() => ({}));
          return typeof error.error === "string" ? error.error : "Could not update the lead. Please try again.";
        }
      } else {
        let maxN = JOB_NO_START - 1;
        for (const l of leads) {
          const n = extractJobNoNumeric(l.jobNo);
          if (n !== null && n > maxN) maxN = n;
        }
        const newJobNo = `${JOB_NO_PREFIX}${maxN + 1}`;
        const leadToCreate: Partial<Lead> = { ...payload, jobNo: newJobNo };
        const res = await fetch("/api/admin/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(leadToCreate)
        });
        if (res.ok) {
          const { item } = await res.json();
          setLeads((prev) => [{ ...item, jobNo: newJobNo }, ...prev]);
          setLeadModalOpen(false);
        } else {
          const error = await res.json().catch(() => ({}));
          return typeof error.error === "string" ? error.error : "Could not create the lead. Please try again.";
        }
      }
    } catch {
      return "Could not connect to save the lead. Please try again.";
    }
  }

  async function handleDeleteLead(id: string) {
    if (!confirm("Move this lead to the Recycle Bin? You can restore it later from Settings → Recycle Bin.")) return;
    try {
      const res = await fetch(`/api/admin/submissions/${id}`, { method: "DELETE" });
      if (res.ok) {
        setLeads((prev) => prev.filter((l) => l.id !== id));
        setRecycleBinCount((count) => count + 1);
      } else {
        alert("Failed to delete lead.");
      }
    } catch {
      alert("Error deleting lead.");
    }
  }

  async function updateLeadField(id: string, updates: Partial<Lead>, onError?: (message: string) => void) {
    if (quoteModalOpen && activeQuoteLead?.id === id && Object.keys(updates).some(key => key.startsWith("quote"))) {
      if (!activeCustomerQuote || customerQuotesLoading) { onError?.("Please wait for the customer's quotes to load."); return false; }
      if (activeCustomerQuote.state !== "draft") return true; // Sent versions are immutable; preview/resend uses the saved version.
      try {
        const response = await fetch(`/api/admin/customer-quotes/${id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quoteId: activeCustomerQuote._id, title: customerQuoteTitle, updates }),
        });
        const data = await response.json();
        if (!response.ok) { onError?.(data.error || "Could not save quote."); return false; }
        const updated = { ...activeCustomerQuote, title: customerQuoteTitle, values: { ...activeCustomerQuote.values, ...updates } } as CustomerQuote;
        setActiveCustomerQuote(updated);
        setCustomerQuotes(current => current.map(quote => quote._id === updated._id ? updated : quote));
        setLeads(current => current.map(lead => lead.id === id ? { ...lead, hasCustomerQuotes: true } : lead));
        if (updates.status === "Quote Sent" || updates.status === "Negotiation") {
          const result = await fetch(`/api/admin/customer-quotes/${id}`, {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ quoteId: activeCustomerQuote._id, markSent: updates.status === "Quote Sent", markNegotiation: updates.status === "Negotiation", updates: {} }),
          });
          if (!result.ok) return false;
        }
        return true;
      } catch { onError?.("Could not save quote. Please try again."); return false; }
    }
    const targetLead = leads.find((l) => l.id === id);
    if (targetLead && typeof updates.status === "string" && updates.status !== targetLead.status) {
      const isTerminal = /^(lost|cancelled|closed|no response)/i.test(updates.status);
      const wasTerminal = /^(lost|cancelled|closed|no response)/i.test(targetLead.status || "");
      if (isTerminal && !wasTerminal) {
        updates.previousStatus = targetLead.previousStatus || targetLead.status || "New";
      }
    }
    try {
      const result = await saveLeadChanges(id, updates, targetLead?.status);
      if (!result.ok) { if (onError) onError(result.error); else setError(result.error); return false; }
      if (result.recycled) {
        ++leadReadVersion.current;
        publishCrmChange();
        setLeads(prev => prev.filter(lead => lead.id !== id));
        setRecycleBinCount(count => count + 1);
        return true;
      }
      if (result.ok) {
        ++leadReadVersion.current;
        const completedInFinance = updates.status === "Completed" && (result.item?.status || updates.status) === "Completed" && role === "finance";
        if (completedInFinance) {
          const next = { ...financeCompletionHoldsRef.current, [id]: { previousStatus: targetLead?.status || "Job Done" } };
          financeCompletionHoldsRef.current = next;
          setFinanceCompletionHolds(next);
        } else if (updates.status) setStatusFilter(filter => statusFilterAfterChange(filter, leads.find(lead => lead.id === id)?.status, result.item?.status || updates.status));
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates, ...result.item } : l)));
        // Follow an edited status so the confirmed save stays visible in this queue.
        return true;
      }
    } catch {
      /* ignore */
    }
    return false;
  }

  // Task Operations
  async function handleAddTask() {
    const text = prompt("Enter new task:");
    if (!text || !text.trim()) return;
    try {
      const res = await fetch("/api/admin/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim() })
      });
      if (res.ok) {
        const { item } = await res.json();
        setTasks((prev) => [item, ...prev]);
      }
    } catch {
      alert("Error creating task.");
    }
  }

  async function handleToggleTask(id: string, done: boolean) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done } : t)));
    try {
      await fetch(`/api/admin/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done })
      });
    } catch {
      /* ignore */
    }
  }

  async function handleDeleteTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await fetch(`/api/admin/tasks/${id}`, { method: "DELETE" });
    } catch {
      /* ignore */
    }
  }

  // Quick Communication
  function callCustomer(l: Lead) {
    if (!l.phone) return alert("No phone number saved.");
    const phone = l.phone.replace(/[^\d+]/g, "");
    window.location.href = `tel:${phone}`;
  }

  // Log a phone-call outcome against a lead (intake call follow-up). Refreshes
  // the lead so the new activity entry + any status change show immediately.
  async function logCall(leadId: string, outcome: string) {
    try {
      const res = await fetch(`/api/admin/lead/${leadId}/call`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Could not log the call.");
        return;
      }
      await loadData({ silent: true });
      // Reflect the new activity in the open modal without a full reopen.
      setEditingLead((prev) => {
        if (!prev || prev.id !== leadId) return prev;
        const entry: ActivityEntry = {
          time: new Date().toISOString(),
          actor: username || "staff",
          action: `Call — ${outcome}`,
        };
        return { ...prev, activity: [...(prev.activity || []), entry] };
      });
    } catch {
      alert("Network error while logging the call.");
    }
  }

  function emailCustomer(l: Lead) {
    if (!l.email) return alert("This customer does not have an email address saved.");
    openMessagesModal(l);
  }

  // Quote Builder Logic
  function selectCustomerQuote(lead: Lead, quote: CustomerQuote, templates = quoteMatchTemplates) {
    openQuoteModal(customerQuoteLead(lead, quote), templates);
    if (quote.values.quoteItems) {
      const items = quote.values.quoteItems as QuoteItem[];
      setQuoteItems(lead.leadBrand === "groutncaulk" && quote.state === "draft" ? items.map(flexiGroutItem) : items);
    }
    setActiveCustomerQuote(quote);
    setCustomerQuoteTitle(quote.title);
  }

  useEffect(() => {
    if (!quoteModalOpen) return;
    const updateTemplate = (event: Event) => {
      const template = (event as CustomEvent<ServiceTemplate & { leadBrand?: string }>).detail;
      if (!template?.no || (template.leadBrand === "groutncaulk") !== (activeQuoteLead?.leadBrand === "groutncaulk")) return;
      setQuoteMatchTemplates(current => current.some(row => row.no === template.no && row.code === template.code)
        ? current.map(row => row.no === template.no && row.code === template.code ? template : row)
        : [...current, template]);
    };
    window.addEventListener("quote-library-updated", updateTemplate);
    return () => window.removeEventListener("quote-library-updated", updateTemplate);
  }, [quoteModalOpen, activeQuoteLead?.leadBrand]);

  useEffect(() => {
    if (!quoteModalOpen || !activeQuoteLead) return;
    let cancelled = false;
    const lead = activeQuoteLead;
    setCustomerQuotesLoading(true);
    setActiveCustomerQuote(null);
    setCustomerQuotes([]);
    setQuoteMatchLibraryUnavailable(false);
    const quotesRequest = fetch(`/api/admin/customer-quotes/${lead.id}`, { cache: "no-store" })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Could not load quotes."); return data; });
    const libraryRequest = fetch(lead.leadBrand === "groutncaulk" ? "/api/admin/quote-templates?brand=groutncaulk" : "/api/admin/quote-templates", { cache: "no-store", signal: AbortSignal.timeout(8000) })
      .then(async response => {
        if (!response.ok) return null;
        const data = await response.json();
        return Array.isArray(data.templates) && data.templates.length > 0 ? data.templates as ServiceTemplate[] : null;
      })
      .catch(() => null);
    Promise.all([quotesRequest, libraryRequest])
      .then(([data, library]) => {
        if (cancelled) return;
        const templates = library ?? SERVICE_TEMPLATES;
        setQuoteMatchTemplates(templates);
        setQuoteMatchLibraryUnavailable(library === null);
        const quotes: CustomerQuote[] = data.quotes;
        setCustomerQuotes(quotes);
        const chosen = preferredCustomerQuote(quotes, lead.quoteReference);
        if (chosen) selectCustomerQuote(lead, chosen, templates);
        else { setQuoteItems([]); setQuoteScope(""); setQuoteTerms(""); setCustomerQuoteTitle(""); }
      })
      .catch(error => { if (!cancelled) setQuoteSaveError(error.message); })
      .finally(() => { if (!cancelled) setCustomerQuotesLoading(false); });
    return () => { cancelled = true; };
    // The customer ID controls loading; switching versions uses the loaded list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteModalOpen, activeQuoteLead?.id]);

  async function changeCustomerQuote(reference?: string, duplicate = false) {
    if (!activeQuoteLead || customerQuoteBusy || customerQuotesLoading || (duplicate && !activeCustomerQuote)) return;
    setCustomerQuoteBusy(true);
    setQuoteSaveError("");
    try {
      if (activeCustomerQuote?.state === "draft") {
        const saved = await updateLeadField(activeQuoteLead.id, { ...quoteLeadDetails(activeQuoteLead), quoteScope, quoteItems, quoteTaxMode, quoteTaxRate, quoteTerms, quoteAmount: quoteTotals().total }, setQuoteSaveError);
        if (!saved) return;
      }
      if (reference) {
        const chosen = customerQuotes.find(quote => quote._id === reference);
        if (chosen) selectCustomerQuote(activeQuoteLead, chosen);
      } else {
        const response = await fetch(`/api/admin/customer-quotes/${activeQuoteLead.id}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(duplicate ? { copyId: activeCustomerQuote?._id } : {}),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not create quote.");
        setCustomerQuotes(current => [...current, data.quote]);
        selectCustomerQuote(activeQuoteLead, data.quote);
      }
    } catch (error) { setQuoteSaveError(error instanceof Error ? error.message : "Could not switch quotes."); }
    finally { setCustomerQuoteBusy(false); }
  }

  async function deleteSelectedCustomerQuote() {
    if (!activeQuoteLead || !activeCustomerQuote || customerQuoteBusy || customerQuotesLoading || quoteSaveInFlight.current !== null) return;
    if (!window.confirm(`Delete "${activeCustomerQuote.title}"? Its customer link will stop working. The customer and job will be kept.`)) return;
    setCustomerQuoteBusy(true);
    setQuoteSaveError("");
    const lead = activeQuoteLead;
    const quote = activeCustomerQuote;
    try {
      const response = await fetch(`/api/admin/customer-quotes/${lead.id}`, {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quoteId: quote._id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete the quote.");
      const remaining = customerQuotes.filter(item => item._id !== quote._id);
      setCustomerQuotes(remaining);
      setLeads(current => current.map(item => item.id === lead.id ? { ...item, hasCustomerQuotes: remaining.length > 0 } : item));
      const next = remaining.at(-1);
      if (next) selectCustomerQuote(lead, next);
      else { setActiveCustomerQuote(null); closeQuoteModal(); }
    } catch (error) { setQuoteSaveError(error instanceof Error ? error.message : "Could not delete the quote."); }
    finally { setCustomerQuoteBusy(false); }
  }

  async function openQuoteModal(lead: Lead, templates?: ServiceTemplate[]) {
    const session = ++quoteSaveSession.current;
    if (lead.dashboardSummary) {
      try {
        lead = await loadLeadDetails(lead);
        if (session !== quoteSaveSession.current) return;
      } catch (error) {
        if (session === quoteSaveSession.current) setError(error instanceof Error ? error.message : "Could not load quote details. Please retry.");
        return;
      }
    }
    quoteSaveInFlight.current = null;
    setQuoteSaveError("");
    clearQuoteDrag();
    setQuoteOrderNotice("");
    setQuoteViewTab("form");
    setActiveQuoteLead(lead);

    // If existing quote items were saved, use them; otherwise auto-match templates based on customer choices
    const hasExistingItems =
      Array.isArray(lead.quoteItems) &&
      lead.quoteItems.length > 0 &&
      lead.quoteItems.some(
        (it) => it.templateNo || (it.price && it.price > 0) || (it.scope && it.scope.length > 20)
      );

    const initialItems: QuoteItem[] = hasExistingItems
      ? lead.quoteItems!
      : getMatchedQuoteItemsForLead(lead, templates);

    setQuoteItems(initialItems);
    setQuoteTaxMode(lead.quoteTaxMode || (hasExistingItems ? "exclusive" : "inclusive"));
    setQuoteTaxRate(lead.quoteTaxRate ?? 10);
    const existingTerms = (lead.quoteTerms || "").trim();
    const isFullTermsDump = existingTerms.length > 500 || /^Groutix terms and conditions/i.test(existingTerms);
    const defaultConditions = lead.leadBrand === "groutncaulk" ? "Grout & Caulk terms and conditions apply." : DEFAULT_QUOTE_CONDITIONS;
    setQuoteTerms(!existingTerms || isFullTermsDump ? defaultConditions : existingTerms);
    const initialScope = lead.quoteScope || lead.message || lead.enquiry || "Tile regrouting and waterproof resealing works as specified.";
    setQuoteScope(initialScope);
    setQuoteFullscreen(true);
    setQuoteModalOpen(true);
  }

  function closeQuoteModal() {
    quoteSaveSession.current += 1;
    quoteSaveInFlight.current = null;
    setQuoteModalOpen(false);
  }

  function quoteTotals() {
    const enteredTotal = quoteItems.reduce((acc, item) => acc + (Number(item.price) || 0) * (Number(item.qty) || 1), 0);
    let subtotal = enteredTotal;
    let gst = 0;
    let total = enteredTotal;

    if (quoteTaxMode === "exclusive") {
      gst = subtotal * (quoteTaxRate / 100);
      total = Math.round(subtotal + gst);
    } else if (quoteTaxMode === "inclusive") {
      total = Math.round(enteredTotal);
      subtotal = total / (1 + quoteTaxRate / 100);
      gst = total - subtotal;
    } else {
      total = Math.round(subtotal);
    }

    return { subtotal, gst, total };
  }

  function changeQuoteTaxMode(nextMode: "inclusive" | "exclusive" | "none") {
    // The entered prices stay unchanged: Exclusive adds tax; Inclusive includes it.
    setQuoteTaxMode(nextMode);
  }

  // Text formatting helper: parses inline **bold**, *italic*, <u>underline</u> into React nodes
  function renderFormattedText(text?: string | null): React.ReactNode {
    if (!text) return null;
    const regex = /(\*\*[\s\S]*?\*\*|\*[^\n*]+?\*|<u>[\s\S]*?<\/u>)/g;
    const parts = text.split(regex);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
        return <strong key={i} className="font-bold text-black">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("*") && part.endsWith("*") && part.length >= 2 && !part.startsWith("**")) {
        return <em key={i} className="italic text-black">{part.slice(1, -1)}</em>;
      }
      if (part.startsWith("<u>") && part.endsWith("</u>") && part.length >= 7) {
        return <u key={i} className="underline text-black">{part.slice(3, -4)}</u>;
      }
      return part;
    });
  }

  // Format active quote item scope
  function applyItemScopeFormatting(
    idx: number,
    type: "bold" | "italic" | "underline" | "bullet" | "number"
  ) {
    const el = document.getElementById(`quote-scope-${idx}`) as HTMLTextAreaElement | null;
    const current = quoteItems[idx]?.scope || "";
    let updated = current;

    if (el) {
      const start = el.selectionStart ?? current.length;
      const end = el.selectionEnd ?? current.length;
      const selected = current.substring(start, end);
      const before = current.substring(0, start);
      const after = current.substring(end);
      let rep = "";
      let newCursor = start;

      switch (type) {
        case "bold": {
          const t = selected || "bold text";
          rep = `**${t}**`;
          newCursor = start + rep.length;
          break;
        }
        case "italic": {
          const t = selected || "italic text";
          rep = `*${t}*`;
          newCursor = start + rep.length;
          break;
        }
        case "underline": {
          const t = selected || "underlined text";
          rep = `<u>${t}</u>`;
          newCursor = start + rep.length;
          break;
        }
        case "bullet": {
          const lines = (selected || "Scope bullet point").split("\n");
          rep = lines.map((l) => (l.startsWith("• ") ? l : `• ${l}`)).join("\n");
          if (before && !before.endsWith("\n")) rep = `\n${rep}`;
          newCursor = start + rep.length;
          break;
        }
        case "number": {
          const lines = (selected || "Scope item").split("\n");
          rep = lines.map((l, i) => `${i + 1}. ${l.replace(/^\d+\.\s*/, "")}`).join("\n");
          if (before && !before.endsWith("\n")) rep = `\n${rep}`;
          newCursor = start + rep.length;
          break;
        }
      }

      updated = before + rep + after;
      const nextItems = [...quoteItems];
      nextItems[idx] = { ...nextItems[idx], scope: updated };
      setQuoteItems(nextItems);

      setTimeout(() => {
        el.focus();
        el.setSelectionRange(newCursor, newCursor);
      }, 15);
    } else {
      const addition =
        type === "bold" ? "**bold text**" :
          type === "italic" ? "*italic text*" :
            type === "underline" ? "<u>underlined text</u>" :
              type === "bullet" ? "\n• bullet item" : "\n1. list item";
      const nextItems = [...quoteItems];
      nextItems[idx] = { ...nextItems[idx], scope: `${current} ${addition}` };
      setQuoteItems(nextItems);
    }
  }

  // Save an item from the quote builder directly to the template library for future reuse
  async function handleSaveQuoteItemToLibrary(idx: number, mode: "new" | "replace" = "new") {
    if (templateSaveInFlight.current) return;
    const item = quoteItems[idx] ? { ...quoteItems[idx] } : null;
    if (!item) return;

    const service = (item.service || "").trim();
    if (!service) {
      alert("Please provide a Service Title before saving this item to the template library.");
      return;
    }

    const code =
      (item.code || "").trim() ||
      service.slice(0, 8).toUpperCase().replace(/[^A-Z0-9]/g, "") ||
      `CUST-${Date.now().toString().slice(-4)}`;
    const scope = (item.scope || "").trim();
    const price = Number(item.price) || 0;

    if (mode === "replace") {
      if (!item.templateNo || !item.code) return;
      if (!window.confirm(`Update library item ${item.code} (#${item.templateNo}) with this title, scope and price? Future selections will use these details. Existing saved quotes will keep their current details.`)) return;
    }
    const session = quoteSaveSession.current;
    templateSaveInFlight.current = true;
    setSavingTemplateIndex(idx);
    setTemplateSaveFeedback(null);
    try {
      const leadBrand = activeQuoteLead?.leadBrand;
      const res = await fetch(leadBrand === "groutncaulk" ? "/api/admin/quote-templates?brand=groutncaulk" : "/api/admin/quote-templates", {
        method: mode === "replace" ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "replace"
          ? { targetNo: String(item.templateNo), targetCode: item.code, service, scope, price }
          : { code, service, scope, price })
      });
      const data = await res.json();
      if (res.ok && data.template) {
        window.dispatchEvent(new CustomEvent("quote-library-updated", { detail: { ...data.template, leadBrand } }));
        if (quoteSaveSession.current !== session) return;
        setQuoteItems(items => items.map((current, index) => index === idx && current.code === item.code && current.templateNo === item.templateNo
          ? { ...current, code: data.template.code, templateNo: data.template.no } : current));
        setTemplateSaveFeedback({ idx, message: mode === "replace" ? "Library item updated!" : "Saved as a new library item!", ok: true });
      } else if (quoteSaveSession.current === session) {
        setTemplateSaveFeedback({ idx, message: data.error || "Failed to save", ok: false });
      }
    } catch (err: any) {
      if (quoteSaveSession.current === session) setTemplateSaveFeedback({ idx, message: err?.message || "Error saving", ok: false });
    } finally {
      templateSaveInFlight.current = false;
      setSavingTemplateIndex(null);
    }
  }

  // Format overarching Job Description / Scope Overview
  function applyScopeOverviewFormatting(
    type: "bold" | "italic" | "underline" | "bullet" | "custom"
  ) {
    const el = document.getElementById("quote-scope-overview") as HTMLTextAreaElement | null;
    const current = quoteScope;
    let updated = current;

    if (el) {
      const start = el.selectionStart ?? current.length;
      const end = el.selectionEnd ?? current.length;
      const selected = current.substring(start, end);
      const before = current.substring(0, start);
      const after = current.substring(end);
      let rep = "";
      let newCursor = start;

      switch (type) {
        case "bold": {
          const t = selected || "bold text";
          rep = `**${t}**`;
          newCursor = start + rep.length;
          break;
        }
        case "italic": {
          const t = selected || "italic text";
          rep = `*${t}*`;
          newCursor = start + rep.length;
          break;
        }
        case "underline": {
          const t = selected || "underlined text";
          rep = `<u>${t}</u>`;
          newCursor = start + rep.length;
          break;
        }
        case "bullet": {
          const lines = (selected || "Scope bullet point").split("\n");
          rep = lines.map((l) => (l.startsWith("• ") ? l : `• ${l}`)).join("\n");
          if (before && !before.endsWith("\n")) rep = `\n${rep}`;
          newCursor = start + rep.length;
          break;
        }
        case "custom": {
          rep = "\n• Additional custom work: ";
          if (before && !before.endsWith("\n")) rep = `\n${rep}`;
          newCursor = start + rep.length;
          break;
        }
      }

      updated = before + rep + after;
      setQuoteScope(updated);
      setTimeout(() => {
        el.focus();
        el.setSelectionRange(newCursor, newCursor);
      }, 15);
    } else {
      const addition =
        type === "bold" ? "**bold text**" :
          type === "italic" ? "*italic text*" :
            type === "underline" ? "<u>underlined text</u>" :
              "\n• Additional custom scope: ";
      setQuoteScope(`${current} ${addition}`);
    }
  }

  // Format Quote Conditions / Special Notes
  function applyTermsFormatting(type: "bold" | "italic" | "underline" | "bullet") {
    const el = document.getElementById("quote-terms-textarea") as HTMLTextAreaElement | null;
    const current = quoteTerms;
    if (el) {
      const start = el.selectionStart ?? current.length;
      const end = el.selectionEnd ?? current.length;
      const selected = current.substring(start, end);
      const before = current.substring(0, start);
      const after = current.substring(end);
      let rep = "";
      switch (type) {
        case "bold": rep = `**${selected || "bold text"}**`; break;
        case "italic": rep = `*${selected || "italic text"}*`; break;
        case "underline": rep = `<u>${selected || "underlined text"}</u>`; break;
        case "bullet": rep = `\n• ${selected || "Special condition"}`; break;
      }
      setQuoteTerms(before + rep + after);
      setTimeout(() => {
        el.focus();
        el.setSelectionRange(start + rep.length, start + rep.length);
      }, 15);
    } else {
      setQuoteTerms((prev) => `${prev} ${type === "bold" ? "**bold**" : type === "italic" ? "*italic*" : "<u>underlined</u>"}`);
    }
  }

  async function handleSaveQuote() {
    const session = quoteSaveSession.current;
    if (!activeQuoteLead || quoteSaveInFlight.current === session) return;
    quoteSaveInFlight.current = session;
    setQuoteSaveError("");
    const showError = (message: string) => {
      if (quoteSaveSession.current === session) setQuoteSaveError(message);
    };
    try {
      const { total } = quoteTotals();
      const updates: Partial<Lead> = {
        ...quoteLeadDetails(activeQuoteLead),
        quoteScope,
        quoteItems,
        quoteTaxMode,
        quoteTaxRate,
        quoteTerms,
        quoteAmount: total,
        quoteUpdated: new Date().toISOString()
      };
      const saved = await updateLeadField(activeQuoteLead.id, updates, showError);
      if (saved && quoteSaveSession.current === session) closeQuoteModal();
    } catch (error) {
      showError(error instanceof Error ? error.message : "Could not save the quote. Please try again.");
    } finally {
      if (quoteSaveSession.current === session) {
        quoteSaveInFlight.current = null;
      }
    }
  }

  async function handleMarkQuoteSent() {
    if (!activeQuoteLead) return;
    const { total } = quoteTotals();
    const updates: Partial<Lead> = {
      ...quoteLeadDetails(activeQuoteLead),
      quoteScope,
      quoteItems,
      quoteTaxMode,
      quoteTaxRate,
      quoteTerms,
      quoteAmount: total,
      status: "Quote Sent",
      quoteSentAt: new Date().toISOString(),
      quoteUpdated: new Date().toISOString()
    };
    const saved = await updateLeadField(activeQuoteLead.id, updates);
    if (saved) setQuoteModalOpen(false);
  }

  async function handleMarkNegotiation() {
    if (!activeQuoteLead) return;
    const { total } = quoteTotals();
    const updates: Partial<Lead> = {
      ...quoteLeadDetails(activeQuoteLead),
      quoteScope,
      quoteItems,
      quoteTaxMode,
      quoteTaxRate,
      quoteTerms,
      quoteAmount: total,
      status: "Negotiation",
      quoteUpdated: new Date().toISOString()
    };
    const saved = await updateLeadField(activeQuoteLead.id, updates);
    if (saved) setQuoteModalOpen(false);
  }

  // Server-side send: emails the customer via Brevo, mints a quote number,
  // sets status to Quote Sent, and starts the follow-up timer automatically.
  async function handleSendQuoteEmail() {
    if (!activeQuoteLead) return;
    if (!activeQuoteLead.email) return alert("No email address saved for this customer.");
    // Persist the latest edits first so the emailed quote matches the screen.
    const { total } = quoteTotals();
    const saved = await updateLeadField(activeQuoteLead.id, {
      ...quoteLeadDetails(activeQuoteLead),
      quoteScope,
      quoteItems,
      quoteTaxMode,
      quoteTaxRate,
      quoteTerms,
      quoteAmount: total,
      quoteUpdated: new Date().toISOString(),
    });
    if (!saved) return alert("Could not save quote details. Please try again before sending.");
    try {
      const res = await fetch("/api/admin/quote/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: activeQuoteLead.id, quoteId: activeCustomerQuote?._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return alert(data.error || "Could not send the quote.");
      if (data.item) {
        ++leadReadVersion.current;
        // Keep the originating queue selected when the customer moves to Quote Sent.
        setLeads(current => current.map(item => item.id === data.item.id ? { ...item, ...data.item } : item));
        publishCrmChange(data.item);
      }
      const destMsg = activeQuoteLead.phone
        ? `emailed to ${activeQuoteLead.email} & sent via SMS to ${activeQuoteLead.phone}`
        : `emailed to ${activeQuoteLead.email}`;
      alert(`Quote ${data.quoteNumber} ${destMsg}.`);
      setQuoteModalOpen(false);
      void loadData({ silent: true });
    } catch {
      alert("Network error while sending the quote.");
    }
  }

  // Persist current edits, then open the branded server-generated PDF.
  async function handlePrintQuote() {
    if (!activeQuoteLead) return window.print();
    const { total } = quoteTotals();
    const saved = await updateLeadField(activeQuoteLead.id, {
      ...quoteLeadDetails(activeQuoteLead),
      quoteScope,
      quoteItems,
      quoteTaxMode,
      quoteTaxRate,
      quoteTerms,
      quoteAmount: total,
      quoteUpdated: new Date().toISOString(),
    });
    if (!saved) return alert("Could not save quote details. Please try again before printing.");
    const itemsParam = encodeURIComponent(JSON.stringify(quoteItems));
    const notesParam = encodeURIComponent(quoteTerms || "");
    const scopeParam = encodeURIComponent(quoteScope || "");
    const typeParam = isTechnician ? "&type=scope" : "";
    window.open(`/api/admin/quote/pdf/${activeQuoteLead.id}?quoteId=${encodeURIComponent(activeCustomerQuote?._id || "")}&items=${itemsParam}&notes=${notesParam}&scope=${scopeParam}${typeParam}&t=${Date.now()}`, "_blank");
  }

  function handleEmailQuote() {
    if (!activeQuoteLead?.email) return alert("No email address saved for this customer.");
    const { total } = quoteTotals();
    const subject = encodeURIComponent(`Groutix Quotation - AUD $${total.toFixed(2)}`);
    const body = encodeURIComponent(
      `Hi ${activeQuoteLead.name || ""},\n\n` +
      `Thank you for your enquiry. We have prepared your quotation for AUD $${total.toFixed(2)}.\n\n` +
      `Items:\n` +
      quoteItems.map((item, i) => {
        const q = Number(item.qty) || 1;
        const unitPrice = Number(item.price) || 0;
        const lineTotal = (unitPrice * q) * (quoteTaxMode === "exclusive" ? (1 + (quoteTaxRate ?? 10) / 100) : 1);
        return `${i + 1}. ${item.service}${q > 1 ? ` (Qty: ${q})` : ""} - $${lineTotal.toFixed(2)}${quoteTaxMode === "none" ? "" : " (inc GST)"}`;
      }).join("\n") +
      `\n\nOfficial Groutix terms and conditions and warranty details are included in the attached quotation document.\n\n` +
      `Please let us know if you would like to proceed with the booking.\n\nRegards,\nGroutix Team\n📞 (03) 7023 8094\n✉️ info@groutix.com\n🌐 www.groutix.com`
    );
    window.location.href = `mailto:${activeQuoteLead.email}?subject=${subject}&body=${body}`;
  }

  function handleWhatsappQuote() {
    if (!activeQuoteLead?.phone) return alert("No phone number saved for this customer.");
    const phone = activeQuoteLead.phone.replace(/[^\d]/g, "");
    const { total } = quoteTotals();
    const text = encodeURIComponent(
      `Hi ${activeQuoteLead.name || ""}, your Groutix quote is ready for AUD $${total.toFixed(2)}.\n\n` +
      quoteItems.map((item, i) => {
        const q = Number(item.qty) || 1;
        const unitPrice = Number(item.price) || 0;
        const lineTotal = (unitPrice * q) * (quoteTaxMode === "exclusive" ? (1 + (quoteTaxRate ?? 10) / 100) : 1);
        return `• ${item.service}${q > 1 ? ` (Qty: ${q})` : ""}: $${lineTotal.toFixed(2)}${quoteTaxMode === "none" ? "" : " (inc GST)"}`;
      }).join("\n") +
      `\n\nOfficial terms and conditions are included directly with your quote document.\n\nStay Sealed. Stay Smiling. - Groutix`
    );
    window.open(`https://wa.me/${phone.startsWith("0") ? "61" + phone.slice(1) : phone}?text=${text}`, "_blank");
  }

  // Photos Management with on-demand load and Cloudinary integration
  async function openPhotosModal(lead: Pick<Lead, "id" | "name" | "photos" | "photosCount">) {
    const version = ++photoReadVersion.current;
    setActivePhotoLead(lead);
    setPhotosModalOpen(true);
    setLoadingPhotos(true);
    try {
      const res = await fetch(`/api/admin/submissions/${lead.id}`);
      if (res.ok) {
        const data = await res.json();
        if (data.item && version === photoReadVersion.current) {
          setActivePhotoLead(data.item);
          setLeads((prev) =>
            prev.map((l) =>
              l.id === lead.id
                ? { ...l, photos: data.item.photos, photosCount: data.item.photos?.length || 0 }
                : l
            )
          );
        }
      }
    } catch {
      /* ignore */
    } finally {
      if (version === photoReadVersion.current) setLoadingPhotos(false);
    }
  }

  async function handleAddPhotos(files: File[]) {
    if (!files.length || !activePhotoLead || uploadingPhotos) return;
    const leadId = activePhotoLead.id;
    setUploadingPhotos(true);
    try {
      const failures = await uploadJobPhotos(leadId, files, (photos) => {
        setActivePhotoLead(prev => prev?.id === leadId ? { ...prev, photos, photosCount: photos.length } : prev);
        setLeads(prev => prev.map(l => l.id === leadId ? { ...l, photos, photosCount: photos.length } : l));
      });
      if (failures.length) alert(`Some photos could not be uploaded:\n${failures.join("\n")}`);
    } catch (err: unknown) {
      alert("Error uploading photos: " + (err instanceof Error ? err.message : "Network error"));
    } finally {
      setUploadingPhotos(false);
    }
  }

  async function handleDeletePhoto(index: number) {
    if (!activePhotoLead) return;
    const photo = activePhotoLead.photos?.[index];
    if (!photo) return;

    if (!confirm(`Are you sure you want to delete "${photo.name || "this photo"}"?`)) return;

    setDeletingPhotoIndex(index);
    try {
      const res = await fetch(`/api/admin/submissions/${activePhotoLead.id}/photos`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicId: photo.publicId, index }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.photos) {
          setActivePhotoLead((prev) =>
            prev ? { ...prev, photos: data.photos, photosCount: data.photos.length } : prev
          );
          setLeads((prev) =>
            prev.map((l) =>
              l.id === activePhotoLead.id
                ? { ...l, photos: data.photos, photosCount: data.photos.length }
                : l
            )
          );
        }
      } else {
        const err = await res.json().catch(() => null);
        alert(err?.error || "Failed to delete photo.");
      }
    } catch (err: any) {
      alert("Error deleting photo: " + (err?.message || "Network error"));
    } finally {
      setDeletingPhotoIndex(null);
    }
  }

  // Conversation Management
  async function updateConversation(id: string, update: { readIds: string[]; deletedLead?: boolean } | { message: CustomerMessage }) {
    const response = await fetch(`/api/admin/lead/${id}/messages`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(update),
    });
    if (!response.ok) throw new Error("Could not save the conversation update.");
  }

  async function openMessagesModal(lead: Lead, initialChannel: "email" | "sms" = "email") {
    try { lead = await loadLeadDetails(lead); }
    catch (error) { setError(error instanceof Error ? error.message : "Could not load the conversation."); return; }
    let currentLead = lead;

    // If there are any unread messages from customer, mark them read instantly
    const unreadIds = new Set(lead.messages?.filter(m => m.from === "customer" && m.read === false && !m.deletedAt &&
      (!lead.deletedAt || (!m.initial && (!m.channel || m.channel === "email")))).map(m => m.id));
    if (unreadIds.size) {
      const updatedMessages = lead.messages?.map(m =>
        unreadIds.has(m.id) ? { ...m, read: true } : m
      );

      currentLead = { ...lead, messages: updatedMessages, hasCustomerUnread: false };

      // Update backend silently
      if (lead.deletedAt) {
        try {
          await updateConversation(lead.id, { readIds: [...unreadIds], deletedLead: true });
          void loadData({ silent: true });
        } catch (error) {
          setError(error instanceof Error ? error.message : "Could not mark the conversation as read.");
          currentLead = lead;
        }
      } else {
        updateConversation(lead.id, { readIds: [...unreadIds] }).catch(console.error);
      }
    }

    if (!lead.deletedAt) setLeads(prev => prev.map(item => item.id === currentLead.id ? currentLead : item));
    setActiveMessageLead(currentLead);
    setIsConvScrolledUp(false);
    setConvFilter("all");
    setMessageChannel(initialChannel);
    setSelectedTemplateId("");
    setReplyToEmail(currentLead.email || "");
    setReplySubject(`Re: ${getLeadBrand(currentLead.leadBrand).name} Enquiry - ${currentLead.name || "Customer"}`);
    setReplyText("");
    const firstName = currentLead.name ? currentLead.name.trim().split(/\s+/)[0] : "there";
    setSmsText(`Hi ${firstName}, regarding your ${getLeadBrand(currentLead.leadBrand).name} service: `);
    setReplyAttachments([]);
    setMessagesModalOpen(true);
    setTimeout(() => {
      scrollToLatestMessage(false);
    }, 60);
  }

  // Read picked files into base64 so they can be posted as JSON and forwarded as
  // email attachments. Cap total size to keep the request (and the mailbox) sane.
  const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB total
  async function handleAttachReplyFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const existing = replyAttachments.reduce((n, a) => n + (a.size || 0), 0);
    let running = existing;
    const next: typeof replyAttachments = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (running + file.size > MAX_ATTACHMENT_BYTES) {
        alert(`"${file.name}" skipped — attachments must total under 10 MB.`);
        continue;
      }
      running += file.size;
      const content = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || "");
          // Strip the "data:*/*;base64," prefix to leave the raw base64 payload.
          resolve(result.includes(",") ? result.split(",")[1] : result);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      next.push({ name: file.name, content, contentType: file.type || undefined, size: file.size });
    }
    setReplyAttachments((prev) => [...prev, ...next]);
    if (replyFileRef.current) replyFileRef.current.value = "";
  }

  function removeReplyAttachment(index: number) {
    setReplyAttachments((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSelectEmailTemplate(templateId: string) {
    setSelectedTemplateId(templateId);
    if (!templateId) return;
    const template = emailTemplates.find((t) => t.id === templateId);
    if (!template || !activeMessageLead) return;

    const leadCtx = activeMessageLeadLive || activeMessageLead;
    const rendered = renderEmailTemplate(template, leadCtx);

    if (replyText.trim() && replyText.trim() !== "") {
      const confirmReplace = window.confirm("Replace your current email text with the selected template?");
      if (!confirmReplace) return;
    }

    setReplySubject(rendered.subject);
    setReplyText(rendered.body);
  }

  function handleOpenCreateTemplate() {
    setEditingTemplate(null);
    setFormCategory("General");
    setFormName("");
    setFormSubject("");
    setFormBody("");
    setFormDescription("");
    setTemplateInsertTarget("body");
    setTemplatePreviewMode(false);
    setSelectedTagCategory("All");
    setTemplateFormOpen(true);
  }

  function handleOpenEditTemplate(tmpl: EmailTemplate) {
    setEditingTemplate(tmpl);
    setFormCategory(tmpl.category || "General");
    setFormName(tmpl.name);
    setFormSubject(tmpl.subject);
    setFormBody(tmpl.body);
    setFormDescription(tmpl.description || "");
    setTemplateInsertTarget("body");
    setTemplatePreviewMode(false);
    setSelectedTagCategory("All");
    setTemplateFormOpen(true);
  }

  function handleInsertDynamicTag(tag: string) {
    const isSubject = templateInsertTarget === "subject";
    const el = isSubject ? templateSubjectRef.current : templateBodyRef.current;

    if (!el) {
      if (isSubject) {
        setFormSubject((prev) => (prev ? `${prev} ${tag}` : tag));
      } else {
        setFormBody((prev) => (prev ? `${prev} ${tag}` : tag));
      }
      return;
    }

    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const currentVal = el.value;

    const newVal = currentVal.substring(0, start) + tag + currentVal.substring(end);

    if (isSubject) {
      setFormSubject(newVal);
    } else {
      setFormBody(newVal);
    }

    // Set cursor position right after inserted tag and restore focus
    setTimeout(() => {
      if (el) {
        el.focus();
        const newPos = start + tag.length;
        el.setSelectionRange(newPos, newPos);
      }
    }, 15);
  }

  function applyTextFormatting(
    type: "bold" | "italic" | "underline" | "h2" | "h3" | "bullet" | "number" | "link" | "hr",
    target: "template" | "reply"
  ) {
    if (target === "reply") { replyBodyRef.current?.format(type); return; }
    const isTemplate = target === "template";
    const el = templateBodyRef.current;
    const currentVal = isTemplate ? formBody : replyText;
    const setter = isTemplate ? setFormBody : setReplyText;

    if (!el) {
      let insert = "";
      if (type === "bold") insert = "**bold text**";
      else if (type === "italic") insert = "*italic text*";
      else if (type === "underline") insert = "<u>underlined text</u>";
      else if (type === "h2") insert = "\n## Heading 2\n";
      else if (type === "h3") insert = "\n### Heading 3\n";
      else if (type === "bullet") insert = "\n• Bullet item\n";
      else if (type === "number") insert = "\n1. List item\n";
      else if (type === "link") insert = "[Link text](https://...)";
      else if (type === "hr") insert = "\n---\n";
      setter((prev) => (prev ? `${prev} ${insert}` : insert));
      return;
    }

    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const selected = currentVal.substring(start, end);

    const before = currentVal.substring(0, start);
    const after = currentVal.substring(end);
    let replacement = "";
    let newCursorStart = start;
    let newCursorEnd = end;

    switch (type) {
      case "bold": {
        const text = selected || "bold text";
        replacement = `**${text}**`;
        newCursorStart = start + 2;
        newCursorEnd = start + 2 + text.length;
        break;
      }
      case "italic": {
        const text = selected || "italic text";
        replacement = `*${text}*`;
        newCursorStart = start + 1;
        newCursorEnd = start + 1 + text.length;
        break;
      }
      case "underline": {
        const text = selected || "underlined text";
        replacement = `<u>${text}</u>`;
        newCursorStart = start + 3;
        newCursorEnd = start + 3 + text.length;
        break;
      }
      case "h2": {
        const text = selected || "Heading 2";
        const prefix = before.length > 0 && !before.endsWith("\n") ? "\n\n" : "";
        const suffix = after.length > 0 && !after.startsWith("\n") ? "\n" : "";
        replacement = `${prefix}## ${text}${suffix}`;
        newCursorStart = start + prefix.length + 3;
        newCursorEnd = newCursorStart + text.length;
        break;
      }
      case "h3": {
        const text = selected || "Heading 3";
        const prefix = before.length > 0 && !before.endsWith("\n") ? "\n\n" : "";
        const suffix = after.length > 0 && !after.startsWith("\n") ? "\n" : "";
        replacement = `${prefix}### ${text}${suffix}`;
        newCursorStart = start + prefix.length + 4;
        newCursorEnd = newCursorStart + text.length;
        break;
      }
      case "bullet": {
        if (selected) {
          const lines = selected.split("\n").map((l) => (/^(?:•|-|\*)\s+/.test(l.trim()) ? l : `• ${l}`));
          replacement = lines.join("\n");
          newCursorStart = start;
          newCursorEnd = start + replacement.length;
        } else {
          const prefix = before.length > 0 && !before.endsWith("\n") ? "\n" : "";
          replacement = `${prefix}• `;
          newCursorStart = start + replacement.length;
          newCursorEnd = newCursorStart;
        }
        break;
      }
      case "number": {
        if (selected) {
          const lines = selected.split("\n").map((l, idx) => (/^\d+\.\s+/.test(l.trim()) ? l : `${idx + 1}. ${l}`));
          replacement = lines.join("\n");
          newCursorStart = start;
          newCursorEnd = start + replacement.length;
        } else {
          const prefix = before.length > 0 && !before.endsWith("\n") ? "\n" : "";
          replacement = `${prefix}1. `;
          newCursorStart = start + replacement.length;
          newCursorEnd = newCursorStart;
        }
        break;
      }
      case "link": {
        const text = selected || "Link text";
        replacement = `[${text}](https://...)`;
        newCursorStart = start + text.length + 3;
        newCursorEnd = start + replacement.length - 1;
        break;
      }
      case "hr": {
        const prefix = before.length > 0 && !before.endsWith("\n") ? "\n\n" : "\n";
        const suffix = after.length > 0 && !after.startsWith("\n") ? "\n\n" : "\n";
        replacement = `${prefix}---${suffix}`;
        newCursorStart = start + replacement.length;
        newCursorEnd = newCursorStart;
        break;
      }
    }

    const newVal = before + replacement + after;
    setter(newVal);

    setTimeout(() => {
      if (el) {
        el.focus();
        el.setSelectionRange(newCursorStart, newCursorEnd);
      }
    }, 15);
  }

  async function handleSaveTemplate() {
    if (!formName.trim()) {
      alert("Please enter a template name.");
      return;
    }
    if (!formBody.trim()) {
      alert("Please enter the email body text.");
      return;
    }

    setSavingTemplate(true);
    const tmpl: EmailTemplate = {
      id: editingTemplate ? editingTemplate.id : `tmpl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      category: formCategory.trim() || "General",
      name: formName.trim(),
      description: formDescription.trim(),
      subject: formSubject.trim() || "Re: Groutix Enquiry",
      body: formBody.trim(),
    };

    try {
      const res = await fetch("/api/admin/email-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tmpl),
      });
      if (!res.ok) throw new Error("Failed to save template");

      setEmailTemplates((prev) => {
        const exists = prev.some((t) => t.id === tmpl.id);
        const updated = exists ? prev.map((t) => (t.id === tmpl.id ? tmpl : t)) : [...prev, tmpl];
        if (typeof window !== "undefined") {
          localStorage.setItem("gx_email_templates", JSON.stringify(updated));
        }
        return updated;
      });

      setTemplateFormOpen(false);
      setEditingTemplate(null);
    } catch (err) {
      console.error(err);
      alert("Could not save to server. Saved locally.");
      setEmailTemplates((prev) => {
        const exists = prev.some((t) => t.id === tmpl.id);
        const updated = exists ? prev.map((t) => (t.id === tmpl.id ? tmpl : t)) : [...prev, tmpl];
        if (typeof window !== "undefined") {
          localStorage.setItem("gx_email_templates", JSON.stringify(updated));
        }
        return updated;
      });
      setTemplateFormOpen(false);
      setEditingTemplate(null);
    } finally {
      setSavingTemplate(false);
    }
  }

  async function handleDeleteTemplate(id: string) {
    const tmpl = emailTemplates.find((t) => t.id === id);
    if (!window.confirm(`Are you sure you want to delete the template "${tmpl?.name || id}"?`)) return;

    try {
      await fetch(`/api/admin/email-templates?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    } catch (err) {
      console.error(err);
    }

    setEmailTemplates((prev) => {
      const updated = prev.filter((t) => t.id !== id);
      if (typeof window !== "undefined") {
        localStorage.setItem("gx_email_templates", JSON.stringify(updated));
      }
      return updated;
    });

    if (selectedTemplateId === id) {
      setSelectedTemplateId("");
    }
  }

  async function handleResetTemplates() {
    if (!window.confirm("Reset all templates back to standard Groutix defaults? Any custom templates will be removed.")) return;
    try {
      const res = await fetch("/api/admin/email-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.templates)) {
          setEmailTemplates(data.templates);
          if (typeof window !== "undefined") {
            localStorage.setItem("gx_email_templates", JSON.stringify(data.templates));
          }
          return;
        }
      }
    } catch (err) {
      console.error(err);
    }
    // Fallback reset
    setEmailTemplates(EMAIL_TEMPLATES);
    if (typeof window !== "undefined") {
      localStorage.setItem("gx_email_templates", JSON.stringify(EMAIL_TEMPLATES));
    }
  }

  function handleInsertVariable(variableName: string) {
    if (!activeMessageLead) return;
    const leadCtx = activeMessageLeadLive || activeMessageLead;
    let val = "";
    switch (variableName) {
      case "name":
        val = leadCtx.name?.trim() || "Customer";
        break;
      case "firstName":
        val = leadCtx.name?.trim().split(/\s+/)[0] || "there";
        break;
      case "service":
        val = leadCtx.service?.trim() || "tiling & grouting service";
        break;
      case "address":
        val = leadCtx.address?.trim() || [leadCtx.city, leadCtx.state].filter(Boolean).join(", ") || "your property";
        break;
      case "phone":
        val = leadCtx.phone || "";
        break;
      case "quoteAmount":
        val = leadCtx.quoteAmount ? `$${Number(leadCtx.quoteAmount).toFixed(2)}` : "";
        break;
      case "technician":
        val = leadCtx.technician || leadCtx.assigned || "our specialist";
        break;
      default:
        val = "";
    }
    if (!val) return;
    setReplyText((prev) => (prev ? `${prev} ${val}` : val));
  }

  function handleOpenMailApp() {
    if (!activeMessageLead) return;
    let recipient: string;
    try { recipient = conversationRecipient(replyToEmail); }
    catch (error) { alert((error as Error).message); return; }
    const subj = encodeURIComponent(replySubject.trim() || `Re: ${messageBrand.name} Enquiry - ${activeMessageLead.name || "Customer"}`);
    const body = encodeURIComponent(replyText.trim());
    window.location.href = `mailto:${encodeURIComponent(recipient)}?subject=${subj}&body=${body}`;
  }

  async function handleSendReply() {
    if (!activeMessageLead) return;
    if (!replyText.trim() && replyAttachments.length === 0) return;

    try { conversationRecipient(replyToEmail); }
    catch (error) { alert((error as Error).message); return; }

    setSendingReply(true);
    try {
      const res = await fetch(`/api/admin/lead/${activeMessageLead.id}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toEmail: replyToEmail.trim(),
          subject: replySubject.trim() || `Re: ${messageBrand.name} Enquiry - ${activeMessageLead.name || "Customer"}`,
          text: replyText.trim(),
          attachments: replyAttachments,
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send email");
      const currentMsgs = getConversation(activeMessageLead);
      const updated = [...currentMsgs, data.message];

      setActiveMessageLead((prev) => (prev ? { ...prev, messages: updated } : prev));
      setLeads((prev) => prev.map(l => l.id === activeMessageLead.id ? { ...l, messages: updated } : l));
      setReplyText("");
      setSelectedTemplateId("");
      setReplyAttachments([]);
      setTimeout(() => {
        scrollToLatestMessage(true);
      }, 60);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to send email reply.");
      console.error(err);
    } finally {
      setSendingReply(false);
    }
  }

  async function handleSendSmsReply() {
    if (!activeMessageLead) return;
    if (!smsText.trim()) return;

    if (!activeMessageLead.phone) {
      setEtaToast({ leadId: activeMessageLead.id, msg: "No phone number on file for this customer." });
      setTimeout(() => setEtaToast(null), 4000);
      return;
    }

    setSendingSms(true);
    try {
      const res = await fetch(`/api/admin/lead/${activeMessageLead.id}/sms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: smsText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEtaToast({ leadId: activeMessageLead.id, msg: data.error || "Failed to send SMS." });
        setTimeout(() => setEtaToast(null), 8000);
        return;
      }

      const currentMsgs = getConversation(activeMessageLead);
      const updated = [...currentMsgs, data.message];

      setActiveMessageLead((prev) => (prev ? { ...prev, messages: updated } : prev));
      setLeads((prev) => prev.map((l) => (l.id === activeMessageLead.id ? { ...l, messages: updated } : l)));
      setSmsText("");
      setEtaToast({ leadId: activeMessageLead.id, msg: "SMS sent." });
      setTimeout(() => setEtaToast(null), 3000);
      setTimeout(() => {
        scrollToLatestMessage(true);
      }, 60);
    } catch (err) {
      console.error(err);
      setEtaToast({ leadId: activeMessageLead.id, msg: "Failed to send SMS. Check server logs." });
      setTimeout(() => setEtaToast(null), 8000);
    } finally {
      setSendingSms(false);
    }
  }

  async function handleInsertSmsBookingLink(type: "inspection" | "job") {
    const lead = activeMessageLeadLive || activeMessageLead;
    if (!lead?.id) return;

    try {
      const res = await fetch(`/api/admin/booking-link/${lead.id}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Could not load booking links");
      const data = await res.json();
      const url = type === "job" ? data.jobSmsUrl || data.jobUrl : data.inspectionSmsUrl || data.inspectionUrl;
      if (!url) throw new Error("No booking URL available");
      setSmsText((prev) => {
        const trimmed = prev.trimEnd();
        return trimmed ? `${trimmed} ${url}` : url;
      });
    } catch (err) {
      console.error(err);
      alert("Could not load the booking link for SMS.");
    }
  }

  async function handleSendWhatsAppMessage() {
    const lead = activeMessageLeadLive || activeMessageLead;
    if (!lead) return;
    const phone = lead.phone;
    if (!phone) {
      setEtaToast({ leadId: lead.id, msg: "No phone number on file for this customer." });
      setTimeout(() => setEtaToast(null), 4000);
      return;
    }
    const text = smsText.trim();
    if (!text) {
      setEtaToast({ leadId: lead.id, msg: "Please type a message before sending." });
      setTimeout(() => setEtaToast(null), 4000);
      return;
    }
    const waUrl = getWhatsAppLink(phone, text);
    window.open(waUrl, "_blank", "noopener,noreferrer");

    // Also record it in the customer conversation thread so history is kept
    const currentMsgs = getConversation(lead);
    const newMsg: CustomerMessage = {
      id: `out_wa_${Date.now()}`,
      from: "groutix",
      channel: "sms",
      text: `[WhatsApp] ${text}`,
      time: new Date().toISOString()
    };
    const updated = [...currentMsgs, newMsg];
    try { await updateConversation(lead.id, { message: newMsg }); }
    catch (error) { console.error(error); alert("WhatsApp opened, but the message could not be saved to history."); return; }
    setActiveMessageLead((prev) => (prev ? { ...prev, messages: updated } : prev));
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, messages: updated } : l)));
    setSmsText("");
    setEtaToast({ leadId: lead.id, msg: "Opened in WhatsApp & saved to history." });
    setTimeout(() => setEtaToast(null), 4000);
  }

  async function handleAddCustomerDemoReply() {
    if (!activeMessageLead) return;
    const text = prompt("Enter message received from customer:");
    if (!text || !text.trim()) return;
    const currentMsgs = getConversation(activeMessageLead);
    const newMsg: CustomerMessage = {
      id: `msg_${Date.now()}`,
      from: "customer",
      channel: "email",
      text: text.trim(),
      time: new Date().toISOString()
    };
    const updated = [...currentMsgs, newMsg];
    try { await updateConversation(activeMessageLead.id, { message: newMsg }); }
    catch (error) { console.error(error); alert("Could not save the customer reply."); return; }
    setActiveMessageLead((prev) => (prev ? { ...prev, messages: updated } : prev));
    setLeads((prev) => prev.map((l) => (l.id === activeMessageLead.id ? { ...l, messages: updated } : l)));
    setTimeout(() => {
      scrollToLatestMessage(true);
    }, 60);
  }

  // GPS Check-in
  function openGpsModal(lead: Lead) {
    setActiveGpsLead(lead);
    setGpsStatusMessage("");
    setGpsModalOpen(true);
  }

  async function handleCaptureGps(customGps?: GpsCheckin) {
    if (!activeGpsLead) return;

    if (customGps && customGps.lat && customGps.lng) {
      await updateLeadField(activeGpsLead.id, { gps: customGps });
      setActiveGpsLead((prev) => (prev ? { ...prev, gps: customGps } : prev));
      setGpsStatusMessage("Real-time GPS Check-in recorded & synced.");
      return;
    }

    if (liveGpsCoords && liveGpsCoords.lat && liveGpsCoords.lng) {
      const gps: GpsCheckin = {
        lat: liveGpsCoords.lat,
        lng: liveGpsCoords.lng,
        accuracy: liveGpsCoords.accuracy,
        time: liveGpsCoords.time || new Date().toISOString(),
      };
      await updateLeadField(activeGpsLead.id, { gps });
      setActiveGpsLead((prev) => (prev ? { ...prev, gps } : prev));
      setGpsStatusMessage("Live GPS Check-in recorded from active stream.");
      return;
    }

    if (!navigator.geolocation) {
      alert("Geolocation is not supported in this browser.");
      return;
    }
    setGpsStatusMessage("Acquiring current GPS location...");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const gps: GpsCheckin = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          time: new Date().toISOString()
        };
        await updateLeadField(activeGpsLead.id, { gps });
        setActiveGpsLead((prev) => (prev ? { ...prev, gps } : prev));
        setGpsStatusMessage("GPS Check-in recorded successfully.");
      },
      (err) => {
        setGpsStatusMessage(`GPS error: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  // Warranty Card Logic
  function openWarrantyModal(lead: Lead) {
    if (lead.leadBrand === "groutncaulk") {
      alert("Grout & Caulk warranty terms and certificate template are required.");
      return;
    }
    setActiveWarrantyLead(lead);
    const today = new Date().toISOString().slice(0, 10);
    const exp = new Date();
    exp.setFullYear(exp.getFullYear() + 10);
    const expiryStr = exp.toISOString().slice(0, 10);

    const isProvided = lead.warrantyProvided !== false && lead.warranty?.provided !== false;
    setWarrantyProvided(isProvided);
    setWarrantyJobNo(lead.jobNo || lead.warranty?.jobNo || `Job No-${lead.id.slice(-6).toUpperCase()}`);
    setWarrantyCompletion(lead.warranty?.completionDate || today);
    setWarrantyExpiry(lead.warranty?.expiryDate || expiryStr);
    setWarrantyCustomer(lead.warranty?.customerName || lead.name || "");
    setWarrantyAddress(lead.warranty?.address || lead.address || "");
    setWarrantyAuthorised(lead.warranty?.authorisedBy || "GROUTIX PTY LTD");
    setWarrantyIssued(lead.warranty?.dateIssued || today);
    setWarrantyTab("page1");
    setWarrantyModalOpen(true);
  }

  useEffect(() => {
    if (!warrantyModalOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Certificate uses the approved 1536 x 1024 artwork; terms retain their size.
    const W = canvas.width;
    const H = canvas.height;

    // Decorative corner waves helper — called per-page as needed
    const drawCornerSwooshes = () => {
      // Top-right swooshes
      ctx.save();
      ctx.beginPath();
      ctx.arc(W + 50, -30, 230, 0, Math.PI * 2);
      ctx.strokeStyle = "#00a8cc";
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W + 50, -30, 200, 0, Math.PI * 2);
      ctx.fillStyle = "#071c4d";
      ctx.fill();
      ctx.restore();

      // Bottom-left swooshes
      ctx.save();
      ctx.beginPath();
      ctx.arc(-50, H + 30, 230, 0, Math.PI * 2);
      ctx.strokeStyle = "#00a8cc";
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-50, H + 30, 200, 0, Math.PI * 2);
      ctx.fillStyle = "#071c4d";
      ctx.fill();
      ctx.restore();
    };

    // NOTE: Each page branch draws its own background + swooshes independently
    //       so that Page 1 (landscape card) and Page 2 (portrait terms) can
    //       have different canvas sizes in future without conflict.


    // Helper text wrapper
    function wrapText(
      text: string,
      x: number,
      y: number,
      maxWidth: number,
      lineHeight: number
    ): number {
      const words = text.split(" ");
      let line = "";
      let curY = y;
      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + " ";
        const metrics = ctx!.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
          ctx!.fillText(line, x, curY);
          line = words[n] + " ";
          curY += lineHeight;
        } else {
          line = testLine;
        }
      }
      ctx!.fillText(line, x, curY);
      return curY + lineHeight;
    }

    // Shared: draw the real Groutix logo (falls back to text only if unavailable)
    const drawLogo = (x: number, y: number, targetH: number) => {
      if (warrantyLogo && warrantyLogo.naturalWidth) {
        const w = (warrantyLogo.naturalWidth / warrantyLogo.naturalHeight) * targetH;
        ctx!.drawImage(warrantyLogo, x, y, w, targetH);
      } else {
        ctx!.fillStyle = "#071c4d";
        ctx!.font = "bold 40px Arial, sans-serif";
        ctx!.fillText("GROUTIX", x, y + targetH * 0.78);
      }
    };

    // Shared: navy footer banner with contact badges + optional page label
    const drawWarrantyFooter = (pageLabel?: string) => {
      const fY = H - 70;
      ctx!.fillStyle = "#071c4d";
      ctx!.fillRect(0, fY, W, 70);
      const cy = fY + 35;
      const badge = (cx: number, icon: string) => {
        ctx!.beginPath();
        ctx!.arc(cx, cy, 13, 0, Math.PI * 2);
        ctx!.fillStyle = "#00a8cc";
        ctx!.fill();
        ctx!.fillStyle = "#ffffff";
        ctx!.font = "bold 13px Arial, sans-serif";
        ctx!.textAlign = "center";
        ctx!.fillText(icon, cx, cy + 5);
        ctx!.textAlign = "left";
      };
      ctx!.textBaseline = "middle";
      badge(78, "P");
      ctx!.fillStyle = "#ffffff";
      ctx!.font = "bold 16px Arial, sans-serif";
      ctx!.fillText("(03) 7023 8094", 100, cy);
      ctx!.fillStyle = "#3f5f9a";
      ctx!.font = "16px Arial, sans-serif";
      ctx!.fillText("|", 300, cy);
      badge(330, "@");
      ctx!.fillStyle = "#ffffff";
      ctx!.font = "bold 16px Arial, sans-serif";
      ctx!.fillText("info@groutix.com", 352, cy);
      ctx!.fillStyle = "#3f5f9a";
      ctx!.font = "16px Arial, sans-serif";
      ctx!.fillText("|", 610, cy);
      badge(640, "W");
      ctx!.fillStyle = "#ffffff";
      ctx!.font = "bold 16px Arial, sans-serif";
      ctx!.fillText("www.groutix.com", 662, cy);
      if (pageLabel) {
        ctx!.textAlign = "right";
        ctx!.fillStyle = "#9cc3f0";
        ctx!.font = "13px Arial, sans-serif";
        ctx!.fillText(pageLabel, W - 60, cy);
        ctx!.textAlign = "left";
      }
      ctx!.textBaseline = "alphabetic";
    };

    if (warrantyTab === "page1") {
      if (!warrantyTemplate) return;
      drawWarrantyCertificate(ctx, warrantyTemplate, {
        jobNo: warrantyJobNo,
        completionDate: fmtDateOnly(warrantyCompletion),
        expiryDate: fmtDateOnly(warrantyExpiry),
        customerName: warrantyCustomer,
        address: warrantyAddress,
        authorisedBy: warrantyAuthorised,
        dateIssued: fmtDateOnly(warrantyIssued),
      });

    } else {
      // ==========================================
      // PAGE 2: TERMS & CONDITIONS
      // ==========================================

      // Page 2 draws its own background + swooshes (shared pre-branch code was removed)
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
      drawCornerSwooshes();

      // 1. Header: logo left, TERMS & CONDITIONS pill right + subtitle
      drawLogo(60, 40, 66);


      const pillW = 320;
      const pillH = 44;
      const pillX = W - 60 - pillW;
      const pillY = 46;
      ctx.save();
      ctx.fillStyle = "#071c4d";
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 8);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TERMS & CONDITIONS", pillX + pillW / 2, pillY + 29);
      ctx.textAlign = "left";
      ctx.restore();

      ctx.fillStyle = "#071c4d";
      ctx.font = "bold 13px Arial, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("10-YEAR FULL SHOWER RE-GROUT WARRANTY", W - 60, pillY + pillH + 22);
      ctx.textAlign = "left";

      // Divider
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(60, 150);
      ctx.lineTo(W - 60, 150);
      ctx.stroke();

      // Two-column layout
      const c1X = 60;
      const colGap = 40;
      const colW = (W - 120 - colGap) / 2;
      const c2X = c1X + colW + colGap;

      // Section banner helper
      const banner = (title: string, x: number, y: number) => {
        ctx!.save();
        ctx!.fillStyle = "#e8f4fc";
        ctx!.beginPath();
        ctx!.roundRect(x, y, colW, 30, 6);
        ctx!.fill();
        ctx!.fillStyle = "#071c4d";
        ctx!.font = "bold 14px Arial, sans-serif";
        ctx!.fillText(title, x + 12, y + 20);
        ctx!.restore();
        return y + 42;
      };

      // Paragraph flow helper (returns next y)
      const para = (
        text: string,
        x: number,
        y: number,
        opts?: { color?: string; indent?: number }
      ) => {
        const indent = opts?.indent || 0;
        ctx!.fillStyle = opts?.color || "#334155";
        ctx!.font = "11px Arial, sans-serif";
        const ny = wrapText(text, x + indent, y, colW - indent, 15);
        return ny + 3;
      };

      // ---- COLUMN 1 ----
      let y1 = 175;
      y1 = banner("1. Service Warranty", c1X, y1);
      y1 = para(
        "1.1 Groutix warrants that, subject to the terms and conditions of this warranty, for a period of 10 years from the date of supply of the Service to the party who purchased the Service from Groutix:",
        c1X,
        y1,
        { color: "#1e293b" }
      );
      y1 = para("(1) The grout applied to the tiled surface or tile installation during the Service will stay waterproof.", c1X, y1, { indent: 14 });
      y1 = para("(2) If the grout applied to the tiled surface or tile installation during the Service does not stay waterproof, it will at Groutix's election, be replaced or repaired without cost to you or you will be refunded the price you paid for the Service.", c1X, y1, { indent: 14 });

      y1 += 8;
      y1 = banner("2. Exclusions and limitations", c1X, y1);
      y1 = para("2.1 This warranty is not transferable to any subsequent owner of your property.", c1X, y1);
      y1 = para("2.2 This warranty will be void where:", c1X, y1);
      y1 = para("(1) The tiled surface or tile installation has been subjected to misuse, negligence or accident by you or any third party; or", c1X, y1, { indent: 14 });
      y1 = para("(2) The tiled surface or tile installation has been modified, repaired or altered by you or any third party; or", c1X, y1, { indent: 14 });
      y1 = para("(3) The tiled surface or tile installation is affixed to a building which has experienced structural movement and/or defects and/or cracking; or", c1X, y1, { indent: 14 });
      y1 = para("(4) You have not followed the after-care and maintenance instructions we provided to you.", c1X, y1, { indent: 14 });
      y1 = para("2.3 This warranty does not apply to a partial shower re-grout service. It applies only to a full shower re-grout service.", c1X, y1);
      y1 = para("2.4 This warranty applies only to grouting services and where grout has been applied. It does not apply to silicone and where silicone has been applied.", c1X, y1);
      y1 = para("2.5 This warranty only applies if the grout applied to the tiled surface or tile installation during the Service is no longer waterproof. It does not apply to shower leaks or mould.", c1X, y1);

      // ---- COLUMN 2 ----
      let y2 = 175;
      y2 = para("2.6 Groutix will not be liable under this warranty for any damages, losses, costs or expenses including, without limitation, loss of market, loss of profit, loss of production or for any financial or economic loss including indirect or consequential loss or damage which may be suffered by you or by any third party arising out of or in any way connected with failure of the Service or any defect in materials and workmanship except as provided by this warranty.", c2X, y2);
      y2 = para("2.7 The obligations of Groutix under this warranty will be limited to one of the following at the election of Groutix:", c2X, y2);
      y2 = para("(1) Repair of the tiled surface or tile installation the subject of the Service; or", c2X, y2, { indent: 14 });
      y2 = para("(2) Provision of a replacement Service or, where this is not possible for any reason, the provision of an equivalent service or product; or", c2X, y2, { indent: 14 });
      y2 = para("(3) A refund of the price you paid for the Service.", c2X, y2, { indent: 14 });
      y2 = para("2.8 Notwithstanding any other provision of this warranty, Groutix's liability arising from, under or in connection with this warranty will be limited to the full replacement value of the Service.", c2X, y2);
      y2 = para("2.9 Whilst Groutix will endeavor to ensure that the color and texture of the grout and any other materials used in any repair or replacement will match any existing grout and other relevant materials, it does not warrant that they will be an exact match and will not be liable if they are not an exact match.", c2X, y2);
      y2 = para("2.10 You acknowledge that Groutix is not the manufacturer of the materials used to provide the Service. To the extent permitted by law, Groutix shall not be liable as the manufacturer of the materials used to provide the Service.", c2X, y2);
      y2 = para("2.11 This warranty is only valid and enforceable in Australia.", c2X, y2);

      y2 += 8;
      y2 = banner("3. How to claim", c2X, y2);
      y2 = para(
        "3.1 Upon discovery of any evidence that the grout applied to the tiled surface or tile installation during the Service is no longer waterproof and to make a claim under this warranty, you must promptly contact Groutix by email at info@groutix.com. You must provide a copy of your invoice and proof of payment for the Service, and photographs of the relevant surface or installation.",
        c2X,
        y2,
        { color: "#1e293b" }
      );

      // Bottom footer banner
      drawWarrantyFooter("Page 2 of 2");
    }
  }, [
    warrantyModalOpen,
    warrantyTab,
    warrantyJobNo,
    warrantyCustomer,
    warrantyAddress,
    warrantyCompletion,
    warrantyExpiry,
    warrantyAuthorised,
    warrantyIssued,
    warrantyLogo,
    warrantyTemplate
  ]);

  function downloadWarrantyCard() {
    if (!canvasRef.current || !activeWarrantyLead || (warrantyTab === "page1" && !warrantyTemplate)) return;
    const link = document.createElement("a");
    const suffix = warrantyTab === "page1" ? "Certificate" : "Terms";
    link.download = `Groutix_Warranty_${(activeWarrantyLead.name || "Customer").replace(/[^a-zA-Z0-9]/g, "_")}_${suffix}.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
  }

  // Server-side send: emails the warranty card, mints a warranty number, and
  // sets status to Warranty Sent automatically.
  async function handleSendWarranty() {
    if (!activeWarrantyLead || (warrantyTab === "page1" && !warrantyTemplate)) return;
    if (!activeWarrantyLead.email) return alert("No email address saved for this customer.");
    const imageDataUrl = canvasRef.current?.toDataURL("image/png");
    try {
      const res = await fetch("/api/admin/warranty/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeWarrantyLead.id,
          imageDataUrl,
          warranty: {
            jobNo: warrantyJobNo,
            completionDate: warrantyCompletion,
            expiryDate: warrantyExpiry,
            customerName: warrantyCustomer,
            address: warrantyAddress,
            authorisedBy: warrantyAuthorised,
            dateIssued: warrantyIssued,
            provided: true,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return alert(data.error || "Could not send the warranty.");
      if (data.item) {
        ++leadReadVersion.current;
        setStatusFilter(filter => statusFilterAfterChange(filter, leads.find(item => item.id === data.item.id)?.status, data.item.status));
        publishCrmChange(data.item);
      }
      alert(`Warranty ${data.warrantyNo} emailed to ${activeWarrantyLead.email}.`);
      setWarrantyModalOpen(false);
      loadData();
    } catch {
      alert("Network error while sending the warranty.");
    }
  }

  // Invoice Logic
  async function refreshCustomerInvoices(lead: Lead, version: number) {
    setInvoiceListBusy(true);
    try {
      const response = await fetch(`/api/admin/invoice/customer/${encodeURIComponent(lead.id)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load customer invoices.");
      if (version !== invoiceLoadVersion.current) return;
      setCustomerInvoices(data.invoices);
      setLeads(current => current.map(item => item.id === lead.id ? {
        ...item, customerInvoiceSyncedCount: data.invoices.filter((invoice: Lead) => Boolean(invoice.qboInvoiceId)).length,
      } : item));
      setInvoiceQuotes(data.quotes);
      if (!lead.invoiceNumber && data.invoices.length) selectInvoice(data.invoices[0]);
    } catch (error) {
      if (version === invoiceLoadVersion.current) setInvoiceSaveError(error instanceof Error ? error.message : "Could not load invoices.");
    } finally { if (version === invoiceLoadVersion.current) setInvoiceListBusy(false); }
  }
  async function openInvoiceModal(lead: Lead) {
    const version = ++invoiceLoadVersion.current;
    if (lead.dashboardSummary) {
      try {
        lead = await loadLeadDetails(lead);
        if (version !== invoiceLoadVersion.current) return;
      } catch (error) {
        if (version === invoiceLoadVersion.current) setError(error instanceof Error ? error.message : "Could not load invoice details.");
        return;
      }
    }
    setInvoiceCustomer(lead);
    setCustomerInvoices(lead.invoiceNumber ? [lead] : []);
    setInvoiceQuotes([]);
    selectInvoice(lead);
    void refreshCustomerInvoices(lead, version);
  }
  async function createInvoiceForQuote(quoteId: string) {
    if (!invoiceCustomer || invoiceListBusy || savingInvoice || sendingInvoice) return;
    setInvoiceListBusy(true);
    setInvoiceSaveError("");
    try {
      const response = await fetch(`/api/admin/invoice/customer/${encodeURIComponent(invoiceCustomer.id)}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quoteId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create invoice.");
      setCustomerInvoices(current => [...current.filter(item => item.id !== data.item.id), data.item]);
      selectInvoice(data.item);
      void loadData();
    } catch (error) { setInvoiceSaveError(error instanceof Error ? error.message : "Could not create invoice."); }
    finally { setInvoiceListBusy(false); }
  }
  async function deleteInvoiceDraft(invoice: Lead) {
    if (!invoiceCustomer || invoiceListBusy || invoiceSaveInFlight.current || savingInvoice || sendingInvoice) return;
    if (!window.confirm(`Delete draft ${invoice.invoiceNumber}${invoice.sourceQuoteNumber ? ` for quote ${invoice.sourceQuoteNumber}` : ""}? The accepted quote will remain available.`)) return;
    const customerId = invoiceCustomer.id;
    const version = ++invoiceLoadVersion.current;
    setInvoiceListBusy(true);
    setInvoiceSaveError("");
    try {
      const response = await fetch(`/api/admin/invoice/customer/${encodeURIComponent(customerId)}`, {
        method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ invoiceId: invoice.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete invoice draft.");
      if (data.customer) {
        ++leadReadVersion.current;
        setLeads(current => current.map(item => item.id === customerId ? { ...item, ...data.customer } : item));
        publishCrmChange(data.customer);
      }
      notifyInvoiceDeliveryChanged(customerId);
      if (version !== invoiceLoadVersion.current) return;
      setCustomerInvoices(data.invoices || []);
      if (data.customer) setInvoiceCustomer(data.customer);
      if (activeInvoiceLead?.id === invoice.id) selectInvoice(data.invoices?.[0] || data.customer || invoiceCustomer);
    } catch (error) {
      if (version === invoiceLoadVersion.current) setInvoiceSaveError(error instanceof Error ? error.message : "Could not delete invoice draft.");
    } finally {
      if (version === invoiceLoadVersion.current) setInvoiceListBusy(false);
    }
  }
  function selectInvoice(lead: Lead) {
    setActiveInvoiceLead(lead);
    const draft = invoiceDraftForLead(lead);
    setInvoiceService(draft.service);
    setInvoiceDescription(draft.description);
    setInvoicePrice(draft.basePrice);
    setInvoiceExtraWorkTitle(draft.extraWorkTitle || "Additional Work");
    setInvoiceExtraWork(draft.extraWork);
    setInvoiceExtraCharge(draft.extraCharge);
    setInvoiceGst(draft.gst);
    setInvoiceStatus(lead.invoiceStatus || (lead.status === "Payment Received" ? "Paid" : "Unpaid"));
    setInvoiceSaveError("");
    setInvoiceBankName(draft.bankName);
    setInvoiceAccountName(draft.accountName);
    setInvoiceAccountNumber(draft.accountNumber);
    setInvoiceBsb(draft.bsb);
    setInvoiceDueDate(draft.dueDate);
    if (!lead.invoiceDraft && lead.leadBrand !== "groutncaulk") {
      try {
        setInvoiceBankName(localStorage.getItem("groutix_inv_bank") || draft.bankName);
        setInvoiceAccountName(localStorage.getItem("groutix_inv_acc_name") || draft.accountName);
        setInvoiceAccountNumber(resolveInvoiceAccountNumber(localStorage.getItem("groutix_inv_acc_num")));
        setInvoiceBsb(localStorage.getItem("groutix_inv_bsb") || draft.bsb);
        setInvoiceDueDate(localStorage.getItem("groutix_inv_due_date") || draft.dueDate);
      } catch { }
    }
    setInvoiceModalOpen(true);
  }

  function currentInvoiceInput() {
    const extra = Number(invoiceExtraCharge) || 0;
    return { id: activeInvoiceLead?.id, service: invoiceService, description: invoiceDescription,
      extraWorkTitle: invoiceExtraWorkTitle || "Additional Work",
      extraWork: invoiceExtraWork, extraCharge: extra, price: invoicePrice + extra,
      gst: invoiceGst, status: invoiceStatus, bankName: invoiceBankName, accountName: invoiceAccountName,
      accountNumber: invoiceAccountNumber, bsb: invoiceBsb, dueDate: invoiceDueDate };
  }

  async function handleSaveInvoice() {
    if (!activeInvoiceLead || invoiceSaveInFlight.current || sendingInvoice) return;
    invoiceSaveInFlight.current = true;
    setSavingInvoice(true);
    setInvoiceSaveError("");
    try {
      const response = await fetch("/api/admin/invoice/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(currentInvoiceInput()) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Could not save the invoice. Please try again.");
      const customer = result.customer || (!result.item.invoiceParentId ? result.item : undefined);
      if (customer) {
        ++leadReadVersion.current;
        setStatusFilter(filter => statusFilterAfterChange(filter, leads.find(lead => lead.id === customer.id)?.status, customer.status));
        setLeads(prev => prev.map(lead => lead.id === customer.id ? { ...lead, ...customer } : lead));
        publishCrmChange(customer);
      }
      setCustomerInvoices(current => [...current.filter(item => item.id !== result.item.id), result.item]);
      setActiveInvoiceLead(prev => prev ? { ...prev, ...result.item } : prev);
      setInvoiceStatus(result.item.invoiceStatus || "Unpaid");
      if (activeInvoiceLead.invoiceParentId) void loadData();
    } catch (error) {
      setInvoiceSaveError(error instanceof Error ? error.message : "Could not save the invoice. Please try again.");
    } finally {
      invoiceSaveInFlight.current = false;
      setSavingInvoice(false);
    }
  }

  // Server-side send: emails a branded invoice (with PDF) to the customer, and
  // if marked Paid moves the lead to "Payment Received" automatically.
  async function handleSendInvoice() {
    if (!activeInvoiceLead || invoiceSaveInFlight.current || sendingInvoice) return;
    if (!activeInvoiceLead.email) {
      alert("No email address saved for this customer.");
      return;
    }
    setSendingInvoice(true);
    try {
      const res = await fetch("/api/admin/invoice/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentInvoiceInput()),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.error || "Could not send the invoice.");
        return;
      }
      const customer = data.customer || (data.item && !data.item.invoiceParentId ? data.item : undefined);
      if (customer) {
        ++leadReadVersion.current;
        setStatusFilter(filter => statusFilterAfterChange(filter, leads.find(item => item.id === customer.id)?.status, customer.status));
        setLeads(prev => prev.map(lead => lead.id === customer.id ? { ...lead, ...customer } : lead));
        publishCrmChange(customer);
      }
      notifyInvoiceDeliveryChanged(activeInvoiceLead.invoiceParentId || activeInvoiceLead.id);
      alert(`Invoice ${data.invoiceNumber} emailed to ${activeInvoiceLead.email}.`);
      setInvoiceModalOpen(false);
      loadData();
    } catch {
      alert("Network error while sending the invoice.");
    } finally {
      setSendingInvoice(false);
    }
  }



  // Role queue: non-managers only see the leads whose current stage their role
  // owns. Managers see the whole book. Legacy leads are hidden by default
  // unless the manager explicitly toggles showLegacyLeads.
  const scopedLeads = useMemo(() => {
    const visibleLeads = leads.filter(lead => visibleInRole(lead, role));
    const roleScoped =
      role === "manager" || role === "super_admin" || role === "intake"
        ? visibleLeads
        : visibleLeads.filter((l) => {
          if (role === "technician") {
            const targetStaffRecord = viewAs
              ? staff.find((s) => s.name === viewAs.name || s.username === viewAs.name)
              : staff.find((s) => s.username === username);
            const targetName = viewAs
              ? viewAs.name.trim().toLowerCase()
              : (targetStaffRecord?.name || username || "").trim().toLowerCase();
            const targetUser = viewAs ? viewAs.name.trim().toLowerCase() : (username || "").trim().toLowerCase();
            const targetId = targetStaffRecord?.id;
            // Collect all known IDs for this tech (staff id + any roster entries sharing the same name/username)
            const targetAllIds = new Set<string>(targetId ? [targetId] : []);
            assignableTechnicians.forEach((t) => {
              if (t.username && (t.username.toLowerCase() === targetUser || t.username.toLowerCase() === targetName)) targetAllIds.add(t.id);
              if (t.name.trim().toLowerCase() === targetName || t.name.trim().toLowerCase() === targetUser) targetAllIds.add(t.id);
            });

            const hasTechField = Boolean(l.technicianId || l.technician || l.technicianUsername);

            const isAssigned = hasTechField
              ? Boolean(
                (l.technicianUsername && targetUser && l.technicianUsername.toLowerCase() === targetUser) ||
                (l.technicianId && targetAllIds.has(l.technicianId)) ||
                (l.technicianId && (l.technicianId.toLowerCase() === targetUser || l.technicianId.toLowerCase() === targetName)) ||
                (l.technician && (l.technician.trim().toLowerCase() === targetName || l.technician.trim().toLowerCase() === targetUser))
              )
              : Boolean(
                l.assigned &&
                l.assigned.trim().toLowerCase() !== "unassigned" &&
                isTechnicianName(l.assigned) &&
                (l.assigned.trim().toLowerCase() === targetName || l.assigned.trim().toLowerCase() === targetUser)
              );

            const assignedVisit = l.bookings?.some(b => b.type === "job" && (
              !!b.technicianId && targetAllIds.has(b.technicianId) ||
              [b.technician, b.technicianUsername].some(value => value && [targetUser, targetName].includes(value.trim().toLowerCase()))));
            if (!isAssigned && !assignedVisit) return false;
            return true;
          }
          if (role === "inspection" || role === "field") {
            const targetStaff = viewAs
              ? staff.find((s) => s.name === viewAs.name || s.username === viewAs.name)
              : staff.find((s) => s.username === username);
            const targetId = targetStaff?.id;
            const targetName = (targetStaff?.name || (viewAs ? viewAs.name : username) || "").trim().toLowerCase();
            const targetUser = (viewAs ? viewAs.name : username || "").trim().toLowerCase();

            const isAssigned =
              Boolean(targetId && l.inspectorId === targetId) ||
              Boolean(targetId && l.technicianId === targetId) ||
              Boolean(l.assigned && l.assigned.trim().toLowerCase() !== "unassigned" && (l.assigned.trim().toLowerCase() === targetName || l.assigned.trim().toLowerCase() === targetUser));

            // Safety net: an inspection nobody owns is still the inspection
            // team's work, so show it rather than leaving it invisible to
            // everyone. Auto-assignment on booking normally claims these, but it
            // can't when no inspection account exists yet, and older leads
            // pre-date it. Without this an unclaimed booking would be seen by no
            // one until a manager noticed it.
            const isUnclaimedInspection =
              !l.inspectorId &&
              !l.technicianId &&
              (!l.assigned || l.assigned.trim() === "" || l.assigned.trim().toLowerCase() === "unassigned") &&
              INSPECTION_STATUSES.includes(l.status);

            const assignedVisit = l.bookings?.some(b => b.type === "inspection" && (
              !!targetId && b.inspectorId === targetId ||
              [b.assigned, b.inspectorUsername].some(value => value && [targetUser, targetName].includes(value.trim().toLowerCase()))));
            if (!isAssigned && !assignedVisit && !isUnclaimedInspection) return false;
            return inRoleQueue(role, l.status) || isFlowInProgress(role, l.status, l) || isFlowCompleted(role, l.status, l);
          }
          if (!inRoleQueue(role, l.status) && !isFlowInProgress(role, l.status, l) && !isFlowCompleted(role, l.status, l)) return false;
          return true;
        });
    const visible = showLegacyLeads || newLeadsCutoffMs <= 0 ? roleScoped
      : roleScoped.filter((l) => (role === "technician" ? true : !isLegacyLead(l, newLeadsCutoffMs)));
    return dashboardLeadsFirst(visible, role);
  }, [leads, role, showLegacyLeads, newLeadsCutoffMs, staff, username, viewAs, assignableTechnicians]);

  // Expand only work queues; customer, inbox and dispatch lists retain one customer each.
  const jobWorkflowLeads = useMemo(() => {
    if (role !== "technician") return scopedLeads;
    return dashboardLeadsFirst(scopedLeads.flatMap(jobBookingRows).filter(l => {
      const targetStaffRecord = viewAs
        ? staff.find((s) => s.name === viewAs.name || s.username === viewAs.name)
        : staff.find((s) => s.username === username);
      const targetName = viewAs
        ? viewAs.name.trim().toLowerCase()
        : (targetStaffRecord?.name || username || "").trim().toLowerCase();
      const targetUser = viewAs ? viewAs.name.trim().toLowerCase() : (username || "").trim().toLowerCase();
      const targetId = targetStaffRecord?.id;
      // Collect all known IDs for this tech (staff id + any roster entries sharing the same name/username)
      const targetAllIds = new Set<string>(targetId ? [targetId] : []);
      assignableTechnicians.forEach((t) => {
        if (t.username && (t.username.toLowerCase() === targetUser || t.username.toLowerCase() === targetName)) targetAllIds.add(t.id);
        if (t.name.trim().toLowerCase() === targetName || t.name.trim().toLowerCase() === targetUser) targetAllIds.add(t.id);
      });

      const hasTechField = Boolean(l.technicianId || l.technician || l.technicianUsername);

      const isAssigned = hasTechField
        ? Boolean(
          (l.technicianUsername && targetUser && l.technicianUsername.toLowerCase() === targetUser) ||
          (l.technicianId && targetAllIds.has(l.technicianId)) ||
          (l.technicianId && (l.technicianId.toLowerCase() === targetUser || l.technicianId.toLowerCase() === targetName)) ||
          (l.technician && (l.technician.trim().toLowerCase() === targetName || l.technician.trim().toLowerCase() === targetUser))
        )
        : Boolean(
          l.assigned &&
          l.assigned.trim().toLowerCase() !== "unassigned" &&
          isTechnicianName(l.assigned) &&
          (l.assigned.trim().toLowerCase() === targetName || l.assigned.trim().toLowerCase() === targetUser)
        );

      return isAssigned;
    }), role);
  }, [scopedLeads, role, staff, username, viewAs, assignableTechnicians]);

  const hiddenLegacyCount = useMemo(() => {
    if (newLeadsCutoffMs <= 0) return 0;
    const pool = (role === "manager" || role === "super_admin") ? leads : leads.filter((l) => inRoleQueue(role, l.status));
    return pool.filter((l) => isLegacyLead(l, newLeadsCutoffMs)).length;
  }, [leads, role, newLeadsCutoffMs]);

  // Filtering & Search
  const brandLeadPool = useMemo(() => currentView === "leads" && leadBrandFilter
    ? jobWorkflowLeads.filter(lead => matchesLeadBrand(lead, leadBrandFilter))
    : undefined, [currentView, jobWorkflowLeads, leadBrandFilter]);
  const filteredLeads = useMemo(() => {
    let list = brandLeadPool ?? jobWorkflowLeads;
    const q = globalSearch.toLowerCase().trim();
    if (q) {
      // Support searching by job number e.g. "1201", "JobNo-1201", "job 1201", "job-1201", "GQ-1201", "#1201"
      const numMatch = q.match(/^(?:job(?:no)?[\s#-]*|gq[\s#-]*|#)?(\d+)$/i);
      const searchNum = numMatch ? numMatch[1] : null;

      list = list.filter((l) => {
        if (searchNum && l.jobNo) {
          const lDigits = l.jobNo.replace(/\D/g, "");
          if (lDigits.includes(searchNum)) return true;
        }
        return [l.jobNo, l.name, l.phone, l.email, l.service, l.address, l.notes, l.message]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q);
      });
    }
    if (statusFilter) {
      // statusFilter may be a single status (dropdown) or a "|"-joined group
      // of statuses (KPI cards like Inspections / Won that cover several stages).
      const wanted = statusFilter.split("|");
      list = list.filter((l) => {
        if (wanted.includes("Inspection Booked") && l.status === "Inspection Booked" &&
          (role === "inspection" || role === "field") && !hasScheduledInspection(l)) return false;
        if (wanted.includes("Inspection Completed") && (role === "inspection" || role === "field")) {
          return isFlowCompleted(role, l.status, l);
        }
        return matchesQuoteStatusFilter(role === "finance" ? { ...l, status: financeFilterStatus(l, financeCompletionHolds, statusFilter) } : l, statusFilter);
      });
    }
    if (priorityFilter) {
      list = list.filter((l) => l.priority === priorityFilter);
    }
    if (onlyUnread) {
      list = list.filter((l) =>
        (l.hasCustomerUnread ?? l.messages?.some((m) => m.from === "customer" && m.read === false))
      );
    }

    return dashboardLeadsFirst(list, role);
  }, [brandLeadPool, jobWorkflowLeads, globalSearch, statusFilter, priorityFilter, onlyUnread, role, financeCompletionHolds]);

  // Leads with at least one unread customer reply — drives the header bell badge.
  const activeUnreadReplyCount = useMemo(
    () =>
      scopedLeads.filter((l) => !l.deletedAt &&
        (l.hasCustomerUnread ?? l.messages?.some((m) => m.from === "customer" && m.read === false))
      ).length,
    [scopedLeads]
  );
  const archivedUnreadReplyCount = includeDeletedMail ? deletedUnreadReplyCount : 0;
  const unreadReplyCount = activeUnreadReplyCount + archivedUnreadReplyCount;

  // When the unread-reply count rises, alert in-app: a desktop notification
  // (if permitted) plus a count in the browser tab title so it's noticeable
  // even from another tab. Only fires on an increase, never on first load.
  useEffect(() => {
    if (initialLoading) return;
    if (typeof document !== "undefined") {
      document.title =
        unreadReplyCount > 0 ? `(${unreadReplyCount}) Groutix CRM` : "Groutix CRM";
    }
    const prev = prevUnreadReplies.current;
    prevUnreadReplies.current = unreadReplyCount;
    if (prev === null || unreadReplyCount <= prev) return;
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      try {
        const n = new Notification("New customer reply", {
          body: `${unreadReplyCount} lead${unreadReplyCount === 1 ? "" : "s"} with unread customer replies.${archivedUnreadReplyCount ? ` ${archivedUnreadReplyCount} in the Recycle Bin.` : ""}`,
          icon: siteLogoUrl,
          tag: "groutix-reply",
        });
        n.onclick = () => {
          window.focus();
          if (archivedUnreadReplyCount && !activeUnreadReplyCount) navigateTo("recyclebin", { unreadOnly: true });
          n.close();
        };
      } catch {
        /* ignore */
      }
    }
  }, [unreadReplyCount, activeUnreadReplyCount, archivedUnreadReplyCount, initialLoading, navigateTo, siteLogoUrl]);

  // Counts for KPIs (scoped to the role's queue)
  const counts = useMemo(() => {
    const res: Record<string, number> = {};
    STATUS_LIST.forEach((s) => {
      res[s] = (brandLeadPool ?? jobWorkflowLeads).filter((l) => l.status === s).length;
    });
    return res;
  }, [brandLeadPool, jobWorkflowLeads]);

  // Derived lists backing the Quotes and Jobs views, so we can both count them
  // and paginate the same array.
  const quoteLeads = useMemo(
    () => filteredLeads.filter((l) => l.hasCustomerQuotes ?? Boolean(l.quoteItems?.length || l.status === "Quote Sent" || l.quoteTerms)),
    [filteredLeads]
  );
  const jobLeads = useMemo(
    () =>
      filteredLeads.filter((l) => {
        if (role === "technician") {
          // If a status filter is specifically applied (e.g. from pill/filter), allow it
          if (statusFilter) {
            const wanted = statusFilter.split("|");
            return wanted.includes(l.status) && (isFlowCompleted(role, l.status, l) || roleVisitVisibleThroughDay(l, role));
          }
          // Default: all assigned leads show in technician dashboard
          return !isFlowCompleted(role, l.status, l) && roleVisitVisibleThroughDay(l, role);
        }
        if (role === "inspection" || role === "field") {
          if (statusFilter) {
            return isFlowCompleted(role, l.status, l) || (INSPECTION_STATUSES.includes(l.status) && roleVisitVisibleThroughDay(l, role));
          }
          // Default: only active in-progress inspections show on the inspection dashboard
          return isFlowInProgress(role, l.status, l) && roleVisitVisibleThroughDay(l, role);
        }
        if (role === "finance") {
          if (statusFilter) return FINANCE_STATUSES.includes(l.status);
          return financeWorkVisible(l, financeCompletionHolds);
        }
        if (role === "intake") return INTAKE_STATUSES.includes(l.status);
        return JOB_STATUSES.includes(l.status);
      }),
    [filteredLeads, role, statusFilter, financeCompletionHolds]
  );

  const completedLeads = useMemo(
    () =>
      filteredLeads.filter((l) => {
        if (role === "technician" || role === "inspection" || role === "field") {
          return isFlowCompleted(role, l.status, l);
        }
        return isFlowCompleted(role, l.status, l) || l.status === "Job Done" || l.status === "Completed" || l.status === "Inspection Completed";
      }),
    [filteredLeads, role]
  );

  // Keep the page in range if the current view's list shrinks (e.g. a lead was
  // deleted while paging), so we don't get stuck on an empty page.
  useEffect(() => {
    const total =
      currentView === "leads" || (currentView === "dashboard" && globalSearch.trim())
        ? filteredLeads.length
        : currentView === "quotes"
          ? quoteLeads.length
          : currentView === "jobs"
            ? jobLeads.length
            : currentView === "completed"
              ? completedLeads.length
              : currentView === "customers"
                ? scopedLeads.length
                : 0;
    const maxPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (page > maxPage) setPage(maxPage);
  }, [currentView, globalSearch, page, filteredLeads.length, quoteLeads.length, jobLeads.length, completedLeads.length, scopedLeads.length]);

  // Clicking a dashboard KPI card drops the user into the full leads table with
  // that stage (or group of stages) pre-filtered. Groups are passed as several
  // statuses and joined with "|" so filteredLeads matches any of them.
  const openLeadsFiltered = useCallback(
    (statuses: string[], brand?: LeadBrand) => {
      setPriorityFilter("");
      setGlobalSearch("");
      setOnlyUnread(false);
      navigateTo("leads", { brand, status: statuses.join("|") });
    },
    [navigateTo]
  );

  /** Open the Dispatch view pre-filtered to a specific tab, optional tech filter, date, leadId, and action (e.g. "reschedule"). */
  const openDispatch = useCallback(
    (
      tab: "all" | "leads" | "inspections" | "jobs" = "all",
      techFilter: string = "all",
      date?: string,
      leadId?: string,
      action?: "view" | "reschedule"
    ) => {
      setDispatchInitialTab(tab);
      setDispatchInitialTechFilter(techFilter);
      setDispatchInitialDate(date);
      setDispatchInitialLeadId(leadId);
      setDispatchInitialAction(action);
      navigateTo("dispatch");
    },
    [navigateTo]
  );

  const unassignedPlanningLeads = useMemo(() => scopedLeads.flatMap((lead) => {
    const type = getUnassignedSchedulingType(lead, inspectionStaff, assignableTechnicians);
    return type ? [{ lead, type }] : [];
  }), [scopedLeads, inspectionStaff, assignableTechnicians]);

  const openSchedule = useCallback((leadId?: string, type: "inspection" | "job" = "inspection") => {
    const lead = leads.find((entry) => entry.id === leadId);
    const appointment = type === "inspection" ? lead?.inspectionAt : lead?.jobAt;
    setScheduleRouteRequest(null);
    setScheduleBookingRequest(leadId ? { leadId, type, date: appointment?.split("T")[0] } : null);
    setScheduleTab("calendar");
    navigateTo("schedule");
  }, [leads, navigateTo]);

  // Keep the mailbox separate from unread-only lead filters so opening a
  // conversation does not remove it from the inbox.
  const openInbox = useCallback((brand?: LeadBrand) => {
    setPriorityFilter("");
    setGlobalSearch("");
    setStatusFilter("");
    setOnlyUnread(false);
    navigateTo("inbox", { brand });
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "default"
    ) {
      Notification.requestPermission().catch(() => { });
    }
  }, [navigateTo]);

  // Start a brand-new lead from anywhere (hero button, etc.).
  const startNewLead = useCallback((brand?: LeadBrand) => {
    setEditingLead({
      ...(brand ? { leadBrand: brand } : {}),
      status: "New",
      assigned: "",
      priority: "Medium",
      received: new Date().toISOString().slice(0, 16),
    });
    setLeadModalOpen(true);
  }, []);

  // ── Context value object ─────────────────────────────────────────────────────
  const pageCtx = {
    // Identity
    role, username,
    // Core data
    staff, assignableTechnicians, inspectionStaff, scopedLeads, jobWorkflowLeads, counts,
    // Row UI state
    onTheWayLoading, openDetails, setOpenDetails, unreadReplyCount,
    locationTrackingActive, liveGpsCoords,
    // Lead CRUD
    upsertLead: (lead: Lead) => { ++leadReadVersion.current; setStatusFilter(filter => statusFilterAfterChange(filter, leads.find(item => item.id === lead.id)?.status, lead.status)); setLeads(prev => [lead, ...prev.filter(item => item.id !== lead.id)]); publishCrmChange(lead); },
    updateLeadField: (id: string, updates: Partial<Lead>) =>
      updateLeadField(id, updates.status ? { ...updates, ...inspectionStatusChange(updates.status) } : updates),
    updateJobBooking, jobBookingsSaving, handleDeleteLead, setEditingLead, setLeadModalOpen,
    setStartJobPrompt, setStartJobDays,
    statusFilter, setStatusFilter: currentView === "leads" ? setLeadsStatusFilter : setStatusFilter, setPage,
    // Communication
    callCustomer, openMessagesModal,
    // Modal openers
    openGpsModal, openInspectionModal, openPhotosModal,
    openQuoteModal, openWarrantyModal, openInvoiceModal,
    // On-the-way
    handleOnTheWay,
    // Assignee helpers
    rowAssigneeOptions, isTechnicianName,
    // Navigation
    setCurrentView: navigateTo, openLeadsFiltered, openDispatch, openSchedule, openInbox, startNewLead,
    openJobCard: setJobCardLead,
    // Manager dashboard extras
    staffLocations, leads: brandLeadPool ?? leads, loading, filteredLeads,
    // Shared view state
    page, globalSearch, setGlobalSearch, quoteLeads, jobLeads, completedLeads,
    onlyUnread, setOnlyUnread, setPriorityFilter,
  };

  const renderNavLinks = (onItemClick?: () => void) => role === "intake" ? (
    <nav className="mt-4 flex flex-col gap-1">
      {([
        { view: "jobs", label: "Leads & Bookings", Icon: Briefcase },
        { view: "inbox", label: "Conversation Inbox", Icon: Mail },
        { view: "dispatch", label: "Dispatch", Icon: Truck },
        { view: "schedule", label: "Schedule & Calendar", Icon: CalendarDays },
        { view: "completed", label: "Completed", Icon: CheckCircle2 },
      ] as const).map(({ view, label, Icon }) => (
        <button key={view} type="button"
          onClick={() => { if (view === "inbox") openInbox(); else navigateTo(view); onItemClick?.(); }}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${(currentView === view || (view === "jobs" && currentView === "leads")) ? "bg-blue-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"}`}>
          <span className="flex items-center gap-2.5"><Icon className="w-4 h-4" />{label}</span>
          {view === "inbox" && activeUnreadReplyCount > 0 && <span>{initialLoading ? "…" : activeUnreadReplyCount}</span>}
        </button>
      ))}
    </nav>
  ) : (
    <nav className="mt-4 flex flex-col gap-1">
      {canSee("dashboard") && (
        <button
          type="button"
          onClick={() => { navigateTo("dashboard"); onItemClick?.(); }}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "dashboard"
            ? "bg-blue-600 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
        >
          <span className="flex items-center gap-2.5">
            <LayoutDashboard className="w-4 h-4" />
            CRM Dashboard
          </span>
        </button>
      )}

      {canSee("inbox") && (
        <button type="button" onClick={() => { openInbox(); onItemClick?.(); }} className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "inbox" ? "bg-blue-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"}`}>
          <span className="flex items-center gap-2.5"><Mail className="w-4 h-4" />Conversation Inbox</span>
          {activeUnreadReplyCount > 0 && <span className={`min-w-[18px] px-1.5 py-0.5 rounded-full text-[10px] font-bold ${currentView === "inbox" ? "bg-white/20 text-white" : "bg-blue-100 text-blue-700"}`}>{initialLoading ? "…" : activeUnreadReplyCount}</span>}
        </button>
      )}

      {canSee("leads") && (
        <button
          type="button"
          onClick={() => { navigateTo("leads"); onItemClick?.(); }}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "leads"
            ? "bg-blue-600 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
        >
          <span className="flex items-center gap-2.5">
            <Users className="w-4 h-4" />
            Leads
          </span>
          <span
            className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${currentView === "leads" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
              }`}
          >
            {initialLoading ? "…" : (scopedLeads.length)}
          </span>
        </button>
      )}

      {canSee("quotes") && (
        <button
          type="button"
          onClick={() => { navigateTo("quotes"); onItemClick?.(); }}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "quotes"
            ? "bg-blue-600 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
        >
          <span className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-4 h-4" />
            Quotes
          </span>
          <span
            className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${currentView === "quotes" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
              }`}
          >
            {initialLoading ? "…" : (scopedLeads.filter((l) => l.status === "Quote Sent" || l.quoteItems?.length).length)}
          </span>
        </button>
      )}

      {canSee("jobs") && (
        <button
          type="button"
          onClick={() => { navigateTo("jobs"); onItemClick?.(); }}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "jobs"
            ? "bg-blue-600 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
        >
          <span className="flex items-center gap-2.5">
            <Briefcase className="w-4 h-4" />
            {role === "finance"
              ? "Finance & Jobs"
              : role === "technician"
                  ? "Jobs & Work"
                  : role === "inspection" || role === "field"
                    ? "Inspections"
                    : "Bookings & Jobs"}
          </span>
          <span
            className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${currentView === "jobs" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
              }`}
          >
            {initialLoading ? "…" : (role === "finance"
              ? scopedLeads.filter((l) => isFlowInProgress(role, l.status, l)).length
              : role === "technician"
                  ? scopedLeads.filter((l) => isFlowInProgress(role, l.status, l)).length
                  : role === "inspection" || role === "field"
                    ? scopedLeads.filter((l) => isFlowInProgress(role, l.status, l)).length
                    : scopedLeads.filter((l) => isFlowInProgress(role, l.status, l)).length)}
          </span>
        </button>
      )}

      {canSee("completed") && (
        <button
          type="button"
          onClick={() => { navigateTo("completed"); onItemClick?.(); }}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "completed"
            ? "bg-blue-600 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
        >
          <span className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Completed
          </span>
          <span
            className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${currentView === "completed" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
              }`}
          >
            {initialLoading ? "…" : (scopedLeads.filter((l) => isFlowCompleted(role, l.status, l)).length)}
          </span>
        </button>
      )}

      {canSee("dispatch") && (
        <button
          type="button"
          onClick={() => { navigateTo("dispatch"); onItemClick?.(); }}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "dispatch"
            ? "bg-blue-600 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
        >
          <span className="flex items-center gap-2.5">
            <Truck className="w-4 h-4 text-blue-500" />
            Dispatch
          </span>
          <span
            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${currentView === "dispatch" ? "bg-white/20 text-white" : "bg-blue-50 text-blue-600"
              }`}
          >
            Live
          </span>
        </button>
      )}

      {canSee("schedule") && (
        <button
          type="button"
          onClick={() => { navigateTo("schedule"); onItemClick?.(); }}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "schedule"
            ? "bg-blue-600 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
        >
          <span className="flex items-center gap-2.5">
            <CalendarDays className="w-4 h-4" />
            Schedule &amp; Calendar
          </span>
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${currentView === "schedule" ? "bg-white/20 text-white" : "bg-blue-50 text-blue-600"}`}>
            Today
          </span>
        </button>
      )}

      {canSee("zones") && !canSee("settings") && (
        <button
          type="button"
          onClick={() => { navigateTo("zones"); onItemClick?.(); }}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "zones"
            ? "bg-blue-600 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
        >
          <span className="flex items-center gap-2.5">
            <MapIcon className="w-4 h-4" />
            Service Zones
          </span>
        </button>
      )}

      {canSee("customers") && (
        <button
          type="button"
          onClick={() => { navigateTo("customers"); onItemClick?.(); }}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "customers"
            ? "bg-blue-600 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
        >
          <span className="flex items-center gap-2.5">
            <Users className="w-4 h-4" />
            Customers
          </span>
        </button>
      )}

      {canSee("earnings") && (
        <button type="button" onClick={() => { navigateTo("earnings"); onItemClick?.(); }}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "earnings" ? "bg-blue-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"}`}>
          <Wallet className="w-4 h-4" />Team Earnings
        </button>
      )}

      {canSee("materials") && (
        <button
          type="button"
          onClick={() => { navigateTo("materials"); onItemClick?.(); }}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "materials" ? "bg-blue-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"}`}
        >
          <Boxes className="w-4 h-4" />
          Materials
        </button>
      )}

      {canSee("team") && (
        <button
          type="button"
          onClick={() => { navigateTo("team"); onItemClick?.(); }}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "team"
            ? "bg-blue-600 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
        >
          <span className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4" />
            Team
          </span>
          {totalUnread > 0 && (
            <span className="min-w-[18px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
              {totalUnread}
            </span>
          )}
        </button>
      )}

      {canSee("analytics") && (
        <button
          type="button"
          onClick={() => { navigateTo("analytics"); onItemClick?.(); }}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${currentView === "analytics"
            ? "bg-blue-600 text-white shadow-xs"
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
        >
          <span className="flex items-center gap-2.5">
            <BarChart3 className="w-4 h-4" />
            Analytics Overview
          </span>
        </button>
      )}

      {(role === "manager" || role === "super_admin") && (
        <div className="pt-2 mt-2 border-t border-slate-100 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => { navigateTo("applications"); onItemClick?.(); }}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold transition-colors cursor-pointer ${currentView === "applications"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
              }`}
          >
            <UserCheck className="w-4 h-4" /> Career Applications
          </button>
          <button type="button" onClick={() => { navigateTo("content"); onItemClick?.(); }}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${currentView === "content" ? "bg-blue-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"}`}>
            <FileText className="h-4 w-4" /> Site Content Editor
          </button>
        </div>
      )}

      {(role === "manager" || role === "super_admin") && (
        <div className="pt-2 mt-2 border-t border-slate-100 flex flex-col gap-1">
          <button type="button" onClick={() => { navigateTo("settings"); onItemClick?.(); }}
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${currentView === "settings" ? "bg-blue-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"}`}>
            <Settings className="h-4 w-4" /> Settings
          </button>
          <button
            type="button"
            onClick={() => { navigateTo("recyclebin", archivedUnreadReplyCount ? { unreadOnly: true } : undefined); onItemClick?.(); }}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors cursor-pointer ${currentView === "recyclebin"
              ? "bg-rose-600 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
              }`}
          >
            <Trash2 className={`w-4 h-4 ${currentView === "recyclebin" ? "" : "text-rose-400"}`} />
            Recycle Bin
            {archivedUnreadReplyCount > 0 && <span title="Deleted leads with unread replies" className="rounded-full bg-blue-100 px-1.5 text-[10px] font-bold text-blue-700">{archivedUnreadReplyCount} unread</span>}
            <span className={`ml-auto min-w-[18px] h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${currentView === "recyclebin" ? "bg-white/20 text-white" : "bg-rose-100 text-rose-700"}`}>
              {recycleBinCount}
            </span>
          </button>
        </div>
      )}
    </nav>
  );

  return (
    <AdminPageProvider value={pageCtx}>
      <div className="flex h-screen overflow-hidden bg-slate-50/60 text-slate-900">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden md:flex md:w-64 bg-white border-r border-slate-200/80 p-4 flex-col justify-between shrink-0 h-screen overflow-y-auto sticky top-0">
          <div>
            {/* Brand */}
            <div className="flex items-center gap-3 pb-5 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-black text-base shadow-xs ring-1 ring-blue-500/20 shrink-0">
                G
              </div>
              <div>
                <div className="font-bold text-base leading-tight text-slate-900 tracking-tight">{workspaceName} Portal</div>
                <div className="text-[11px] font-medium text-slate-400">CRM &amp; Operations</div>
              </div>
            </div>
            {otherWorkspaceUrl && (
              <a href={otherWorkspaceUrl} className="block mt-3 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Open {otherWorkspaceName} CRM
              </a>
            )}

            {/* Desktop Nav Links */}
            {renderNavLinks()}
          </div>
        </aside>

        {/* Mobile Sidebar Overlay & Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="fixed inset-y-0 left-0 w-72 bg-white border-r border-slate-200 p-4 flex flex-col justify-between h-full overflow-y-auto shadow-2xl z-10 animate-in slide-in-from-left duration-200">
              <div>
                {/* Brand & Close button */}
                <div className="flex items-center justify-between pb-5 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-black text-base shadow-xs ring-1 ring-blue-500/20 shrink-0">
                      G
                    </div>
                    <div>
                      <div className="font-bold text-base leading-tight text-slate-900 tracking-tight">{workspaceName} Portal</div>
                      <div className="text-[11px] font-medium text-slate-400">CRM &amp; Operations</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    title="Close Navigation"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {otherWorkspaceUrl && (
                  <a href={otherWorkspaceUrl} className="block mt-3 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    Open {otherWorkspaceName} CRM
                  </a>
                )}

                {/* Mobile Nav Links */}
                {renderNavLinks(() => setMobileNavOpen(false))}
              </div>

              {/* Mobile Footer */}
              <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
                <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/60 flex items-center justify-between text-xs text-slate-600 font-medium">
                  <span>Role</span>
                  <span className="font-semibold text-slate-900">{roleLabel}</span>
                </div>
                <button
                  onClick={() => { setMobileNavOpen(false); logout(); }}
                  disabled={loggingOut}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {loggingOut ? "Signing out…" : "Sign Out"}
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
          {/* Top Header Bar */}
          <header className="h-16 shrink-0 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-20 shadow-2xs">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="p-2 -ml-1 rounded-xl border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 md:hidden shadow-2xs cursor-pointer shrink-0"
                title="Open Navigation"
              >
                <Menu className="w-4 h-4" />
              </button>
              {currentView !== (ROLE_DEFAULT_VIEW[role] as DashboardView) && (
                <button
                  type="button"
                  onClick={() => window.history.back()}
                  className="p-1.5 rounded-lg border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 shadow-2xs cursor-pointer shrink-0 transition-colors"
                  title="Go back"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
              <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight capitalize truncate">
                {currentView === "earnings"
                  ? "Team Earnings"
                  : currentView === "materials"
                  ? "Materials"
                  : currentView === "dashboard"
                  ? "Manager Dashboard"
                  : currentView === "applications"
                    ? "Career Applications"
                  : currentView === "inbox"
                    ? "Conversation Inbox"
                  : currentView === "analytics"
                    ? "Analytics & Performance"
                    : currentView === "leads"
                      ? "All Leads"
                      : currentView === "quotes"
                        ? "Quotations"
                        : currentView === "jobs"
                          ? (role === "intake" ? "Leads & Bookings" : "Jobs & Bookings")
                          : currentView === "completed"
                            ? "Completed Records Archive"
                            : currentView === "dispatch"
                              ? "Schedule & Dispatch"
                              : currentView === "customers"
                                ? "Customer Directory"
                                : currentView === "schedule"
                                  ? "Schedule & Calendar"
                                  : currentView === "zones"
                                    ? "Service Zones"
                                    : currentView === "settings"
                                      ? "Settings"
                                      : currentView === "content"
                                        ? "Site Content Editor"
                                    : currentView === "technicians"
                                      ? "Field Technicians"
                                      : currentView === "recyclebin"
                                        ? "Recycle Bin"
                                        : "Team Members"}
              </h1>
            </div>

            {/* Live AUS Time */}
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <div className="flex flex-col items-start leading-none">
                <span className="text-xs font-bold text-slate-800 tabular-nums tracking-tight">{liveAusTime}</span>
                <span className="text-[10px] font-medium text-slate-400 mt-0.5">{liveAusDate} · AEST</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* Global Search */}
              <div className="relative w-32 sm:w-48 md:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  className="w-full pl-8 sm:pl-9 pr-2.5 sm:pr-3 py-1.5 text-xs bg-slate-50/80 border border-slate-200/90 rounded-xl focus:outline-hidden focus:border-blue-500 focus:bg-white transition-all shadow-2xs"
                />
              </div>

              <div className="hidden sm:block h-5 w-px bg-slate-200 mx-0.5"></div>

              <button
                onClick={logout}
                disabled={loggingOut}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{loggingOut ? "Signing out…" : "Sign Out"}</span>
              </button>

              {/* Unread customer replies bell — hidden for inspection & technician */}
              {role !== "inspection" && role !== "field" && role !== "technician" && (
                <button
                  onClick={() => archivedUnreadReplyCount && !activeUnreadReplyCount
                    ? navigateTo("recyclebin", { unreadOnly: true }) : openInbox()}
                  title={
                    unreadReplyCount > 0
                      ? `${unreadReplyCount} lead(s) with unread replies${archivedUnreadReplyCount ? ` including ${archivedUnreadReplyCount} in the Recycle Bin` : ""}`
                      : "No unread customer replies"
                  }
                  className="relative p-2 rounded-xl border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 transition-colors shadow-2xs"
                >
                  <Bell className={`w-3.5 h-3.5 ${unreadReplyCount > 0 ? "text-blue-600" : ""}`} />
                  {unreadReplyCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                      {initialLoading ? "…" : (unreadReplyCount)}
                    </span>
                  )}
                </button>
              )}

              {/* Refresh Button */}
              <button
                onClick={() => loadData({ refresh: true })}
                title="Refresh database records"
                className="p-2 rounded-xl border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 transition-colors shadow-2xs"
              >
                <RefreshCcw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-blue-600" : ""}`} />
              </button>

              {/* Sync Emails Button — hidden for inspection & technician */}
              {role !== "inspection" && role !== "field" && role !== "technician" && (
                <button
                  onClick={handleSyncEmails}
                  disabled={syncingEmails}
                  title="Sync Inbox"
                  className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 border border-slate-200/80 bg-white text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-50 shadow-2xs"
                >
                  <Mail className={`w-3.5 h-3.5 ${syncingEmails ? "animate-pulse text-blue-600" : ""}`} />
                  <span className="hidden sm:inline">Sync</span>
                </button>
              )}

              <div
                className={`hidden md:flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium ${viewAs
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-200/80 bg-white text-slate-700 shadow-2xs"
                  }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${viewAs ? "bg-amber-500" : "bg-emerald-500"
                    }`}
                ></span>
                {viewAs
                  ? `Viewing as ${viewAs.name} • ${roleLabel}`
                  : username
                    ? `${username} • ${roleLabel}`
                    : roleLabel}
              </div>

              {/* Location sharing indicator (inspector / field / technician) */}
              {(role === "inspection" || role === "field" || role === "technician") && (
                <div
                  className={`hidden md:flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium ${locationTrackingActive
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border-slate-200/80 bg-white text-slate-400"
                    }`}
                  title={
                    liveGpsCoords
                      ? `Live GPS streaming: ${liveGpsCoords.lat.toFixed(5)}, ${liveGpsCoords.lng.toFixed(5)} (±${Math.round(liveGpsCoords.accuracy || 0)}m)`
                      : "Live GPS Continuous Tracking"
                  }
                >
                  <div
                    className={`w-2 h-2 rounded-full ${locationTrackingActive ? "bg-emerald-500 animate-pulse" : "bg-slate-300"
                      }`}
                  />
                  <span>
                    {locationTrackingActive
                      ? `Live GPS Active${liveGpsCoords?.accuracy ? ` (±${Math.round(liveGpsCoords.accuracy)}m)` : ""}`
                      : "Live GPS Off"}
                  </span>
                </div>
              )}
            </div>
          </header>

          {/* View Contents */}
          <div className="p-3 sm:p-6 space-y-4 sm:space-y-6 flex-1">
            {/* Impersonation banner — manager previewing another role's dashboard. */}
            {viewAs && (
              <div className="p-3 px-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    You are viewing <b>{viewAs.name}</b>&rsquo;s dashboard ({roleLabel}).
                    Changes you make still act as the manager account.
                  </span>
                </div>
                <button
                  onClick={returnToManager}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Return to Manager
                </button>
              </div>
            )}

            {error && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm flex items-center justify-between">
                <div>
                  <b>Notice:</b> {error}
                </div>
                <button
                  onClick={() => loadData({ refresh: true })}
                  className="text-xs bg-amber-200/60 px-3 py-1 rounded-lg font-semibold hover:bg-amber-200"
                >
                  Retry
                </button>
              </div>
            )}

            {initialLoading && ["dashboard", "leads", "inbox", "quotes", "jobs", "completed", "customers", "dispatch", "schedule", "technicians", "zones"].includes(currentView)
              ? <LeadsView preview /> : <>
            {/* =========================================================================
          {/* =========================================================================
              VIEW: ANALYTICS OVERVIEW
             ========================================================================= */}
            {currentView === "analytics" && (
              <AnalyticsView
                analyticsDays={analyticsDays}
                setAnalyticsDays={setAnalyticsDays}
                loadAnalytics={loadAnalytics}
                loadingStats={loadingStats}
                stats={stats}
              />
            )}

            {/* =========================================================================
              VIEW: CRM DASHBOARD
             ========================================================================= */}
            {currentView === "dashboard" && <ManagerDashboard />}
            {currentView === "applications" && canSee("applications") && <ApplicationsPanel />}

            {/* =========================================================================
          {/* =========================================================================
              VIEW: LEADS
             ========================================================================= */}
            {leadBrandFilter && (currentView === "leads" || currentView === "inbox" || currentView === "dispatch") && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-950">
                <span>{getLeadBrand(leadBrandFilter).name}</span>
                <button type="button" className="text-xs text-blue-700 underline" onClick={() => navigateTo(currentView, currentView === "leads" ? { status: leadsStatusFilter } : undefined)}>
                  Show both brands
                </button>
              </div>
            )}
            {currentView === "leads" && <LeadsView />}
            {currentView === "inbox" && <InboxView key={leadBrandFilter ?? "all"} leadBrand={leadBrandFilter} />}

            {/* =========================================================================
              VIEW: QUOTES
             ========================================================================= */}
            {currentView === "quotes" && <QuotesView />}

            {/* =========================================================================
              VIEW: JOBS / BOOKINGS
             ========================================================================= */}
            {currentView === "jobs" && canSee("jobs") && (role === "intake" ? <ManagerDashboard /> : <JobsView />)}

            {/* =========================================================================
              VIEW: COMPLETED RECORDS ARCHIVE
             ========================================================================= */}
            {currentView === "completed" && <CompletedView />}

            {/* =========================================================================
              VIEW: CUSTOMERS
             ========================================================================= */}
            {currentView === "customers" && <CustomersView />}

            {/* =========================================================================
              VIEW: DISPATCH
             ========================================================================= */}
            {currentView === "dispatch" && (
              <DispatchView
                key={leadBrandFilter ?? "all"}
                leadBrand={leadBrandFilter}
                initialTab={leadBrandFilter ? "all" : dispatchInitialTab}
                initialTechFilter={leadBrandFilter ? "all" : dispatchInitialTechFilter}
                initialDate={leadBrandFilter ? undefined : dispatchInitialDate}
                initialLeadId={leadBrandFilter ? undefined : dispatchInitialLeadId}
                initialAction={leadBrandFilter ? undefined : dispatchInitialAction}
                onOpenLead={(id: string) => {
                  const lead = leads.find((l) => l.id === id);
                  if (lead) {
                    setEditingLead(lead);
                    setLeadModalOpen(true);
                  }
                }}
              />
            )}

            {/* =========================================================================
              VIEW: SCHEDULE
             ========================================================================= */}
            {currentView === "schedule" && (
              <div className="space-y-2">
                {/* View Mode Tabs: Upcoming Schedule List vs Day Calendar & Route */}
                {scheduleTab === "upcoming" && <div className="sticky top-16 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">{scheduleHeader}</div>}

                {/* Tab 1: Old Schedule View (Upcoming bookings list grouped by date) */}
                {scheduleTab === "upcoming" && (
                  <ScheduleView
                    leads={leads}
                    onBookingsChanged={() => { void loadData({ silent: true }); }}
                    onOpenLead={(id: string, date?: string, action?: "view" | "reschedule", bookingId?: string) => {
                      if (date && action === "view") {
                        setScheduleBookingRequest(null);
                        setScheduleRouteRequest({ date, bookingId });
                        setScheduleTab("calendar");
                      } else {
                        const lead = leads.find((l) => l.id === id);
                        if (lead) {
                          setEditingLead(lead);
                          setLeadModalOpen(true);
                        }
                      }
                    }}
                  />
                )}

                {/* Tab 2: New Schedule Calendar View (Interactive day calendar & map) */}
                {scheduleTab === "calendar" && (
                  <div className="rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs" style={{ height: "calc(100dvh - 110px)", minHeight: 420 }}>
                    <ScheduleCalendarView
                      header={scheduleHeader}
                      initialBooking={scheduleBookingRequest || undefined}
                      initialRoute={scheduleRouteRequest || undefined}
                      onBookingRequestHandled={() => setScheduleBookingRequest(null)}
                      leads={leads}
                      routeLeads={scopedLeads}
                      unassignedLeads={unassignedPlanningLeads}
                      onBookingsChanged={() => { void loadData({ silent: true }); }}
                      onOpenPhotos={openPhotosModal}
                      onEmailCustomer={(id: string) => {
                        const lead = leads.find(item => item.id === id);
                        if (!lead) return;
                        void (async () => {
                          try {
                            const customer = lead.email ? lead : await loadLeadDetails(lead);
                            if (!customer.email) { alert("This customer does not have an email address saved."); return; }
                            await openMessagesModal(customer, "email");
                          } catch (error) {
                            setError(error instanceof Error ? error.message : "Could not open the conversation.");
                          }
                        })();
                      }}
                      onOpenLead={(id: string) => {
                        const lead = leads.find((l) => l.id === id);
                        if (lead) {
                          setEditingLead(lead);
                          setLeadModalOpen(true);
                        }
                      }}
                    />
                  </div>
                )}
              </div>
            )}

            {/* =========================================================================
              VIEW: SERVICE ZONES
             ========================================================================= */}
            {currentView === "content" && canSee("content") && <SiteContentView />}

            {currentView === "settings" && canSee("settings") && (
              <SettingsView section={settingsTab} onSectionChange={section => {
                setSettingsTab(section);
                const url = new URL(window.location.href);
                url.searchParams.set("section", section);
                window.history.replaceState(window.history.state, "", url);
              }} logo={<>
                <h2 className="text-base font-bold text-slate-900">Logo Settings</h2>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center min-h-[80px]">
                <img src={siteLogoUrl} alt="Current logo" className="h-14 w-auto max-w-full object-contain" />
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">Upload a new JPEG or PNG to replace the logo across the website, emails, and PDFs. Changes take effect immediately.</p>
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Upload New Logo</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer shadow-xs"
                  disabled={logoUploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setLogoUploading(true);
                    const fd = new FormData();
                    fd.append("logo", file);
                    fetch("/api/admin/settings/logo", { method: "POST", body: fd })
                      .then((r) => r.json())
                      .then((d) => {
                        if (d.ok) setSiteLogoUrl(`/${d.logoFile}?v=${d.logoVersion}`);
                      })
                      .catch(console.error)
                      .finally(() => setLogoUploading(false));
                  }}
                />
                {logoUploading && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Uploading logo…
                  </div>
                )}
              </div>
              </>} quickbooks={<>
                <h2 className="text-base font-bold text-slate-900">QuickBooks Integration</h2>
              <button type="button" onClick={() => { void loadQboStatus(); }} className="text-xs font-semibold text-blue-600 hover:underline">Refresh connection status</button>
              {qboStatusError ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">{qboStatusError}</p> : null}
              {!qboStatus ? <p className="text-xs text-slate-500">{qboStatusError ? "Connection status unavailable." : "Checking QuickBooks connection…"}</p> : !qboStatus.configured ? (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 leading-relaxed space-y-1">
                  <p className="font-bold">Environment variables not set</p>
                  <p>Add the following to your <code className="bg-amber-100 px-1 rounded">.env.local</code>:</p>
                  <pre className="mt-2 bg-amber-100 rounded p-2 text-[10px] leading-5 overflow-x-auto">{`QBO_CLIENT_ID=your_client_id\nQBO_CLIENT_SECRET=your_client_secret`}</pre>
                  <p className="pt-1">Open the <a href="https://developer.intuit.com/" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-600 underline">Intuit Developer portal</a> → My Hub → App dashboard → Groutix → Keys and credentials. Select Production for your real company, or Development for a sandbox company.</p>
                </div>
              ) : qboStatus.connected ? (
                <div className="space-y-3">
                  <div className="p-3 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2.5 text-xs text-green-800">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-green-600" />
                    <div>
                      <p className="font-bold">Connected to QuickBooks</p>
                      {qboStatus.connectedAt && (
                        <p className="text-green-700 mt-0.5">
                          Since {new Date(qboStatus.connectedAt).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })}
                        </p>
                      )}
                      {qboStatus.realmId && (
                        <p className="text-green-700 mt-0.5">Company ID: {qboStatus.realmId}</p>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">Invoices sent from Groutix are automatically pushed to your QuickBooks company. Customers are created in QBO if they don&apos;t already exist.</p>
                  <button
                    type="button"
                    disabled={qboDisconnecting}
                    onClick={() => {
                      setQboDisconnecting(true);
                      fetch("/api/admin/qbo/disconnect", { method: "POST" })
                        .then(response => {
                          if (!response.ok) throw new Error("Disconnect failed.");
                          setQboStatus((s) => s ? { ...s, connected: false, connectedAt: undefined, realmId: undefined, connectionError: undefined, reconnectRequired: false } : s);
                        })
                        .catch(() => setQboStatusError("Could not disconnect QuickBooks. Please try again."))
                        .finally(() => setQboDisconnecting(false));
                    }}
                    className="w-full py-2 rounded-xl border border-red-200 text-red-600 font-semibold text-xs hover:bg-red-50 transition-colors disabled:opacity-50"
                  >
                    {qboDisconnecting ? "Disconnecting…" : "Disconnect QuickBooks"}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {qboStatus.connectionError && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">{qboStatus.connectionError}</p>}
                  <p className="text-xs text-slate-500 leading-relaxed">Connect your QuickBooks Online account so every invoice you send is automatically created in QBO — customers, line items, and all.</p>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 space-y-1">
                    <p className="font-semibold text-slate-700">Setup checklist</p>
                    {qboStatus?.environment === "sandbox" && (
                      <p className="text-amber-700">Groutix is configured for <span className="font-semibold">sandbox</span>. Use Development credentials and create a sandbox company in the Intuit Developer portal before connecting.</p>
                    )}
                    <p>1. Open the <a href="https://developer.intuit.com/" target="_blank" rel="noopener noreferrer" className="font-medium text-blue-600 underline">Intuit Developer portal</a> → My Hub → App dashboard → Groutix → Keys and credentials.</p>
                    <p>{qboStatus.environment === "sandbox" ? "Choose Development for your test company." : "Choose Production for your real QuickBooks company. Complete Intuit’s production questionnaire if the credentials are locked."}</p>
                    <p>2. Set Redirect URI to:</p>
                    <code className="block mt-1 bg-slate-100 rounded p-1.5 text-[10px] break-all">{qboStatus?.redirectUri || "/api/admin/qbo/callback"}</code>
                    {qboStatus?.redirectUri && typeof window !== "undefined" && !qboStatus.redirectUri.startsWith(window.location.origin) && (
                      <p className="pt-1 text-amber-700">Heads up: this differs from the page you&apos;re on ({window.location.origin}), so Intuit will send you back to the address above. Connect from that host, or register this URI at Intuit.</p>
                    )}
                    <p className="pt-1">3. Set QBO_CLIENT_ID and QBO_CLIENT_SECRET from that same tab in your server environment, and set QBO_ENVIRONMENT={qboStatus.environment}. Restart or redeploy Groutix, then connect below.</p>
                    <p className="pt-1 text-amber-700">If Intuit says “There is no sandbox companies found for the user”, the connection is using Development credentials. For a real company, replace both with Production credentials; changing QBO_ENVIRONMENT alone cannot fix this.</p>
                    <a href="https://developer.intuit.com/app/developer/qbo/docs/get-started/get-client-id-and-client-secret" target="_blank" rel="noopener noreferrer" className="inline-block pt-1 font-medium text-blue-600 underline">Intuit credential setup guide</a>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- an API route that redirects to Intuit's OAuth consent screen, not a page; <Link> would client-side navigate and break the handshake */}
                  <a
                    href="/api/admin/qbo/connect"
                    className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#2CA01C] text-white font-bold text-sm hover:bg-[#239015] transition-colors"
                  >
                    {qboStatus.reconnectRequired ? "Reconnect QuickBooks" : "Connect QuickBooks"}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              </>} />
            )}

            {currentView === "zones" && (
              <ZonesView />
            )}

            {/* =========================================================================
          {/* =========================================================================
              VIEW: TEAM
             ========================================================================= */}
            {currentView === "team" && (
              <TeamView
                isManager={isManager}
                onUsersChanged={setStaff}
                openAsRole={openAsRole}
                openChat={openChat}
                handleDeleteStaff={handleDeleteStaff}
                deletingStaffId={deletingStaffId}
                unread={unread}
              />
            )}

            {currentView === "earnings" && canSee("earnings") && <TeamEarningsView query={globalSearch} onQueryChange={setGlobalSearch} refreshKey={leadModalOpen || invoiceModalOpen} onAddJob={startNewLead} onManageTeam={canSee("team") ? () => navigateTo("team") : undefined} onManageInvoices={async (id: string) => {
              try {
                const response = await fetch(`/api/admin/submissions/${id}`, { cache: "no-store" });
                const result = await response.json();
                if (!response.ok || !result.item) throw new Error("Could not open this job's invoices. It may have been removed.");
                await openInvoiceModal(result.item);
              } catch (error) {
                setEtaToast({ leadId: id, msg: error instanceof Error ? error.message : "Could not open invoices." });
              }
            }} onOpenJob={async (id: string) => {
              try {
                const response = await fetch(`/api/admin/submissions/${id}`, { cache: "no-store" });
                const result = await response.json();
                if (!response.ok || !result.item) throw new Error("Could not open this job. It may have been removed.");
                setEditingLead(result.item); setLeadModalOpen(true);
              } catch (error) {
                setEtaToast({ leadId: id, msg: error instanceof Error ? error.message : "Could not open this job." });
              }
            }} />}

            {currentView === "materials" && canSee("materials") && <MaterialsView query={globalSearch} onQueryChange={setGlobalSearch} />}

            {/* =========================================================================
              VIEW: TECHNICIANS (Field roster — add + dispatch)
             ========================================================================= */}
            {currentView === "technicians" && (
              <TechniciansView
                basePath={basePath}
                techName={techName}
                setTechName={setTechName}
                techEmail={techEmail}
                setTechEmail={setTechEmail}
                handleAddTechnician={handleAddTechnician}
                techBusy={techBusy}
                techError={techError}
                deletingTechId={deletingTechId}
                handleDeleteTechnician={handleDeleteTechnician}
              />
            )}

            {/* =========================================================================
              VIEW: RECYCLE BIN
             ========================================================================= */}
            {currentView === "recyclebin" && <RecycleBinView
              key={`${recycleFilter.leadId || ""}:${Boolean(recycleFilter.unreadOnly)}`}
              onCountChange={setRecycleBinCount} onRepliesChanged={refreshDeletedReplySummary}
              replyCount={archivedUnreadReplyCount} leadId={recycleFilter.leadId} unreadOnly={recycleFilter.unreadOnly}
              onClearFilter={() => navigateTo("recyclebin")}
            />}
            </>}
          </div>
        </main>

        {/* =========================================================================
          MODAL: ADD / EDIT LEAD
         ========================================================================= */}
        {leadModalOpen && (
          <LeadEditModal
            editingLead={editingLead}
            setEditingLead={setEditingLead}
            setLeadModalOpen={setLeadModalOpen}
            handleSaveLead={handleSaveLead}
            addressInputRef={addressInputRef}
            addressDebounceRef={addressDebounceRef}
            fetchAddressSuggestions={fetchAddressSuggestions}
            addressSuggestions={addressSuggestions}
            setAddressSuggestionsOpen={setAddressSuggestionsOpen}
            setAddressDropdownStyle={setAddressDropdownStyle}
            role={role}
            isTechnician={isTechnician}
            isTechnicianName={isTechnicianName}
            assigneeOptions={assigneeOptions}
            logCall={logCall}
          />
        )}

        {/* =========================================================================
          MODAL: QUOTE BUILDER & DOCUMENT PREVIEW
         ========================================================================= */}
        {quoteModalOpen && activeQuoteLead && (
          <div className={`fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex ${quoteFullscreen ? "p-0" : "items-center justify-center p-2 sm:p-4 overflow-hidden"}`}>
            <div className={`bg-white shadow-2xl flex flex-col ${quoteFullscreen ? "w-screen h-dvh rounded-none p-4 sm:p-5 space-y-2.5 overflow-hidden" : "rounded-2xl max-w-7xl w-full h-[94vh] p-4 sm:p-5 space-y-2.5 my-auto overflow-hidden"}`}>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
                <div>
                  <h2 className="text-lg font-black text-slate-900">{isTechnician ? "Create Scope of Work" : "Create & Send " + quoteBrand.name + " Quotation"}</h2>
                  <div className="text-xs text-slate-500">Customer: {activeQuoteLead.name}</div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {/* 3-way layout toggle: Split View (Side-by-Side) | Form Editor | Live Preview */}
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setQuoteViewTab("split")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${quoteViewTab === "split"
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                        }`}
                    >
                      <span>⊞ Split View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuoteViewTab("preview")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${quoteViewTab === "preview"
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                        }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Live Preview (Full View)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuoteViewTab("form")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${quoteViewTab === "form"
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                        }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Form Editor</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => openPhotosModal(activeQuoteLead)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                    title="View customer / inspection photos"
                  >
                    <Camera className="w-4 h-4 text-blue-600" />
                    <span>View Photos{activeQuoteLead.photos && activeQuoteLead.photos.length > 0 ? ` (${activeQuoteLead.photos.length})` : ""}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuoteFullscreen(!quoteFullscreen)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition-colors"
                    title={quoteFullscreen ? "Exit full screen" : "Full screen view"}
                  >
                    {quoteFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                  </button>
                  <button
                    onClick={closeQuoteModal}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/60 p-2 shrink-0">
                <label className="text-xs font-bold text-slate-700">
                  Customer quotes
                  <select aria-label="Customer quotes" value={activeCustomerQuote?._id || ""}
                    disabled={customerQuotesLoading || customerQuoteBusy || !activeCustomerQuote}
                    onChange={event => void changeCustomerQuote(event.target.value)}
                    className="ml-2 max-w-72 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-normal">
                    {!activeCustomerQuote && <option value="">{customerQuotesLoading ? "Loading quotes…" : "Select quote"}</option>}
                    {customerQuotes.map(quote => <option key={quote._id} value={quote._id}>{quote.title} · {quote.values.quoteNumber || "Draft"} · {quote.state}</option>)}
                  </select>
                </label>
                <input aria-label="Quote title" value={customerQuoteTitle} maxLength={120}
                  disabled={customerQuotesLoading || customerQuoteBusy || activeCustomerQuote?.state !== "draft"}
                  onChange={event => setCustomerQuoteTitle(event.target.value)} placeholder="Quote title"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs disabled:bg-slate-100" />
                <button type="button" disabled={customerQuotesLoading || customerQuoteBusy}
                  onClick={() => void changeCustomerQuote()} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">+ New quote</button>
                <button type="button" disabled={customerQuotesLoading || customerQuoteBusy || !activeCustomerQuote}
                  onClick={() => void changeCustomerQuote(undefined, true)} className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 disabled:opacity-50">Duplicate quote</button>
                <button type="button" disabled={customerQuotesLoading || customerQuoteBusy || !activeCustomerQuote || activeCustomerQuote.state === "sending"}
                  onClick={() => void deleteSelectedCustomerQuote()} className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">
                  <Trash2 className="h-3.5 w-3.5" /> Delete quote
                </button>
                {activeCustomerQuote && activeCustomerQuote.state !== "draft" && <span className="text-xs text-slate-600">This quote is {activeCustomerQuote.state}. Duplicate it to make changes.</span>}
              </div>

              <div className={`grid auto-rows-fr gap-6 text-xs p-1 flex-1 min-h-0 overflow-hidden ${quoteViewTab === "split"
                ? "grid-cols-1 md:grid-cols-2"
                : "grid-cols-1"
                }`}>
                {/* Left Column: Quote Form Controls */}
                {(quoteViewTab === "split" || quoteViewTab === "form") && (
                  <div className="min-h-0 min-w-0 pr-1 h-full overflow-y-auto overscroll-contain" tabIndex={0} aria-label="Quote details">
                    <fieldset disabled={customerQuotesLoading || customerQuoteBusy || !activeCustomerQuote || activeCustomerQuote.state !== "draft"} className="space-y-4 min-w-0">
                    {/* Customer Request & Selected Services Details Card */}
                    <div className="p-3.5 rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50/90 via-slate-50 to-indigo-50/50 space-y-2.5">
                      {!isTechnician && <>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
                          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                          <span>Customer Request & Selected Services</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setQuoteItems(quoteMatches.items)}
                          disabled={quoteMatches.items.length === 0}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[11px] hover:bg-blue-700 transition-colors shadow-2xs cursor-pointer"
                          title="Replace the current quote items with suggestions from the checklist"
                        >
                          Auto-Match All Items
                        </button>
                      </div>
                      {quoteMatchLibraryUnavailable && <p role="status" className="text-xs text-amber-800">Saved library prices are unavailable. Check prices before sending.</p>}
                      {quoteMatches.unmatched.length > 0 && (
                        <p className="text-xs text-amber-800"><strong>No matching item code</strong> · {quoteMatches.unmatched.join(", ")}</p>
                      )}

                      <section className="space-y-2 rounded-lg border border-blue-200 bg-white p-3 text-xs text-slate-700">
                        <h4 className="font-bold text-slate-900">Customer checklist</h4>
                        {writtenQuoteChecklist || detailedQuoteChecklist ? (
                          <>
                            {writtenQuoteChecklist && <p className="whitespace-pre-wrap break-words leading-relaxed">{writtenQuoteChecklist}</p>}
                            {detailedQuoteChecklist && <p className="whitespace-pre-wrap break-words leading-relaxed">{detailedQuoteChecklist}</p>}
                          </>
                        ) : (
                          <>
                            <p className="text-slate-600">Detailed checklist answers are unavailable for this request.</p>
                            <dl className="space-y-1">
                              {([
                                ["Work requested", parseCustomerServices(activeQuoteLead.service || activeQuoteLead.enquiry).join(", ")],
                                ["Areas", activeQuoteLead.areas],
                                ["Leaking", activeQuoteLead.leaking],
                                ["Damaged tiles", activeQuoteLead.damagedTiles],
                              ] as const).filter(([, value]) => value).map(([label, value]) => (
                                <div key={label} className="flex flex-wrap gap-x-2">
                                  <dt className="font-semibold">{label}</dt>
                                  <dd>{value}</dd>
                                </div>
                              ))}
                            </dl>
                          </>
                        )}
                      </section>
                      </>}

                      {/* Field Inspection Report Summary */}
                      <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-teal-200 text-xs">
                        <div className="flex items-center gap-2">
                          <ClipboardList className="w-4 h-4 text-teal-700 shrink-0" />
                          <div>
                            <span className="font-bold text-slate-900">Field Inspection Report: </span>
                            <span className={activeQuoteLead.inspectionReport ? "text-emerald-700 font-semibold" : "text-slate-500"}>
                              {activeQuoteLead.inspectionReport
                                ? `${activeQuoteLead.inspectionReport.status === "completed" ? "Completed" : "Draft saved"} by ${activeQuoteLead.inspectionReport.inspectorName || "Inspector"}`
                                : "Not filled yet"}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openInspectionModal(activeQuoteLead)}
                          className="px-2.5 py-1 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          {activeQuoteLead.inspectionReport ? "View Findings" : "Open Form"}
                        </button>
                      </div>

                      {/* Job & Customer Photos Picture Option */}
                      <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-blue-200 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <Camera className="w-4 h-4 text-blue-600 shrink-0" />
                          <div className="truncate">
                            <span className="font-bold text-slate-900">Job & Customer Photos: </span>
                            <span className="text-slate-600 font-semibold">
                              {activeQuoteLead.photos && activeQuoteLead.photos.length > 0
                                ? `${activeQuoteLead.photos.length} photo${activeQuoteLead.photos.length === 1 ? "" : "s"} available`
                                : "No photos uploaded yet"}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {activeQuoteLead.photos && activeQuoteLead.photos.length > 0 && (
                            <div className="flex items-center gap-1">
                              {activeQuoteLead.photos.slice(0, 3).map((p, pIdx) => {
                                const url = p.secureUrl || p.url || p.dataUrl || "";
                                return (
                                  <button
                                    key={pIdx}
                                    type="button"
                                    onClick={() => openPhotosModal(activeQuoteLead)}
                                    className="w-7 h-7 rounded border border-slate-200 overflow-hidden hover:opacity-80 transition-opacity cursor-pointer"
                                    title={p.name || "View photo"}
                                  >
                                    <img src={url} alt={p.name || ""} className="w-full h-full object-cover" />
                                  </button>
                                );
                              })}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => openPhotosModal(activeQuoteLead)}
                            className="px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-300 text-[11px] font-bold cursor-pointer shrink-0"
                          >
                            {activeQuoteLead.photos && activeQuoteLead.photos.length > 0 ? "View Pictures" : "+ Add Pictures"}
                          </button>
                        </div>
                      </div>

                      {/* Customer Enquiry / Message */}
                      {customerMessage && (
                        <div className="p-2 rounded-lg bg-white/90 border border-slate-200/80 text-[11px] text-slate-700 space-y-0.5">
                          <div className="text-[10px] font-bold text-slate-400">Customer Note / Message:</div>
                          <div className="italic leading-relaxed whitespace-pre-wrap">
                            &ldquo;{customerMessage}&rdquo;
                          </div>
                        </div>
                      )}

                    </div>

                    <QuoteLeadDetailsForm lead={activeQuoteLead} onChange={setActiveQuoteLead} />

                    {/* Overarching Job Description / Scope Overview (Editable with formatting) */}
                    <div className="space-y-1.5 p-3 rounded-xl border border-slate-200 bg-white shadow-2xs">
                      <div className="flex items-center justify-between flex-wrap gap-1">
                        <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                          <span>Job Description / Scope Overview</span>
                          <span className="text-[10px] text-slate-400 font-normal">(Page 1 of Quote)</span>
                        </label>
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="text-[9px] font-bold text-slate-400">Format:</span>
                          <button
                            type="button"
                            onClick={() => applyScopeOverviewFormatting("bold")}
                            className="px-2 py-0.5 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 text-[10px] font-black text-slate-900 cursor-pointer shadow-2xs"
                            title="Bold (**text**)"
                          >
                            B
                          </button>
                          <button
                            type="button"
                            onClick={() => applyScopeOverviewFormatting("italic")}
                            className="px-2 py-0.5 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 text-[10px] font-bold italic text-slate-900 cursor-pointer shadow-2xs"
                            title="Italic (*text*)"
                          >
                            I
                          </button>
                          <button
                            type="button"
                            onClick={() => applyScopeOverviewFormatting("underline")}
                            className="px-2 py-0.5 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 text-[10px] font-bold underline text-slate-900 cursor-pointer shadow-2xs"
                            title="Underline (<u>text</u>)"
                          >
                            U
                          </button>
                          <button
                            type="button"
                            onClick={() => applyScopeOverviewFormatting("bullet")}
                            className="px-2 py-0.5 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 text-[10px] font-bold text-slate-900 cursor-pointer shadow-2xs"
                            title="Insert Bullet Point"
                          >
                            • Bullet
                          </button>
                          <button
                            type="button"
                            onClick={() => applyScopeOverviewFormatting("custom")}
                            className="px-2 py-0.5 rounded border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-[10px] font-bold text-emerald-800 cursor-pointer shadow-2xs"
                            title="Append custom addition note"
                          >
                            + Custom Addition
                          </button>
                        </div>
                      </div>
                      <textarea
                        id="quote-scope-overview"
                        rows={2}
                        value={quoteScope}
                        onChange={(e) => setQuoteScope(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg text-xs text-black leading-relaxed font-normal focus:border-blue-400 focus:outline-none"
                        placeholder="Provide overarching job description or custom scope summary (supports **bold**, *italic*, <u>underline</u>)..."
                      />
                    </div>

                    {/* Items */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-800 text-sm">Quote Items ({quoteItems.length})</div>
                          {activeQuoteLead && <DocumentDeliveryStatus label="Quote" {...quoteDeliveryTimes(leads.find(lead => lead.id === activeQuoteLead.id) || activeQuoteLead)} />}
                          <p className="text-[10px] text-slate-500">Drag the handle to reorder items. Use ↑ / ↓ on the handle with a keyboard.</p>
                          <span role="status" className="sr-only">{quoteOrderNotice}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <TemplatePicker
                            flexiOnly={activeQuoteLead?.leadBrand === "groutncaulk"}
                            showItemCodeChecklist={!isTechnician}
                            onSelectTemplate={(t) => {
                              if (t) {
                                setQuoteItems([
                                  ...quoteItems,
                                  {
                                    templateNo: t.no,
                                    code: t.code,
                                    service: t.service,
                                    scope: t.scope,
                                    price: Number(t.price) || 0,
                                    qty: 1
                                  }
                                ]);
                              } else {
                                setQuoteItems([
                                  ...quoteItems,
                                  {
                                    templateNo: "",
                                    code: "",
                                    service: "Custom Service Item",
                                    scope: "",
                                    price: 0,
                                    qty: 1
                                  }
                                ]);
                              }
                            }}
                            buttonLabel="Search Library"
                            triggerClassName="flex items-center gap-1 px-2.5 py-1 bg-blue-600 text-white font-bold text-xs rounded-lg hover:bg-blue-700 shadow-2xs transition-colors cursor-pointer"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setQuoteItems([
                                ...quoteItems,
                                { templateNo: "", code: "", service: "Custom Service Item", scope: "• Detailed scope of works...", price: 0, qty: 1 }
                              ])
                            }
                            className="px-2.5 py-1 bg-slate-100 text-slate-700 border border-slate-300 font-bold rounded-lg hover:bg-slate-200 text-xs transition-colors cursor-pointer shadow-2xs"
                          >
                            + Add Custom Item
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setQuoteItems([
                                ...quoteItems,
                                { templateNo: "", code: "EXTRA", service: "Custom Addition / Extra Work", scope: "• Custom addition as requested by customer", price: 0, qty: 1 }
                              ])
                            }
                            className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-300 font-bold rounded-lg hover:bg-emerald-100 text-xs transition-colors cursor-pointer shadow-2xs"
                          >
                            + Custom Addition
                          </button>
                        </div>
                      </div>

                      {/* Spreadsheet-style items table (Item Code | Item Name | Qty | Price | Total) */}
                      <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full table-fixed border-collapse text-xs" style={{ minWidth: 820 }}>
                          <colgroup>
                            <col style={{ width: 36 }} />
                            <col style={{ width: 136 }} />
                            <col />
                            <col style={{ width: 56 }} />
                            <col style={{ width: 95 }} />
                            <col style={{ width: 95 }} />
                            <col style={{ width: 68 }} />
                          </colgroup>
                          <thead>
                            <tr className="bg-slate-100 text-slate-700 text-left">
                              <th className="py-2 px-2 font-bold text-center">#</th>
                              <th className="py-2 px-2 font-bold">Item Code</th>
                              <th className="py-2 px-2 font-bold">Item Name</th>
                              <th className="py-2 px-2 font-bold text-center">Qty</th>
                              {!isTechnician && (
                                <>
                                  <th className="py-2 px-2 font-bold text-right">
                                    {quoteTaxMode === "none" ? "Price" : quoteTaxMode === "exclusive" ? "Price (ex GST)" : "Entered price (inc GST)"}
                                  </th>
                                  <th className="py-2 px-2 font-bold text-right">
                                    {quoteTaxMode === "none" ? "Total" : "Total (ex GST)"}
                                  </th>
                                </>
                              )}
                              <th className="py-2 px-2 text-center font-bold text-slate-500">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {quoteItems.map((item, idx) => (
                              <tr key={idx}
                                onDragOver={(event) => {
                                  if (quoteDragFrom.current === null || savingTemplateIndex !== null) return;
                                  event.preventDefault();
                                  event.dataTransfer.dropEffect = "move";
                                  setQuoteDropIndex(idx);
                                }}
                                onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setQuoteDropIndex(null); }}
                                onDrop={(event) => {
                                  if (quoteDragFrom.current === null) return;
                                  event.preventDefault();
                                  moveQuoteItem(quoteDragFrom.current, idx);
                                  clearQuoteDrag();
                                }}
                                className={`align-top transition-colors ${quoteDropIndex === idx ? "bg-blue-50 outline-2 outline-blue-400 -outline-offset-2" : "bg-white hover:bg-slate-50/70"}`}>
                                <td className="py-2 px-1 text-center font-black text-slate-400">
                                  <button type="button" draggable={quoteItems.length > 1 && savingTemplateIndex === null}
                                    disabled={quoteItems.length < 2 || savingTemplateIndex !== null}
                                    aria-label={`Move quote item ${idx + 1}`}
                                    title="Drag to another item position, or use arrow keys"
                                    onDragStart={(event) => {
                                      quoteDragFrom.current = idx;
                                      event.dataTransfer.setData("application/x-groutix-quote-item", String(idx));
                                      event.dataTransfer.effectAllowed = "move";
                                      const row = event.currentTarget.closest("tr");
                                      if (row) event.dataTransfer.setDragImage(row, 15, 15);
                                    }}
                                    onDragEnd={clearQuoteDrag}
                                    onKeyDown={(event) => {
                                      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                                      event.preventDefault();
                                      const to = idx + (event.key === "ArrowUp" ? -1 : 1);
                                      if (to < 0 || to >= quoteItems.length) return;
                                      moveQuoteItem(idx, to);
                                      const tbody = event.currentTarget.closest("tbody");
                                      requestAnimationFrame(() => (tbody?.rows[to]?.querySelector('[aria-label^="Move quote item"]') as HTMLButtonElement | null)?.focus());
                                    }}
                                    className="inline-flex flex-col items-center gap-0.5 p-1 rounded hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-blue-500 cursor-grab active:cursor-grabbing disabled:opacity-40 disabled:cursor-default">
                                    <GripHorizontal className="w-3.5 h-3.5" />
                                    <span>{idx + 1}</span>
                                  </button>
                                </td>

                                {/* Item Code — template picker */}
                                <td className="py-2 px-2">
                                  <TemplatePicker
                            flexiOnly={activeQuoteLead?.leadBrand === "groutncaulk"}
                                    showItemCodeChecklist={!isTechnician}
                                    selectedTemplateNo={item.templateNo}
                                    selectedTemplateCode={item.code}
                                    emptyLabel={item.service && item.service !== "Custom Service Item" ? "Manual item" : undefined}
                                    onSelectTemplate={(t) => {
                                      const updated = [...quoteItems];
                                      if (t) {
                                        const normalizedScope = (t.scope || "")
                                          .split("\n")
                                          .map((line) => line.replace(/^o\s+/, "• "))
                                          .join("\n");
                                        updated[idx] = {
                                          ...updated[idx],
                                          templateNo: t.no,
                                          code: t.code,
                                          service: t.service,
                                          scope: normalizedScope,
                                          price: Number(t.price) || 0
                                        };
                                      } else {
                                        updated[idx] = {
                                          ...updated[idx],
                                          templateNo: "",
                                          code: ""
                                        };
                                      }
                                      setQuoteItems(updated);
                                    }}
                                  />
                                </td>

                                {/* Item Name — editable title + scope */}
                                <td className="py-2 px-2 space-y-1.5">
                                  <input
                                    type="text"
                                    value={item.service || ""}
                                    onChange={(e) => {
                                      const updated = [...quoteItems];
                                      updated[idx].service = e.target.value;
                                      setQuoteItems(updated);
                                    }}
                                    className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-black"
                                    placeholder="Service title..."
                                  />
                                  <div className="rounded-lg border border-slate-200 overflow-hidden focus-within:border-blue-400">
                                    <div className="flex items-center justify-between gap-1 px-2 py-1 bg-slate-100/90 border-b border-slate-200 text-[10px]">
                                      <span className="text-slate-500 font-bold uppercase text-[9px]">Scope Format:</span>
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => applyItemScopeFormatting(idx, "bold")}
                                          className="px-1.5 py-0.5 bg-white hover:bg-slate-200 border border-slate-300 rounded font-black text-slate-900 cursor-pointer shadow-2xs"
                                          title="Bold (**text**)"
                                        >
                                          B
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => applyItemScopeFormatting(idx, "italic")}
                                          className="px-1.5 py-0.5 bg-white hover:bg-slate-200 border border-slate-300 rounded font-bold italic text-slate-900 cursor-pointer shadow-2xs"
                                          title="Italic (*text*)"
                                        >
                                          I
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => applyItemScopeFormatting(idx, "underline")}
                                          className="px-1.5 py-0.5 bg-white hover:bg-slate-200 border border-slate-300 rounded font-bold underline text-slate-900 cursor-pointer shadow-2xs"
                                          title="Underline (<u>text</u>)"
                                        >
                                          U
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => applyItemScopeFormatting(idx, "bullet")}
                                          className="px-1.5 py-0.5 bg-white hover:bg-slate-200 border border-slate-300 rounded font-bold text-slate-900 cursor-pointer shadow-2xs"
                                          title="Bullet Point (• item)"
                                        >
                                          • List
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => applyItemScopeFormatting(idx, "number")}
                                          className="px-1.5 py-0.5 bg-white hover:bg-slate-200 border border-slate-300 rounded font-bold text-slate-900 cursor-pointer shadow-2xs"
                                          title="Numbered Step (1. item)"
                                        >
                                          1. Step
                                        </button>
                                      </div>
                                    </div>
                                    <textarea
                                      id={`quote-scope-${idx}`}
                                      rows={Math.max(4, (item.scope || "").split("\n").length + 1)}
                                      value={item.scope || ""}
                                      onChange={(e) => {
                                        const updated = [...quoteItems];
                                        updated[idx].scope = e.target.value
                                          .split("\n")
                                          .map((line) => line.replace(/^o\s+/, "• "))
                                          .join("\n");
                                        setQuoteItems(updated);
                                      }}
                                      className="w-full p-2 bg-white text-[11px] leading-relaxed text-black font-normal outline-none focus:bg-white resize-y"
                                      placeholder="Detailed scope of works (supports **bold**, *italic*, <u>underline</u>, • bullets)..."
                                    />
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 pt-1">
                                    {item.templateNo && item.code && <button type="button"
                                      onClick={() => handleSaveQuoteItemToLibrary(idx, "replace")}
                                      disabled={savingTemplateIndex !== null}
                                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50">
                                      <Save className="h-3 w-3" />Update library item
                                    </button>}
                                    <button type="button" onClick={() => handleSaveQuoteItemToLibrary(idx, "new")}
                                      disabled={savingTemplateIndex !== null}
                                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">
                                      <BookmarkPlus className="h-3 w-3" />Save as new item
                                    </button>
                                    {savingTemplateIndex === idx && <Loader2 className="h-3 w-3 animate-spin text-blue-600" />}
                                  </div>
                                </td>

                                {/* Qty */}
                                <td className="py-2 px-2">
                                  <input
                                    type="number"
                                    min="1"
                                    value={item.qty || 1}
                                    onChange={(e) => {
                                      const updated = [...quoteItems];
                                      updated[idx].qty = parseInt(e.target.value, 10) || 1;
                                      setQuoteItems(updated);
                                    }}
                                    className="w-full p-1.5 bg-white border border-slate-200 rounded-lg font-bold text-xs text-center"
                                  />
                                </td>

                                {/* Price */}
                                {!isTechnician && (
                                  <td className="py-2 px-2">
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      placeholder="Enter price"
                                      value={item.price ? Number(Number(item.price).toFixed(2)) : ""}
                                      onChange={(e) => {
                                        const updated = [...quoteItems];
                                        updated[idx].price = parseFloat(e.target.value) || 0;
                                        setQuoteItems(updated);
                                      }}
                                      className="w-full p-1.5 bg-white border border-slate-200 rounded-lg font-bold text-xs text-right"
                                    />
                                    {quoteTaxMode === "inclusive" && (
                                      <div className="mt-1 text-right text-[10px] text-slate-600">
                                        Unit price (ex GST): <span className="font-semibold">${quoteUnitPriceExGst(item.price, quoteTaxMode, quoteTaxRate).toFixed(2)}</span>
                                      </div>
                                    )}
                                  </td>
                                )}

                                {/* Total */}
                                {!isTechnician && (
                                  <td className="py-2 px-2 text-right font-bold text-slate-900 whitespace-nowrap">
                                    ${(
                                      (quoteUnitPriceExGst(item.price, quoteTaxMode, quoteTaxRate) * Number(item.qty || 1))
                                    ).toFixed(2)}
                                  </td>
                                )}

                                {/* Remove */}
                                <td className="py-2 px-2 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    {quoteItems.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => setQuoteItems(quoteItems.filter((_, i) => i !== idx))}
                                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer shadow-2xs"
                                        title="Remove item"
                                        disabled={savingTemplateIndex !== null}
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                  {templateSaveFeedback?.idx === idx && (
                                    <div
                                      className={`mt-1 text-[9px] font-bold leading-tight ${
                                        templateSaveFeedback.ok ? "text-emerald-600" : "text-rose-600"
                                      }`}
                                    >
                                      {templateSaveFeedback.message}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Tax inclusive / exclusive toggle under price button */}
                      {!isTechnician && (
                        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/90 shadow-2xs">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-800">Tax Pricing:</span>
                            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-white shadow-2xs">
                              <button
                                type="button"
                                onClick={() => changeQuoteTaxMode("exclusive")}
                                className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${quoteTaxMode === "exclusive"
                                  ? "bg-blue-600 text-white shadow-2xs"
                                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                                  }`}
                              >
                                Tax Exclusive (+{quoteTaxRate}% GST)
                              </button>
                              <button
                                type="button"
                                onClick={() => changeQuoteTaxMode("inclusive")}
                                className={`px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${quoteTaxMode === "inclusive"
                                  ? "bg-blue-600 text-white shadow-2xs"
                                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                                  }`}
                              >
                                Tax Inclusive (GST Inc)
                              </button>
                            </div>
                          </div>
                          <div className="text-[11px] font-semibold">
                            {quoteTaxMode === "exclusive" ? (
                              <span className="text-amber-700 font-bold">• GST is added on top of the unit prices and totals above.</span>
                            ) : quoteTaxMode === "none" ? (
                              <span className="text-slate-600 font-bold">• No Tax Applied</span>
                            ) : (
                              <span className="text-emerald-700 font-bold">• Enter prices including GST. Unit prices and line totals excluding GST are shown separately.</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Tax Settings */}
                    {!isTechnician && (
                      <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                        <div className="font-bold text-slate-800 text-xs">Tax Calculation Settings</div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[11px] font-semibold text-slate-500 block mb-0.5">Tax Mode</label>
                            <select
                              value={quoteTaxMode}
                              onChange={(e) => changeQuoteTaxMode(e.target.value as "inclusive" | "exclusive" | "none")}
                              className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                            >
                              <option value="inclusive">GST Inclusive (prices include tax)</option>
                              <option value="exclusive">GST Exclusive (tax added on top)</option>
                              <option value="none">No Tax</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[11px] font-semibold text-slate-500 block mb-0.5">GST Rate</label>
                            <select
                              value={quoteTaxRate}
                              onChange={(e) => setQuoteTaxRate(Number(e.target.value))}
                              className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                            >
                              <option value="10">10%</option>
                              <option value="0">0%</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-900 block text-xs">Quote Conditions / Special Notes</label>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => applyTermsFormatting("bold")}
                            className="px-1.5 py-0.5 bg-white hover:bg-slate-200 border border-slate-300 rounded font-black text-slate-900 text-[10px] cursor-pointer shadow-2xs"
                            title="Bold (**text**)"
                          >
                            B
                          </button>
                          <button
                            type="button"
                            onClick={() => applyTermsFormatting("italic")}
                            className="px-1.5 py-0.5 bg-white hover:bg-slate-200 border border-slate-300 rounded font-bold italic text-slate-900 text-[10px] cursor-pointer shadow-2xs"
                            title="Italic (*text*)"
                          >
                            I
                          </button>
                          <button
                            type="button"
                            onClick={() => applyTermsFormatting("underline")}
                            className="px-1.5 py-0.5 bg-white hover:bg-slate-200 border border-slate-300 rounded font-bold underline text-slate-900 text-[10px] cursor-pointer shadow-2xs"
                            title="Underline (<u>text</u>)"
                          >
                            U
                          </button>
                          <button
                            type="button"
                            onClick={() => applyTermsFormatting("bullet")}
                            className="px-1.5 py-0.5 bg-white hover:bg-slate-200 border border-slate-300 rounded font-bold text-slate-900 text-[10px] cursor-pointer shadow-2xs"
                            title="Bullet point"
                          >
                            • Bullet
                          </button>
                        </div>
                      </div>
                      <textarea
                        id="quote-terms-textarea"
                        rows={3}
                        value={quoteTerms}
                        onChange={(e) => setQuoteTerms(e.target.value)}
                        className="w-full p-2.5 border border-slate-200 rounded-xl text-black font-normal"
                        placeholder="Enter conditions or special notes (supports **bold**, *italic*, <u>underline</u>)..."
                      />
                    </div>
                    </fieldset>
                  </div>
                )}

                {/* Right Column: Branded Quotation Document Preview (Matches official 10-page layout) */}
                {(quoteViewTab === "split" || quoteViewTab === "preview") && (
                  <div className={`border border-slate-300 rounded-xl p-6 bg-white shadow-sm font-sans space-y-4 min-h-0 h-full overflow-y-auto overscroll-contain ${quoteViewTab === "preview" ? "max-w-4xl mx-auto w-full" : "min-w-0"}`}>
                    {/* Live Document Preview Header Bar */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200 shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-blue-600" />
                          Live Document Preview (Official 10-Page Template)
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                          Live
                        </span>
                      </div>
                      {quoteViewTab === "split" && (
                        <button
                          type="button"
                          onClick={() => setQuoteViewTab("preview")}
                          className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer transition-colors"
                          title="Expand to full screen document preview"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>Full Preview View</span>
                        </button>
                      )}
                      {quoteViewTab === "preview" && (
                        <button
                          type="button"
                          onClick={() => setQuoteViewTab("form")}
                          className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg cursor-pointer transition-colors"
                        >
                          <span>← Back to Form Editor</span>
                        </button>
                      )}
                    </div>

                    {/* 1. Header: Logo (left) & Right-Aligned Address + Gold Quote + ACN + Quote # + Date */}
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <img
                          src={activeQuoteLead.leadBrand === "groutncaulk" ? quoteBrand.logo : siteLogoUrl}
                          alt={quoteBrand.name}
                          className="h-11 w-auto object-contain"
                        />
                      </div>
                      <div className="text-right text-[10.5px] leading-tight text-slate-700 space-y-0.5">
                        <div>Melbourne</div>
                        <div>VIC</div>
                        <div>{quoteBrand.phone}</div>
                        <div>{quoteBrand.email}</div>
                        <div className="pt-2 font-bold text-base text-[#d4af37]">Quote</div>
                        <div className="font-bold text-slate-900">{quoteBrand.registration}</div>
                        <div className="pt-1.5 text-slate-900">Quote # {activeCustomerQuote?.values.quoteNumber || activeQuoteLead.quoteNumber || "DRAFT"}</div>
                        <div className="text-slate-600">{new Date().toLocaleDateString("en-AU", { timeZone: "Australia/Sydney", day: "2-digit", month: "short", year: "numeric" })}</div>
                      </div>
                    </div>

                    {/* 2. Customer Details / Billing Address («job.instantpost_billing_address») */}
                    <div className="text-[11px] leading-relaxed text-slate-800 pt-3">
                      <div className="font-bold text-slate-900">{activeQuoteLead.name || "Customer Name"}</div>
                      {activeQuoteLead.address && <div>{activeQuoteLead.address}</div>}
                      {(activeQuoteLead.phone || activeQuoteLead.email) && (
                        <div className="text-slate-500 text-[10.5px]">
                          {[activeQuoteLead.phone, activeQuoteLead.email].filter(Boolean).join(" • ")}
                        </div>
                      )}
                    </div>

                    {/* 3. JOB DESCRIPTION («job.work_done_description») */}
                    <div className="pt-2 space-y-1">
                      <div className="font-bold text-slate-900 text-[11px] uppercase tracking-wide">JOB DESCRIPTION:</div>
                      <div className="text-[11px] text-black whitespace-pre-wrap leading-relaxed font-normal">
                        {renderFormattedText(quoteScope || activeQuoteLead.quoteScope || activeQuoteLead.message || activeQuoteLead.enquiry || "Tile regrouting and waterproof resealing works as specified.")}
                      </div>
                    </div>

                    {/* 4. Table: DESCRIPTION | QTY | UNIT PRICE | TOTAL PRICE with light-gray bar */}
                    <table className="w-full text-left text-[11px] border-collapse mt-2">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-bold uppercase text-[9.5px]">
                          <th className="py-2 px-2.5">DESCRIPTION</th>
                          <th className="py-2 px-2.5 text-right">QTY</th>
                          {!isTechnician && (
                            <>
                              <th className="py-2 px-2.5 text-right">
                                {quoteTaxMode === "none" ? "UNIT PRICE" : "UNIT PRICE (EX GST)"}
                              </th>
                              <th className="py-2 px-2.5 text-right">
                                {quoteTaxMode === "none" ? "TOTAL PRICE" : "TOTAL (EX GST)"}
                              </th>
                            </>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {quoteItems.map((item, i) => (
                          <tr key={i}>
                            <td className="py-2.5 px-2.5">
                              {item.code && <div className="text-[9px] font-bold text-blue-700">{item.code}</div>}
                              <div className="font-bold text-black text-xs">{renderFormattedText(item.service)}</div>
                              {item.scope && !isRedundantScope(item.service, item.scope) && (
                                <ul className="mt-1 space-y-0.5">
                                  {item.scope.split("\n").filter(l => l.trim()).map((line, li) => {
                                    const clean = line.replace(/^[•o]\s*/, "").trim();
                                    if (isQuoteScopeHeading(clean)) {
                                      return <li key={li} className="pt-1 text-[10px] text-black font-bold">{clean}</li>;
                                    }
                                    return (
                                      <li key={li} className="flex items-start gap-1 text-[10px] text-black leading-snug font-normal">
                                        <span className="shrink-0 text-black font-bold mt-px">•</span>
                                        <span>{renderFormattedText(clean)}</span>
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </td>
                            <td className="py-2.5 px-2.5 text-right">{item.qty || 1}</td>
                            {!isTechnician && (
                              <>
                                <td className="py-2.5 px-2.5 text-right">${quoteUnitPriceExGst(item.price, quoteTaxMode, quoteTaxRate).toFixed(2)}</td>
                                <td className="py-2.5 px-2.5 text-right font-bold text-black">
                                  ${(
                                    quoteUnitPriceExGst(item.price, quoteTaxMode, quoteTaxRate) * Number(item.qty || 1)
                                  ).toFixed(2)}
                                </td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {!isTechnician && <QuoteCuringNotice />}

                    {/* 5. Totals with Round Figure Final Price */}
                    {!isTechnician && (
                      <div className="pt-3 flex flex-col items-end text-xs space-y-1 text-slate-800">
                        <div className="flex justify-end gap-6">
                          <span className="text-slate-600 font-medium">SUBTOTAL:</span>
                          <span className="w-24 text-right font-semibold">${quoteTotals().subtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-end gap-6">
                          <span className="text-slate-600 font-medium">GST ({quoteTaxRate}%):</span>
                          <span className="w-24 text-right font-semibold">${quoteTotals().gst.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-end gap-6 pt-1 text-sm font-black text-slate-900 border-t border-slate-200">
                          <span>TOTAL:</span>
                          <span className="w-24 text-right tabular-nums">${quoteTotals().total.toFixed(2)}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-medium pt-0.5">
                          (Round figure: ${quoteTotals().total} {quoteTaxMode === "exclusive" ? "ex-tax + GST" : "inc GST"})
                        </div>
                      </div>
                    )}

                    {/* 6. Centered «final_note» in solid black font */}
                    <div className="pt-4 text-center">
                      <div className="text-[10px] text-black font-medium leading-relaxed">
                        {renderFormattedText(quoteTerms && quoteTerms.length < 500 && !/^Groutix terms/i.test(quoteTerms)
                          ? quoteTerms
                          : activeQuoteLead.leadBrand === "groutncaulk" ? "Grout & Caulk terms and conditions apply." : DEFAULT_QUOTE_CONDITIONS)}
                      </div>
                    </div>

                    {/* 7. Full Text of All 20 Terms & Conditions Clauses Preview */}
                    {activeQuoteLead.leadBrand === "groutncaulk" ? (
                      <a className="text-xs font-semibold text-blue-700 underline" href={quoteBrand.termsUrl} target="_blank" rel="noreferrer">
                        Grout &amp; Caulk Terms &amp; Conditions
                      </a>
                    ) : <div className="border-t border-slate-200 pt-4 space-y-3">
                      <div className="bg-amber-50/70 border border-amber-200/80 rounded-lg p-2.5 text-[10.5px] text-amber-950 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#b8860b]">✓ 10-Page Quotation Template Active</span>
                          <span className="text-[10px] text-slate-600">All 20 Clauses &amp; Signature block printed in PDF (No external terms links)</span>
                        </div>
                      </div>

                      <details className="text-[11px] bg-slate-50 p-3 rounded-lg border border-slate-200">
                        <summary className="font-bold text-slate-800 cursor-pointer hover:text-blue-600 select-none">
                          Preview All 20 Terms &amp; Conditions Clauses (Pages 2–10)
                        </summary>
                        <div className="mt-3 text-[10px] text-slate-700 space-y-2 whitespace-pre-wrap max-h-60 overflow-y-auto font-mono bg-white p-2.5 rounded border border-slate-200">
                          {GROUTIX_QUOTE_TERMS}
                        </div>
                      </details>
                    </div>}
                  </div>
                )}
              </div>

              {/* Keep the editor totals visible while scrolling through quote items. */}
              {!isTechnician && quoteViewTab !== "preview" && activeCustomerQuote && !customerQuotesLoading && (() => {
                const totals = quoteTotals();
                return (
                  <div aria-label="Quote totals" className="shrink-0 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5">
                    <dl className="flex flex-wrap items-center justify-end gap-x-6 gap-y-2 text-xs tabular-nums">
                      <div className="flex items-center gap-2">
                        <dt className="text-slate-600">Subtotal{quoteTaxMode !== "none" ? " (ex GST)" : ""}</dt>
                        <dd className="font-semibold text-slate-900">AUD ${totals.subtotal.toFixed(2)}</dd>
                      </div>
                      <div className="flex items-center gap-2">
                        <dt className="text-slate-600">{quoteTaxMode === "none" ? "GST (not applied)" : `GST (${quoteTaxRate}%)`}</dt>
                        <dd className="font-semibold text-slate-900">AUD ${totals.gst.toFixed(2)}</dd>
                      </div>
                      <div className="flex items-center gap-3 text-sm font-bold text-blue-950">
                        <dt>Quote total{quoteTaxMode !== "none" ? " (inc GST)" : ""}</dt>
                        <dd><output aria-label="Quote total">AUD ${totals.total.toFixed(2)}</output></dd>
                      </div>
                    </dl>
                    <p className="mt-1 text-right text-[10px] text-slate-500">Final total rounded to the nearest dollar, as shown in the live preview.</p>
                  </div>
                );
              })()}

              {/* Bottom Actions Bar */}
              <div inert={customerQuotesLoading || customerQuoteBusy || !activeCustomerQuote} className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 shrink-0 bg-white z-10">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuoteViewTab(quoteViewTab === "preview" ? "form" : "preview")}
                    className="flex items-center gap-1.5 px-3.5 py-2 border border-blue-200 bg-blue-50/80 hover:bg-blue-100 rounded-xl font-bold text-blue-800 text-xs cursor-pointer shadow-2xs transition-colors"
                  >
                    <Eye className="w-4 h-4 text-blue-600" />
                    <span>{quoteViewTab === "preview" ? "Exit Full Preview" : "View Full Quote Preview"}</span>
                  </button>
                  {quoteSaveError && <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 max-w-lg">{quoteSaveError}</p>}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handlePrintQuote}
                    className="flex items-center gap-1.5 px-3 py-2 border border-slate-300 rounded-xl font-bold text-slate-700 hover:bg-slate-100 text-xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Preview / Save PDF
                  </button>
                  {!isTechnician && (
                    <>
                      <button
                        type="button"
                        onClick={handleWhatsappQuote}
                        className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700"
                      >
                        WhatsApp Quote
                      </button>
                      <button
                        type="button"
                        onClick={handleEmailQuote}
                        className="flex items-center gap-1.5 px-3 py-2 border border-blue-600 text-blue-600 rounded-xl font-bold hover:bg-blue-50"
                        title="Open your mail app with a draft"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Email (draft)
                      </button>
                      <button
                        type="button"
                        onClick={handleSendQuoteEmail}
                        className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700"
                        title="Send the quote to the customer automatically"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Send Quote
                      </button>
                    </>
                  )}
                  <QuoteSaveButton
                    key={quoteSaveSession.current}
                    onSave={handleSaveQuote}
                    isTechnician={isTechnician}
                    label={activeCustomerQuote?.state === "draft" ? (isTechnician ? "Save Scope" : "Save draft") : "Close quote"}
                    onError={(message) => {
                      quoteSaveSession.current += 1;
                      quoteSaveInFlight.current = null;
                      setQuoteSaveError(message);
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleMarkQuoteSent}
                    className="px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 cursor-pointer shadow-xs transition-colors"
                  >
                    Mark Quote Sent
                  </button>
                  <button
                    type="button"
                    onClick={handleMarkNegotiation}
                    className="px-4 py-2 border-2 border-purple-600 text-purple-700 bg-purple-50 rounded-xl font-bold hover:bg-purple-100"
                  >
                    Mark Negotiation
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Address autocomplete dropdown — rendered outside any overflow container */}
        {addressSuggestionsOpen && addressSuggestions.length > 0 && (
          <ul
            className="fixed z-[9999] bg-white border border-slate-200 rounded-xl shadow-xl max-h-52 overflow-y-auto text-sm"
            style={{ top: addressDropdownStyle.top + 4, left: addressDropdownStyle.left, width: addressDropdownStyle.width }}
          >
            {addressSuggestions.map((s, i) => (
              <li
                key={i}
                onMouseDown={(e) => { e.preventDefault(); setEditingLead((prev) => prev ? { ...prev, address: s } : prev); setAddressSuggestionsOpen(false); setAddressSuggestions([]); }}
                className="px-3 py-2.5 cursor-pointer hover:bg-blue-50 hover:text-blue-600 text-slate-700 border-b border-slate-100 last:border-0"
              >
                {s}
              </li>
            ))}
          </ul>
        )}

        {/* =========================================================================
          MODAL: CUSTOMER PHOTOS
         ========================================================================= */}
        {photosModalOpen && activePhotoLead && (
          <PhotosModal
            lead={activePhotoLead}
            uploadingPhotos={uploadingPhotos}
            loadingPhotos={loadingPhotos}
            deletingPhotoIndex={deletingPhotoIndex}
            onClose={() => setPhotosModalOpen(false)}
            onAddPhotos={handleAddPhotos}
            onDeletePhoto={handleDeletePhoto}
            onPreviewPhoto={(photos, index) => setPreviewPhoto({ photos, index })}
          />
        )}
        {/* =========================================================================
      {/* =========================================================================
          MODAL: FULLSCREEN PHOTO LIGHTBOX PREVIEW
         ========================================================================= */}
        {previewPhoto && (
          <PhotoLightbox
            photos={previewPhoto.photos}
            index={previewPhoto.index}
            onClose={() => setPreviewPhoto(null)}
            onNavigate={(i) => setPreviewPhoto((prev) => prev ? { ...prev, index: i } : null)}
          />
        )}

        {/* =========================================================================
          MODAL: CUSTOMER CONVERSATION (MESSAGES)
         ========================================================================= */}
        {messagesModalOpen && activeMessageLead && (
          <div
            className={`fixed inset-0 z-50 pointer-events-none bg-slate-900/25 backdrop-blur-[0.5px] ${convFullscreen ? "p-0" : !convPos ? "flex items-center justify-center p-4" : ""
              }`}
          >
            <div
              ref={convModalRef}
              className={`bg-white pointer-events-auto flex flex-col gap-4 shadow-2xl border border-slate-200 transition-[border-radius,box-shadow] duration-150 ${convFullscreen
                ? "w-full h-full rounded-none shadow-none p-6"
                : `rounded-2xl w-full ${convSize === "small" ? "max-w-xl p-4" : "max-w-5xl p-6"} resize overflow-auto`
                }`}
              style={
                convFullscreen
                  ? { position: "fixed", inset: 0, width: "100vw", height: "100vh", margin: 0 }
                  : convPos
                    ? {
                      position: "fixed",
                      left: `${convPos.x}px`,
                      top: `${convPos.y}px`,
                      margin: 0,
                      height: convSize === "small" ? "72vh" : "90vh",
                      minHeight: "min(500px, 90vh)",
                      minWidth: "min(400px, 96vw)",
                      maxWidth: convSize === "small" ? "min(96vw, 576px)" : "min(96vw, 1024px)",
                    }
                    : { height: convSize === "small" ? "72vh" : "90vh", minHeight: "min(500px, 90vh)", minWidth: "min(400px, 96vw)", maxWidth: convSize === "small" ? "min(96vw, 576px)" : "min(96vw, 1024px)" }
              }
            >
              {/* Header: Draggable handle */}
              <div
                onPointerDown={handleConvPointerDown}
                onDoubleClick={() => setConvPos(null)}
                className={`flex flex-wrap gap-2 items-center justify-between border-b border-slate-100 pb-3 shrink-0 select-none ${convFullscreen
                  ? ""
                  : "cursor-grab active:cursor-grabbing hover:bg-slate-50/70 -m-2 p-2 rounded-xl transition-colors"
                  }`}
                title={convFullscreen ? undefined : "Drag to move window anywhere on screen • Double-click to center"}
              >
                <div className="flex items-center gap-2.5">
                  {!convFullscreen && (
                    <div className="p-1.5 rounded-lg bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors" title="Drag to move">
                      <GripHorizontal className="w-4 h-4" />
                    </div>
                  )}
                  <div>
                    <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                      <span>Customer Conversation</span>
                      {!convFullscreen && (
                        <span className="text-[10px] font-medium text-slate-400 hidden sm:inline">
                          (Movable window)
                        </span>
                      )}
                    </h2>
                    <div className="text-xs text-slate-500">
                      {activeMessageLeadLive?.name} • {activeMessageLeadLive?.phone || "No phone"} • {activeMessageLeadLive?.email || "No email"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {convPos && !convFullscreen && (
                    <button
                      type="button"
                      onClick={() => setConvPos(null)}
                      title="Center window on screen"
                      className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 text-xs font-semibold transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline text-[11px]">Center</span>
                    </button>
                  )}
                  <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5" role="group" aria-label="Conversation window size">
                    {(["small", "large"] as const).map(size => <button key={size} type="button"
                      aria-pressed={!convFullscreen && convSize === size}
                      onClick={() => { setConvSize(size); setConvFullscreen(false); setConvPos(null); }}
                      className={`px-2 py-1 text-[11px] rounded-md font-semibold cursor-pointer ${!convFullscreen && convSize === size ? "bg-white text-blue-700 shadow-xs" : "text-slate-500 hover:text-slate-900"}`}>
                      {size === "small" ? "Small" : "Large"}
                    </button>)}
                  </div>
                  <button
                    type="button"
                    onClick={() => setConvFullscreen((f) => !f)}
                    title={convFullscreen ? "Exit fullscreen" : "Fullscreen"}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                  >
                    {convFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMessagesModalOpen(false); setConvFullscreen(false); }}
                    title="Close conversation (Esc)"
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Conversation Messages Box — with channel filter pills and WhatsApp-style scroll */}
              <div className="relative flex flex-col shrink-0" style={{ minHeight: "240px" }}>
                {/* Thread Channel Filter Pills Bar */}
                {(() => {
                  const allMsgs = getConversation(activeMessageLeadLive || activeMessageLead);
                  const countAll = allMsgs.length;
                  const countEmail = allMsgs.filter((m) => m.channel !== "sms").length;
                  const countSms = allMsgs.filter((m) => m.channel === "sms").length;
                  return (
                    <div className="flex items-center justify-between gap-2 pb-2">
                      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
                        <button
                          type="button"
                          onClick={() => setConvFilter("all")}
                          className={`px-3 py-1 rounded-lg font-bold transition-all text-xs flex items-center gap-1.5 cursor-pointer ${convFilter === "all"
                            ? "bg-white text-slate-900 shadow-2xs"
                            : "text-slate-500 hover:text-slate-800"
                            }`}
                        >
                          <span>All Messages</span>
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${convFilter === "all"
                              ? "bg-slate-200 text-slate-800"
                              : "bg-slate-200/60 text-slate-500"
                              }`}
                          >
                            {countAll}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConvFilter("email")}
                          className={`px-3 py-1 rounded-lg font-bold transition-all text-xs flex items-center gap-1.5 cursor-pointer ${convFilter === "email"
                            ? "bg-white text-blue-600 shadow-2xs"
                            : "text-slate-500 hover:text-slate-800"
                            }`}
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Email</span>
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${convFilter === "email"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-slate-200/60 text-slate-500"
                              }`}
                          >
                            {countEmail}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConvFilter("sms")}
                          className={`px-3 py-1 rounded-lg font-bold transition-all text-xs flex items-center gap-1.5 cursor-pointer ${convFilter === "sms"
                            ? "bg-white text-emerald-700 shadow-2xs"
                            : "text-slate-500 hover:text-slate-800"
                            }`}
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>SMS / Dispatch</span>
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${convFilter === "sms"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-200/60 text-slate-500"
                              }`}
                          >
                            {countSms}
                          </span>
                        </button>
                      </div>
                      <div className="text-[11px] font-medium text-slate-400 hidden sm:flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span>Live Thread</span>
                      </div>
                    </div>
                  );
                })()}

                <div
                  ref={convScrollRef}
                  onScroll={handleConvScroll}
                  className="overflow-y-auto p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3"
                  style={{ flex: "0 0 auto", minHeight: "240px", height: convSize === "small" && !convFullscreen ? "clamp(240px, 28vh, 320px)" : "clamp(240px, 38vh, 480px)" }}
                >
                  {(() => {
                    const allMsgs = getConversation(activeMessageLeadLive || activeMessageLead);
                    const filtered = allMsgs.filter((msg) => {
                      if (convFilter === "all") return true;
                      if (convFilter === "sms") return msg.channel === "sms";
                      return msg.channel !== "sms";
                    });

                    if (filtered.length === 0) {
                      return (
                        <div className="py-12 text-center text-slate-400 space-y-2">
                          <MessageSquare className="w-8 h-8 mx-auto text-slate-300 opacity-60" />
                          <p className="text-xs font-semibold text-slate-600">
                            No {convFilter === "all" ? "" : convFilter.toUpperCase() + " "}messages in this thread.
                          </p>
                          {convFilter !== "all" && (
                            <button
                              type="button"
                              onClick={() => setConvFilter("all")}
                              className="text-[11px] text-blue-600 hover:underline font-bold cursor-pointer"
                            >
                              View all thread messages ({allMsgs.length})
                            </button>
                          )}
                        </div>
                      );
                    }

                    return filtered.map((msg) => {
                      const isCustomer = msg.from === "customer";
                      const isOtw = Boolean(
                        msg.id?.startsWith("otw_") ||
                        (msg.subject && /on the way|specialist arrived|we're here/i.test(msg.subject))
                      );
                      const isEnRoute = Boolean(msg.subject && /on the way/i.test(msg.subject));
                      const isSms = msg.channel === "sms";
                      const bodyId = !isCustomer && (!msg.channel || msg.channel === "email") ? `conversation-email-body-${msg.id}` : undefined;

                      return (
                        <div
                          key={msg.id}
                          className={`p-3.5 rounded-2xl max-w-[96%] text-xs shadow-xs space-y-1.5 transition-all ${isCustomer
                            ? "mr-auto bg-white border border-slate-200 text-slate-800"
                            : isOtw
                              ? isEnRoute
                                ? "ml-auto bg-gradient-to-r from-amber-600 to-amber-700 text-white border border-amber-500 shadow-md shadow-amber-900/10"
                                : "ml-auto bg-gradient-to-r from-emerald-600 to-teal-800 text-white border border-emerald-500 shadow-md shadow-emerald-900/10"
                              : isSms
                                ? "ml-auto bg-emerald-700 text-white border border-emerald-600"
                                : "ml-auto bg-blue-600 text-white"
                            }`}
                        >
                          <div
                            className={`flex items-center justify-between gap-4 text-[10px] font-bold ${isCustomer
                              ? "text-slate-400"
                              : isOtw
                                ? isEnRoute
                                  ? "text-amber-100"
                                  : "text-emerald-100"
                                : isSms
                                  ? "text-emerald-100"
                                  : "text-blue-200"
                              }`}
                          >
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isCustomer ? (
                                <span>Customer ({msg.channel || "note"})</span>
                              ) : isOtw ? (
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider flex items-center gap-1 ${isEnRoute ? "bg-amber-300 text-amber-950" : "bg-emerald-300 text-emerald-950"
                                      }`}
                                  >
                                    {isEnRoute ? "🚗 SPECIALIST ON THE WAY" : "📍 SPECIALIST ARRIVED"}
                                  </span>
                                  <span className="opacity-80 text-[9px] uppercase font-semibold">({msg.channel || "dispatch"})</span>
                                </div>
                              ) : isSms ? (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-800/80 text-emerald-100 font-bold text-[9px] flex items-center gap-1">
                                  <Smartphone className="w-2.5 h-2.5" /> SMS (Texto)
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded bg-blue-700/80 text-blue-100 font-bold text-[9px] flex items-center gap-1">
                                  <Mail className="w-2.5 h-2.5" /> Email
                                </span>
                              )}
                            </div>
                            <span className="shrink-0">{fmtDate(msg.time)}</span>
                          </div>
                          {msg.channel === "email" && (msg.toEmail || msg.fromEmail) && (
                            <div className="text-[10px] break-all opacity-80">
                              {isCustomer ? `From: ${msg.fromEmail || "Customer"}` : `To: ${msg.toEmail}`}
                              {isCustomer && msg.fromEmail && !activeMessageLead.deletedAt && <button type="button" className="ml-2 underline font-semibold" onClick={() => { setReplyToEmail(msg.fromEmail!); setMessageChannel("email"); setReplySubject(/^re:/i.test(msg.subject || "") ? msg.subject! : `Re: ${msg.subject || "Your " + messageBrand.name + " enquiry"}`); }}>Reply to sender</button>}
                            </div>
                          )}
                          <MailMessageActions leadId={activeMessageLead.id} deletedLead={Boolean(activeMessageLead.deletedAt)} message={msg} bodyId={bodyId} onUpdated={patch => {
                            const patchLead = (lead: Lead) => {
                              const messages = lead.messages?.map(message => message.id === msg.id ? { ...message, ...patch } : message);
                              return { ...lead, messages, hasCustomerUnread: messages?.some(message => !message.deletedAt && message.from === "customer" && message.read === false) };
                            };
                            setActiveMessageLead(lead => lead ? patchLead(lead) : lead);
                            if (activeMessageLead.deletedAt) {
                              void loadData({ silent: true });
                            } else {
                              ++leadReadVersion.current;
                              setLeads(items => items.map(lead => lead.id === activeMessageLead.id ? patchLead(lead) : lead));
                              publishCrmChange(patchLead(activeMessageLeadLive || activeMessageLead));
                            }
                          }} />
                          {msg.subject && (
                            <div className={`font-bold ${isOtw ? "text-sm text-white font-black" : ""}`}>
                              {msg.subject}
                            </div>
                          )}
                          {(() => {
                            const isCustomerEmail = isCustomer && !msg.initial;
                            const cleanText = isCustomerEmail ? stripQuotedReply(msg.text) : msg.text;
                            const hasQuoted = isCustomerEmail && cleanText !== msg.text;
                            return (
                              <div id={bodyId} className="space-y-1">
                                {isCustomerEmail && msg.channel === "email" ? (
                                  <EmailMessageText text={cleanText} attachments={msg.attachments} />
                                ) : !isCustomer && msg.channel === "email" ? (
                                  <div className="select-text leading-relaxed [&_ul]:list-disc [&_ol]:list-decimal [&_*]:text-inherit! [&_p:last-child]:mb-0" dangerouslySetInnerHTML={{ __html: formatEmailReplyToHtml(cleanText) }} />
                                ) : <div className="whitespace-pre-wrap leading-relaxed">{cleanText}</div>}
                                {hasQuoted && (
                                  <details className="mt-1 text-[10px] text-slate-400">
                                    <summary className="cursor-pointer hover:text-slate-600 select-none font-medium">
                                      ••• Show quoted email history
                                    </summary>
                                    <div className="mt-1 p-2 bg-slate-100 rounded-lg text-slate-600 whitespace-pre-wrap border border-slate-200 text-[10px] max-h-40 overflow-y-auto">
                                      {msg.text}
                                    </div>
                                  </details>
                                )}
                              </div>
                            );
                          })()}
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className="space-y-1.5 pt-2 border-t border-slate-200/50 mt-1.5">
                              <div className={`text-[10px] font-bold flex items-center justify-between ${isCustomer ? "text-slate-500" : "text-blue-100"
                                }`}>
                                <span className="flex items-center gap-1">
                                  <Paperclip className="w-3 h-3" />
                                  <span>Attachments ({msg.attachments.length})</span>
                                </span>
                                {msg.attachments.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      msg.attachments?.forEach((att) => {
                                        const href = att.secureUrl || att.url;
                                        if (href) {
                                          void downloadAttachment(href, att.name);
                                        }
                                      });
                                    }}
                                    className={`text-[10px] font-bold underline cursor-pointer hover:opacity-80`}
                                  >
                                    Download All
                                  </button>
                                )}
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {msg.attachments.map((att, i) => {
                                  const href = att.secureUrl || att.url;
                                  const isImage = att.contentType?.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp|heic)$/i.test(att.name || "");
                                  const downloadUrl = href ? `/api/admin/download-photo?url=${encodeURIComponent(href)}&name=${encodeURIComponent(att.name)}` : null;

                                  if (isImage && href) {
                                    return (
                                      <div
                                        key={i}
                                        className={`group relative rounded-xl border overflow-hidden transition-all shadow-2xs ${isCustomer
                                          ? "bg-white border-slate-200 hover:border-blue-400"
                                          : "bg-white/10 border-white/20 hover:bg-white/15"
                                          }`}
                                      >
                                        {/* Image Thumbnail with Click-to-Zoom */}
                                        <div
                                          onClick={() => setPreviewPhoto({ photos: [{ url: href, name: att.name }], index: 0 })}
                                          className="relative h-28 bg-slate-900/5 cursor-pointer overflow-hidden flex items-center justify-center"
                                          title="Click to zoom photo"
                                        >
                                          <img
                                            src={href}
                                            alt={att.name}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                          />
                                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                            <span className="p-1.5 bg-black/60 text-white rounded-full">
                                              <ZoomIn className="w-3.5 h-3.5" />
                                            </span>
                                          </div>
                                        </div>

                                        {/* Action footer */}
                                        <div className={`p-2 flex items-center justify-between gap-1.5 text-xs ${isCustomer ? "bg-slate-50 text-slate-700" : "bg-blue-900/30 text-white"
                                          }`}>
                                          <div className="min-w-0 flex-1">
                                            <div className="truncate font-semibold text-[11px]" title={att.name}>
                                              {att.name}
                                            </div>
                                            {att.size && (
                                              <div className={`text-[9.5px] ${isCustomer ? "text-slate-400" : "text-blue-200"}`}>
                                                {att.size < 1024 * 1024
                                                  ? `${(att.size / 1024).toFixed(0)} KB`
                                                  : `${(att.size / (1024 * 1024)).toFixed(1)} MB`}
                                              </div>
                                            )}
                                          </div>

                                          <div className="flex items-center gap-1 shrink-0">
                                            <button
                                              type="button"
                                              onClick={() => setPreviewPhoto({ photos: [{ url: href, name: att.name }], index: 0 })}
                                              className={`p-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${isCustomer
                                                ? "bg-slate-200/80 hover:bg-slate-300 text-slate-700"
                                                : "bg-white/20 hover:bg-white/30 text-white"
                                                }`}
                                              title="View photo fullscreen"
                                            >
                                              <Eye className="w-3.5 h-3.5" />
                                            </button>
                                            <a
                                              href={downloadUrl!}
                                              download={att.name}
                                              onClick={(event) => { event.preventDefault(); if (href) void downloadAttachment(href, att.name); }}
                                              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${isCustomer
                                                ? "bg-blue-600 hover:bg-blue-700 text-white shadow-2xs"
                                                : "bg-white text-blue-900 hover:bg-blue-50 font-bold"
                                                }`}
                                              title={`Download ${att.name}`}
                                            >
                                              <Download className="w-3 h-3" />
                                              <span>Download</span>
                                            </a>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  }

                                  // Non-image document file (PDF, Doc, etc.) or metadata-only
                                  return (
                                    <div
                                      key={i}
                                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs transition-all shadow-2xs ${isCustomer
                                        ? "bg-white border-slate-200 hover:border-blue-400 text-slate-800"
                                        : "bg-white/10 border-white/20 text-white"
                                        }`}
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isCustomer ? "bg-blue-50 text-blue-600 border border-blue-100" : "bg-white/20 text-white"
                                          }`}>
                                          <FileText className="w-4 h-4" />
                                        </div>
                                        <div className="min-w-0">
                                          <div className="font-bold text-[11px] truncate" title={att.name}>
                                            {att.name}
                                          </div>
                                          <div className={`text-[9.5px] ${isCustomer ? "text-slate-400" : "text-blue-200"}`}>
                                            {att.size
                                              ? att.size < 1024 * 1024
                                                ? `${(att.size / 1024).toFixed(0)} KB`
                                                : `${(att.size / (1024 * 1024)).toFixed(1)} MB`
                                              : isImage ? "Image" : "Document"}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-1 shrink-0">
                                        {href ? (
                                          <>
                                            <a
                                              href={`${downloadUrl}&inline=1`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className={`p-1.5 rounded-lg text-[10px] font-bold transition-colors ${isCustomer ? "bg-slate-100 hover:bg-slate-200 text-slate-600" : "bg-white/20 hover:bg-white/30 text-white"
                                                }`}
                                              title="Open original in new tab"
                                            >
                                              <ExternalLink className="w-3.5 h-3.5" />
                                            </a>
                                            <a
                                              href={downloadUrl!}
                                              download={att.name}
                                              onClick={(event) => { event.preventDefault(); if (href) void downloadAttachment(href, att.name); }}
                                              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${isCustomer ? "bg-blue-600 hover:bg-blue-700 text-white" : "bg-white text-blue-900 hover:bg-blue-50"
                                                }`}
                                              title={`Download ${att.name}`}
                                            >
                                              <Download className="w-3 h-3" />
                                              <span>Download</span>
                                            </a>
                                          </>
                                        ) : (
                                          <span className="text-[10px] text-slate-400 italic">Sent via email</span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>

                {/* WhatsApp-style floating "Latest messages" jump button */}
                {isConvScrolledUp && (
                  <button
                    type="button"
                    onClick={() => scrollToLatestMessage(true)}
                    className="absolute bottom-3 right-4 flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-full shadow-lg hover:bg-blue-700 transition-all animate-bounce cursor-pointer z-20"
                    title="Jump to latest conversation"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>Latest messages</span>
                  </button>
                )}
              </div>

              {/* Reply Composer */}
              {activeMessageLead.deletedAt ? (
                <p className="border-t border-slate-200 pt-3 text-xs text-slate-600">
                  Deleted lead. Restore it from the Recycle Bin to send a reply.
                </p>
              ) : <div className="space-y-3 pt-2 border-t border-slate-200 flex-1 min-h-0 overflow-y-auto">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 p-0.5 bg-slate-100 rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setMessageChannel("email")}
                      className={`flex items-center gap-1.5 py-1 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${messageChannel === "email"
                        ? "bg-white text-blue-600 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Email</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMessageChannel("sms")}
                      className={`flex items-center gap-1.5 py-1 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${messageChannel === "sms"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>SMS (Texto)</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddCustomerDemoReply}
                    className="text-[11px] text-blue-600 font-semibold hover:underline"
                  >
                    + Add Customer Message Note
                  </button>
                </div>

                {messageChannel === "sms" ? (
                  <div className="space-y-3">
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700 flex items-center gap-1.5">
                          <Smartphone className="w-4 h-4 text-emerald-600" />
                          <span>Send SMS to:</span>
                          <span className="font-black text-slate-900">
                            {activeMessageLeadLive?.phone || activeMessageLead?.phone || "No phone number available"}
                          </span>
                        </span>
                        {(() => {
                          const preview = prepareCustomerSms(smsText, business, activeMessageLead?.leadBrand);
                          const charCount = preview.length;
                          const segments = smsSegmentCount(preview);
                          const isUnder160 = segments === 1;
                          return (
                            <span className={`text-[11px] font-semibold flex items-center gap-1.5 ${isUnder160 ? "text-emerald-700" : "text-amber-700"}`}>
                              <span>{charCount}/{SMS_MAX_CHARS} chars (including footer)</span>
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${isUnder160 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                                {segments} SMS {segments === 1 ? "part" : "parts"}
                              </span>
                            </span>
                          );
                        })()}
                      </div>

                      {!Boolean(activeMessageLeadLive?.phone || activeMessageLead?.phone) && (
                        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                          ⚠️ This customer does not have a phone number recorded. Please add a phone number before sending an SMS.
                        </div>
                      )}
                    </div>

                    {/* SMS Quick Variables */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-slate-500 mr-1">Insert:</span>
                      <button
                        type="button"
                        onClick={() => setSmsText(prev => prev + (activeMessageLeadLive?.name ? activeMessageLeadLive.name.split(" ")[0] : "there"))}
                        className="px-2 py-0.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 border border-slate-200 text-slate-600 rounded-md text-[10px] font-semibold transition cursor-pointer"
                      >
                        + Name
                      </button>
                      <button
                        type="button"
                        onClick={() => setSmsText(prev => prev + (activeMessageLeadLive?.service || "grouting service"))}
                        className="px-2 py-0.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 border border-slate-200 text-slate-600 rounded-md text-[10px] font-semibold transition cursor-pointer"
                      >
                        + Service
                      </button>
                      <button
                        type="button"
                        onClick={() => setSmsText(prev => prev + (activeMessageLeadLive?.address || "your property"))}
                        className="px-2 py-0.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 border border-slate-200 text-slate-600 rounded-md text-[10px] font-semibold transition cursor-pointer"
                      >
                        + Address
                      </button>
                      {activeMessageLeadLive?.technician && (
                        <button
                          type="button"
                          onClick={() => setSmsText(prev => prev + activeMessageLeadLive.technician)}
                          className="px-2 py-0.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 border border-slate-200 text-slate-600 rounded-md text-[10px] font-semibold transition cursor-pointer"
                        >
                          + Specialist
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleInsertSmsBookingLink(activeMessageLeadLive?.jobAt ? "job" : "inspection")}
                        className="px-2 py-0.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 border border-slate-200 text-slate-600 rounded-md text-[10px] font-semibold transition cursor-pointer"
                      >
                        + Booking Link
                      </button>
                    </div>

                    {/* SMS Body */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600">SMS Text Message:</label>
                      <textarea
                        rows={5}
                        placeholder="Type your SMS message to send via Texto API..."
                        value={smsText}
                        onChange={(e) => setSmsText(e.target.value)}
                        className="w-full p-3 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 leading-relaxed font-sans resize-y min-h-[80px]"
                      />
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Added automatically to every SMS: {smsReplyNotice(business)}
                      </p>
                      {prepareCustomerSms(smsText, business, activeMessageLead?.leadBrand).length > SMS_MAX_CHARS && (
                        <p className="text-[11px] text-red-600">Please shorten the message. The SMS and its links will not be truncated.</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                      <div className="text-[11px] text-slate-400">
                        ⚡ Direct gateway via <b>Texto SMS API</b>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleSendWhatsAppMessage}
                          disabled={!smsText.trim() || !Boolean(activeMessageLeadLive?.phone || activeMessageLead?.phone)}
                          className="flex items-center gap-1.5 px-3.5 py-2.5 bg-emerald-50 text-emerald-700 border border-emerald-300 text-xs font-bold rounded-xl hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm cursor-pointer"
                          title="Open and send directly via WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Send via WhatsApp</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSendSmsReply}
                          disabled={sendingSms || !smsText.trim() || prepareCustomerSms(smsText, business, activeMessageLead?.leadBrand).length > SMS_MAX_CHARS || !Boolean(activeMessageLeadLive?.phone || activeMessageLead?.phone)}
                          className="flex items-center gap-1.5 px-5 py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm cursor-pointer"
                        >
                          {sendingSms ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                          <span>{sendingSms ? "Sending SMS…" : "Send SMS"}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>

                    {/* Quick Action: Send Inspection Booking Link */}
                    <div className="flex items-center gap-2 p-2 bg-blue-50 border border-blue-100 rounded-xl">
                      <span className="text-[11px] font-bold text-slate-600 shrink-0">Quick Send:</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const lead = activeMessageLeadLive || activeMessageLead;
                          if (!lead?.id) return;
                          try {
                            const res = await fetch(`/api/admin/booking-link/${lead.id}`);
                            const data = await res.json();
                            if (data.inspectionUrl) {
                              const firstName = (lead.name || "there").trim().split(/\s+/)[0];
                              setReplySubject(`Book Your Free ${messageBrand.name} Inspection — ${lead.name || "Customer"}`);
                              setReplyText(brandCustomerCopy(`Hi ${firstName},\n\nThank you for your enquiry with Groutix!\n\nTo book your FREE inspection, please click the link below and choose a time that suits you:\n\n${data.inspectionUrl}\n\nIf you have any questions, feel free to reply to this email or call us on (03) 7023 8094.\n\nKind regards,\nGroutix Team\n📞 (03) 7023 8094\n✉️ info@groutix.com\n🌐 www.groutix.com`, lead.leadBrand));
                            }
                          } catch { /* silently fail */ }
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-[11px] font-bold rounded-lg hover:bg-blue-700 transition cursor-pointer"
                      >
                        <CalendarDays className="w-3 h-3" />
                        <span>Inspection Booking</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const lead = activeMessageLeadLive || activeMessageLead;
                          if (!lead?.id) return;
                          try {
                            const res = await fetch(`/api/admin/booking-link/${lead.id}`);
                            const data = await res.json();
                            if (data.jobUrl) {
                              const firstName = (lead.name || "there").trim().split(/\s+/)[0];
                              setReplySubject(`Confirm Your Job Booking — ${lead.name || "Customer"}`);
                              setReplyText(brandCustomerCopy(`Hi ${firstName},\n\nGreat news! Your Groutix job is ready to be scheduled.\n\nTo confirm your booking date and time, please click the link below:\n\n${data.jobUrl}\n\nIf you have any questions, feel free to reply to this email or call us on (03) 7023 8094.\n\nKind regards,\nGroutix Team\n📞 (03) 7023 8094\n✉️ info@groutix.com\n🌐 www.groutix.com`, lead.leadBrand));
                            }
                          } catch { /* silently fail */ }
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 text-white text-[11px] font-bold rounded-lg hover:bg-violet-700 transition cursor-pointer"
                      >
                        <Wrench className="w-3 h-3" />
                        <span>Job Booking</span>
                      </button>
                    </div>

                    {/* Template Picker Dropdown */}
                    <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-blue-600" />
                          <span>Choose Predefined Template:</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setManageTemplatesModalOpen(true);
                              handleOpenCreateTemplate();
                            }}
                            className="text-[11px] text-blue-600 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Template</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setManageTemplatesModalOpen(true)}
                            className="text-[11px] text-slate-600 hover:text-slate-900 underline font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Manage / Remove</span>
                          </button>
                          {selectedTemplateId && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTemplateId("");
                                setReplyText("");
                                setReplySubject(
                                  `Re: ${messageBrand.name} Enquiry - ${activeMessageLeadLive?.name || activeMessageLead?.name || "Customer"}`
                                );
                              }}
                              className="text-[11px] text-slate-400 hover:text-slate-700 underline font-medium ml-1 cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      <select
                        value={selectedTemplateId}
                        onChange={(e) => handleSelectEmailTemplate(e.target.value)}
                        className="w-full text-xs font-medium bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition shadow-2xs cursor-pointer"
                      >
                        <option value="">-- Select an Email Template (or write custom) --</option>
                        {Array.from(new Set(availableEmailTemplates.map((t) => t.category))).map((cat) => (
                          <optgroup key={cat} label={cat}>
                            {availableEmailTemplates.filter((t) => t.category === cat).map((t) => (
                              <option key={t.id} value={t.id}>
                                {activeMessageLead?.leadBrand === "groutncaulk" ? flexiGroutText(t.name) : t.name}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>

                      {selectedTemplateId && (
                        <p className="text-[11px] text-slate-500 italic">
                          {emailTemplates.find((t) => t.id === selectedTemplateId)?.description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label htmlFor="conversation-email-to" className="text-[11px] font-bold text-slate-600">To:</label>
                        {activeMessageLead.email && replyToEmail !== activeMessageLead.email && <button type="button" onClick={() => setReplyToEmail(activeMessageLead.email || "")} className="text-[11px] font-semibold text-blue-600 hover:underline">Use customer email</button>}
                      </div>
                      <input id="conversation-email-to" type="email" value={replyToEmail} onChange={e => setReplyToEmail(e.target.value)} disabled={sendingReply} placeholder="Customer, property manager or tenant email" autoComplete="off"
                        className="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
                      <p className="text-[11px] text-slate-500">This email stays in this customer’s conversation.</p>
                    </div>

                    {/* Subject Input */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600">Email Subject:</label>
                      <input
                        type="text"
                        value={replySubject}
                        onChange={(e) => setReplySubject(e.target.value)}
                        placeholder="Enter email subject line..."
                        className="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>

                    {/* Email Body */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-600">Email Message:</label>
                        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setReplyPreviewMode(false)}
                            className={`px-2.5 py-0.5 text-[10px] font-bold rounded transition cursor-pointer ${!replyPreviewMode ? "bg-white text-blue-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                              }`}
                          >
                            ✍️ Compose
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplyPreviewMode(true)}
                            className={`px-2.5 py-0.5 text-[10px] font-bold rounded transition cursor-pointer flex items-center gap-1 ${replyPreviewMode ? "bg-white text-blue-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                              }`}
                          >
                            <Eye className="w-3 h-3 text-blue-600" />
                            <span>Preview Branded Email</span>
                          </button>
                        </div>
                      </div>

                      {!replyPreviewMode ? (
                        <div>
                          {/* Formatting Toolbar */}
                          <div className="flex items-center gap-1 p-1.5 bg-slate-100 border border-slate-200 rounded-t-xl text-xs flex-wrap">
                            <span className="text-[10px] font-bold text-slate-500 px-1">Style:</span>
                            <button
                              type="button"
                              onClick={() => applyTextFormatting("bold", "reply")}
                              className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                              title="Bold"
                            >
                              <Bold className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => applyTextFormatting("italic", "reply")}
                              className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                              title="Italic"
                            >
                              <Italic className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => applyTextFormatting("underline", "reply")}
                              className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                              title="Underline"
                            >
                              <Underline className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-slate-300">|</span>
                            <button
                              type="button"
                              onClick={() => applyTextFormatting("h2", "reply")}
                              className="px-2 py-1 bg-white hover:bg-slate-200 border border-slate-200 rounded font-black text-slate-800 text-[11px] transition cursor-pointer"
                              title="Heading 2"
                            >
                              H2
                            </button>
                            <button
                              type="button"
                              onClick={() => applyTextFormatting("h3", "reply")}
                              className="px-2 py-1 bg-white hover:bg-slate-200 border border-slate-200 rounded font-bold text-slate-800 text-[11px] transition cursor-pointer"
                              title="Heading 3"
                            >
                              H3
                            </button>
                            <span className="text-slate-300">|</span>
                            <button
                              type="button"
                              onClick={() => applyTextFormatting("bullet", "reply")}
                              className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                              title="Bullet list"
                            >
                              <List className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => applyTextFormatting("number", "reply")}
                              className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                              title="Numbered list"
                            >
                              <ListOrdered className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => applyTextFormatting("link", "reply")}
                              className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                              title="Insert link"
                            >
                              <Link2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => applyTextFormatting("hr", "reply")}
                              className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                              title="Horizontal line"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="ml-auto text-[10px] text-slate-400 font-medium hidden sm:inline">
                              Header &amp; footer auto-included
                            </span>
                          </div>

                          <EmailBodyEditor ref={replyBodyRef} value={replyText} onChange={setReplyText} />
                        </div>
                      ) : (
                        /* Lead drawer Branded email preview */
                        <div className="bg-slate-100/90 p-3 sm:p-4 rounded-xl border border-slate-200 space-y-2">
                          <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold">
                            <span>TO: {replyToEmail || "Enter a recipient"}</span>
                            <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">{messageBrand.name} template</span>
                          </div>
                          <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden text-xs">
                            {/* Logo Header */}
                            <div className="p-4 text-center border-b border-slate-100 bg-white">
                              <img src={activeMessageLead?.leadBrand === "groutncaulk" ? messageBrand.logo : siteLogoUrl} alt={messageBrand.name} className="h-8 mx-auto object-contain" />
                            </div>
                            {/* Body */}
                            <div className="p-4 text-slate-700 leading-relaxed min-h-[90px]">
                              {replyText.trim() ? (
                                <div
                                  dangerouslySetInnerHTML={{
                                    __html: formatEmailReplyToHtml(brandCustomerCopy(replyText, activeMessageLead?.leadBrand)),
                                  }}
                                />
                              ) : (
                                <span className="text-slate-400 italic">No message written yet</span>
                              )}
                            </div>
                            {/* Footer */}
                            <div className="p-3 bg-slate-50 border-t border-slate-200 text-center space-y-1.5">
                              <div className="font-bold text-[11px] text-[#001f97]">{messageBrand.name}</div>
                              <div className="text-[10px] text-slate-500">
                                {messageBrand.phone} · {messageBrand.email} · {messageBrand.domain}
                              </div>
                              <div className="text-[9px] text-slate-400">
                                &copy; {new Date().getFullYear()} {messageBrand.name}. All rights reserved.
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Staged attachments */}
                    {replyAttachments.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {replyAttachments.map((att, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700"
                          >
                            <Paperclip className="w-3 h-3 text-slate-400" />
                            <span className="max-w-[160px] truncate">{att.name}</span>
                            <button
                              type="button"
                              onClick={() => removeReplyAttachment(i)}
                              className="text-slate-400 hover:text-rose-600"
                              title="Remove attachment"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    <input
                      ref={replyFileRef}
                      type="file"
                      multiple
                      hidden
                      onChange={(e) => handleAttachReplyFiles(e.target.files)}
                    />

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => replyFileRef.current?.click()}
                          className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 transition cursor-pointer"
                          title="Attach files to email"
                        >
                          <Paperclip className="w-3.5 h-3.5" />
                          <span>Attach Files</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleOpenMailApp}
                          className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 transition cursor-pointer"
                          title="Open your default desktop email client with this draft"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open in Mail App</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleSendReply}
                        disabled={sendingReply || (!replyText.trim() && replyAttachments.length === 0)}
                        className="flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm cursor-pointer"
                      >
                        {sendingReply ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        <span>{sendingReply ? "Sending…" : "Save & Send Email"}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>}
            </div>
          </div>
        )}

        {/* =========================================================================
          MODAL: MANAGE EMAIL TEMPLATES (ADD / EDIT / REMOVE / RESET)
         ========================================================================= */}
        {manageTemplatesModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center p-4 sm:pt-8 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full p-6 space-y-5 border border-slate-200">
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black text-slate-900">Email Templates Manager</h2>
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200">
                        {emailTemplates.length} templates
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Add, customize, or remove email templates used across the CRM dashboard.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!templateFormOpen && (
                    <>
                      <button
                        type="button"
                        onClick={handleResetTemplates}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-200 hover:bg-slate-50 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                        title="Reset all templates back to standard Groutix defaults"
                      >
                        <RefreshCcw className="w-3.5 h-3.5" />
                        <span>Reset Defaults</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenCreateTemplate}
                        className="px-3.5 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Template</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setManageTemplatesModalOpen(false);
                      setTemplateFormOpen(false);
                    }}
                    className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                    title="Close modal"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Add / Edit Form */}
              {templateFormOpen ? (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
                  {/* Form Header with Tabs */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                        <Edit3 className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-slate-900">
                          {editingTemplate ? "Edit Template" : "Create New Email Template"}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {editingTemplate
                            ? `Editing "${editingTemplate.name}"`
                            : "Configure template message with dynamic customer & job tags"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex p-0.5 bg-slate-200/80 rounded-xl border border-slate-300">
                        <button
                          type="button"
                          onClick={() => setTemplatePreviewMode(false)}
                          className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${!templatePreviewMode
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                          <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                          <span>Editor</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTemplatePreviewMode(true)}
                          className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${templatePreviewMode
                            ? "bg-blue-600 text-white shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Live Preview</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setTemplateFormOpen(false)}
                        className="text-xs text-slate-500 hover:text-slate-800 font-semibold underline ml-1 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>

                  {templatePreviewMode ? (
                    /* ================= LIVE PREVIEW MODE ================= */
                    <div className="space-y-4 py-1">
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2.5">
                        <div className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                          <Sparkles className="w-3.5 h-3.5" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="font-bold">Live Dynamic Tags Preview</div>
                          <div className="text-[11px] text-emerald-800">
                            Sample Customer: <span className="font-semibold">Sarah Jenkins</span> • Job:{" "}
                            <span className="font-semibold">Job No-1248</span> • Suburb:{" "}
                            <span className="font-semibold">Hawthorn VIC</span> • Specialist:{" "}
                            <span className="font-semibold">Marco Rossi</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-2xs">
                        <div className="space-y-1 pb-3 border-b border-slate-100">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Subject Line
                          </span>
                          <div className="text-sm font-bold text-slate-900">
                            {previewTemplateRendered.subject || (
                              <span className="text-slate-400 italic">No subject line entered</span>
                            )}
                          </div>
                        </div>

                        {/* Branded Email Inbox Preview */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              Client Email Rendering (Default Branded Template)
                            </span>
                            <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded-full">
                              Official Logo Header &amp; Footer Included
                            </span>
                          </div>

                          <div className="max-w-[580px] mx-auto bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden font-sans">
                            {/* Logo Header */}
                            <div className="p-6 text-center bg-white border-b-2 border-slate-100">
                              <img
                                src={activeMessageLead?.leadBrand === "groutncaulk" ? messageBrand.logo : siteLogoUrl || messageBrand.logo}
                                alt={messageBrand.name}
                                className="h-10 mx-auto object-contain"
                              />
                            </div>

                            {/* Formatted Body Content */}
                            <div className="p-6 text-sm text-slate-700 leading-relaxed min-h-[140px]">
                              {previewTemplateRendered.body ? (
                                <div
                                  dangerouslySetInnerHTML={{
                                    __html: formatEmailContentToHtml(previewTemplateRendered.body),
                                  }}
                                />
                              ) : (
                                <span className="text-slate-400 italic">No message body entered</span>
                              )}
                            </div>

                            {/* Branded Contact Footer */}
                            <div className="p-6 bg-slate-50 border-t border-slate-200 text-center space-y-3">
                              <p className="font-bold text-sm text-[#001f97]">{messageBrand.name}</p>
                              <p className="text-[11px] text-slate-500 leading-relaxed max-w-sm mx-auto">
                                You are receiving this email regarding your {messageBrand.name} service enquiry. Reply to this email if you have questions.
                              </p>
                              <div className="flex items-center justify-center gap-4 text-xs font-semibold text-[#001f97] flex-wrap">
                                <a href={`tel:${messageBrand.phoneHref}`} className="hover:underline">{messageBrand.phone}</a>
                                <span>•</span>
                                <a href={`mailto:${messageBrand.email}`} className="hover:underline">{messageBrand.email}</a>
                                <span>•</span>
                                <a href={`https://${messageBrand.domain}`} target="_blank" rel="noreferrer" className="hover:underline">{messageBrand.domain}</a>
                              </div>
                              <div className="pt-2 border-t border-slate-200 text-[10px] text-slate-400">
                                &copy; {new Date().getFullYear()} Groutix. All rights reserved.
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                        <span>
                          {detectedTemplateTags.length > 0 ? (
                            <span className="text-emerald-700 font-semibold flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> {detectedTemplateTags.length} dynamic tags successfully
                              resolved
                            </span>
                          ) : (
                            "No dynamic tags found in this template yet."
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTemplatePreviewMode(false)}
                          className="text-blue-600 hover:underline font-bold cursor-pointer"
                        >
                          Return to Editor
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* ================= TEMPLATE EDITOR MODE ================= */
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700">Template Name *</label>
                          <input
                            type="text"
                            placeholder="e.g. Booking Deposit Request"
                            value={formName}
                            onChange={(e) => setFormName(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700">Category *</label>
                          <select
                            value={formCategory}
                            onChange={(e) => setFormCategory(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                          >
                            <option value="Enquiries & Leads">Enquiries & Leads</option>
                            <option value="Inspections">Inspections</option>
                            <option value="Quotations">Quotations</option>
                            <option value="Bookings">Bookings</option>
                            <option value="Job Completion & Care">Job Completion & Care</option>
                            <option value="Billing">Billing</option>
                            <option value="General">General</option>
                            <option value="Promotions">Promotions</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">Short Description</label>
                        <input
                          type="text"
                          placeholder="Brief note on when staff should use this template"
                          value={formDescription}
                          onChange={(e) => setFormDescription(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>

                      {/* Email Subject Line with Ref & Focus tracking */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700">Email Subject Line *</label>
                          {templateInsertTarget === "subject" && (
                            <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1 border border-blue-200">
                              <Sparkles className="w-3 h-3 text-blue-600" /> Active Insertion Target
                            </span>
                          )}
                        </div>
                        <input
                          ref={templateSubjectRef}
                          type="text"
                          placeholder="e.g. Your Groutix Booking Confirmation - {first_name}"
                          value={formSubject}
                          onChange={(e) => setFormSubject(e.target.value)}
                          onFocus={() => setTemplateInsertTarget("subject")}
                          onClick={() => setTemplateInsertTarget("subject")}
                          onKeyUp={() => setTemplateInsertTarget("subject")}
                          className={`w-full px-3 py-2 text-xs border rounded-xl bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition ${templateInsertTarget === "subject" ? "border-blue-500 ring-2 ring-blue-500/15" : "border-slate-300"
                            }`}
                        />
                      </div>

                      {/* Variable helper chips with Target Selector & Caret insertion */}
                      <div className="p-3 bg-gradient-to-r from-blue-50/90 to-indigo-50/80 border border-blue-200 rounded-xl space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200/70 pb-2">
                          {/* Target Switcher */}
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-slate-800 flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                              Insert Tag Into:
                            </span>
                            <div className="inline-flex p-0.5 bg-white rounded-lg border border-blue-200 shadow-2xs">
                              <button
                                type="button"
                                onClick={() => {
                                  setTemplateInsertTarget("subject");
                                  templateSubjectRef.current?.focus();
                                }}
                                className={`px-2.5 py-1 text-xs font-bold rounded-md transition cursor-pointer flex items-center gap-1 ${templateInsertTarget === "subject"
                                  ? "bg-blue-600 text-white shadow-xs"
                                  : "text-slate-600 hover:text-blue-700"
                                  }`}
                              >
                                {templateInsertTarget === "subject" && <Check className="w-3 h-3" />}
                                <span>Subject Line</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setTemplateInsertTarget("body");
                                  templateBodyRef.current?.focus();
                                }}
                                className={`px-2.5 py-1 text-xs font-bold rounded-md transition cursor-pointer flex items-center gap-1 ${templateInsertTarget === "body"
                                  ? "bg-blue-600 text-white shadow-xs"
                                  : "text-slate-600 hover:text-blue-700"
                                  }`}
                              >
                                {templateInsertTarget === "body" && <Check className="w-3 h-3" />}
                                <span>Message Body</span>
                              </button>
                            </div>
                          </div>

                          {/* Category filter pills */}
                          <div className="flex items-center gap-1 flex-wrap text-[10px]">
                            {["All", "Customer", "Job & Location", "Schedule", "Billing", "Company"].map((cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setSelectedTagCategory(cat)}
                                className={`px-2 py-0.5 rounded-md font-bold transition cursor-pointer ${selectedTagCategory === cat
                                  ? "bg-blue-700 text-white shadow-2xs"
                                  : "bg-white text-slate-600 border border-blue-200/70 hover:bg-blue-100"
                                  }`}
                              >
                                {cat}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Tag Chips */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {DYNAMIC_EMAIL_TAGS.filter(
                            (t) => selectedTagCategory === "All" || t.category === selectedTagCategory
                          ).map((chip) => (
                            <button
                              key={chip.tag}
                              type="button"
                              onClick={() => handleInsertDynamicTag(chip.tag)}
                              title={`${chip.description} (e.g. ${chip.example}) — Click to insert at cursor in ${templateInsertTarget === "subject" ? "Subject Line" : "Message Body"
                                }`}
                              className="group inline-flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-blue-600 hover:text-white border border-blue-200 hover:border-blue-600 rounded-lg text-slate-800 text-xs font-semibold shadow-2xs transition cursor-pointer"
                            >
                              <span className="text-blue-600 group-hover:text-white font-bold">+</span>
                              <span>{chip.label}</span>
                              <code className="text-[10px] text-blue-700 group-hover:text-blue-100 bg-blue-50 group-hover:bg-blue-700/60 px-1 py-0.5 rounded font-mono font-normal">
                                {chip.tag}
                              </code>
                            </button>
                          ))}
                        </div>

                        <div className="text-[10px] text-slate-500 pt-0.5 flex items-center justify-between">
                          <span>
                            💡 Click any tag to insert directly at your cursor in{" "}
                            <span className="font-bold text-blue-700">
                              {templateInsertTarget === "subject" ? "Email Subject Line" : "Message Body"}
                            </span>
                            .
                          </span>
                          <span className="font-mono text-slate-400">Supports &#123;tag&#125; &amp; &#123;&#123;tag&#125;&#125;</span>
                        </div>
                      </div>

                      {/* Message Body with Ref & Focus tracking */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700">Message Body *</label>
                          {templateInsertTarget === "body" && (
                            <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1 border border-blue-200">
                              <Sparkles className="w-3 h-3 text-blue-600" /> Active Insertion Target
                            </span>
                          )}
                        </div>

                        {/* Text Formatting Toolbar */}
                        <div className="flex items-center gap-1 p-1.5 bg-slate-100 border border-slate-200 rounded-t-xl text-xs flex-wrap">
                          <span className="text-[10px] font-bold text-slate-500 px-1">Style:</span>
                          <button
                            type="button"
                            onClick={() => applyTextFormatting("bold", "template")}
                            className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                            title="Bold (**text**)"
                          >
                            <Bold className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => applyTextFormatting("italic", "template")}
                            className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                            title="Italic (*text*)"
                          >
                            <Italic className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => applyTextFormatting("underline", "template")}
                            className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                            title="Underline (<u>text</u>)"
                          >
                            <Underline className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-slate-300">|</span>
                          <button
                            type="button"
                            onClick={() => applyTextFormatting("h2", "template")}
                            className="px-2 py-1 bg-white hover:bg-slate-200 border border-slate-200 rounded font-black text-slate-800 text-[11px] transition cursor-pointer"
                            title="Heading 2 (## Heading)"
                          >
                            H2
                          </button>
                          <button
                            type="button"
                            onClick={() => applyTextFormatting("h3", "template")}
                            className="px-2 py-1 bg-white hover:bg-slate-200 border border-slate-200 rounded font-bold text-slate-800 text-[11px] transition cursor-pointer"
                            title="Heading 3 (### Heading)"
                          >
                            H3
                          </button>
                          <span className="text-slate-300">|</span>
                          <button
                            type="button"
                            onClick={() => applyTextFormatting("bullet", "template")}
                            className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                            title="Bullet list (• Item)"
                          >
                            <List className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => applyTextFormatting("number", "template")}
                            className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                            title="Numbered list (1. Item)"
                          >
                            <ListOrdered className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => applyTextFormatting("link", "template")}
                            className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                            title="Insert Link ([Text](https://...))"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => applyTextFormatting("hr", "template")}
                            className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-800 transition cursor-pointer"
                            title="Horizontal line (---)"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="ml-auto text-[10px] text-slate-400 font-medium hidden sm:inline">
                            Logo header &amp; footer auto-included
                          </span>
                        </div>

                        <textarea
                          ref={templateBodyRef}
                          rows={8}
                          placeholder="Write your email body here... Click any dynamic tag above to insert it at your cursor, or use formatting buttons above."
                          value={formBody}
                          onChange={(e) => setFormBody(e.target.value)}
                          onFocus={() => setTemplateInsertTarget("body")}
                          onClick={() => setTemplateInsertTarget("body")}
                          onKeyUp={() => setTemplateInsertTarget("body")}
                          className={`w-full p-3 text-xs border rounded-b-xl border-t-0 bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 leading-relaxed font-sans resize-y transition ${templateInsertTarget === "body" ? "border-blue-500 ring-2 ring-blue-500/15" : "border-slate-300"
                            }`}
                        />
                      </div>

                      {/* Detected Tags Live Feedback */}
                      <div className="p-2.5 bg-slate-100/80 border border-slate-200 rounded-xl text-xs flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-700 text-[11px]">Tags active in template:</span>
                          {detectedTemplateTags.length > 0 ? (
                            detectedTemplateTags.map((tag) => (
                              <span
                                key={tag}
                                className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-md font-mono text-[10px] font-semibold"
                              >
                                &#123;{tag}&#125;
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400 text-[11px] italic">None added yet</span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setTemplatePreviewMode(true)}
                          className="text-blue-600 hover:underline font-bold text-[11px] flex items-center gap-1 cursor-pointer ml-auto"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Preview Resolution</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Form Footer Action Buttons */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setTemplateFormOpen(false)}
                      className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-100 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveTemplate}
                      disabled={savingTemplate || !formName.trim() || !formBody.trim()}
                      className="px-5 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      {savingTemplate ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      <span>{savingTemplate ? "Saving..." : editingTemplate ? "Update Template" : "Create Template"}</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Template List Cards */}
              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                {Array.from(new Set(emailTemplates.map((t) => t.category))).map((cat) => {
                  const group = emailTemplates.filter((t) => t.category === cat);
                  return (
                    <div key={cat} className="space-y-2">
                      <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
                        <span className="text-xs font-black uppercase tracking-wider text-slate-500">{cat}</span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold">
                          {group.length}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {group.map((t) => (
                          <div
                            key={t.id}
                            className="bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-3.5 space-y-2.5 transition shadow-2xs flex flex-col justify-between"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="text-xs font-black text-slate-800 line-clamp-1">{t.name}</h4>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditTemplate(t)}
                                    className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                                    title="Edit this template"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTemplate(t.id)}
                                    className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                                    title="Delete this template"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {t.description && (
                                <p className="text-[11px] text-slate-500 line-clamp-1">{t.description}</p>
                              )}

                              <div className="p-2 bg-slate-50 border border-slate-100 rounded-lg text-[11px] text-slate-600 space-y-1">
                                <div className="font-semibold text-slate-700 truncate">
                                  Subject: <span className="font-normal text-slate-600">{t.subject}</span>
                                </div>
                                <div className="text-[10px] text-slate-500 line-clamp-2 leading-relaxed">
                                  {t.body}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-1 text-[11px]">
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectEmailTemplate(t.id);
                                  setManageTemplatesModalOpen(false);
                                }}
                                className="w-full py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg text-center transition cursor-pointer"
                              >
                                Use in Composer →
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}

                {emailTemplates.length === 0 && (
                  <div className="text-center py-12 text-slate-400 space-y-2">
                    <FileText className="w-8 h-8 mx-auto text-slate-300" />
                    <p className="text-xs font-semibold">No templates found.</p>
                    <button
                      type="button"
                      onClick={handleResetTemplates}
                      className="text-xs text-blue-600 underline font-bold cursor-pointer"
                    >
                      Click here to load standard default templates
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        {/* =========================================================================
      {/* =========================================================================
          MODAL: INSPECTION GPS
         ========================================================================= */}
        {gpsModalOpen && activeGpsLead && (
          <GpsModal
            lead={activeGpsLead}
            statusMessage={gpsStatusMessage}
            onClose={() => setGpsModalOpen(false)}
            onCapture={handleCaptureGps}
          />
        )}

        {/* =========================================================================
          MODAL: 10-YEAR WARRANTY CARD (HTML5 Canvas)
         ========================================================================= */}
        {warrantyModalOpen && activeWarrantyLead && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center p-4 sm:pt-10 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full p-6 space-y-4 my-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-lg font-black text-slate-900">10-Year Waterproof Warranty Certificate</h2>
                  <div className="text-xs text-slate-500">Customer: {activeWarrantyLead.name}</div>
                </div>
                <button
                  onClick={() => setWarrantyModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Warranty ON / OFF Slider Switch */}
              <div className={`p-4 rounded-xl border transition-all ${warrantyProvided
                ? "bg-emerald-50/80 border-emerald-300 shadow-2xs"
                : "bg-rose-50/90 border-rose-300 shadow-2xs"
                }`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className={`p-2.5 rounded-xl shrink-0 ${warrantyProvided ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                      }`}>
                      {warrantyProvided ? (
                        <ShieldCheck className="w-5 h-5" />
                      ) : (
                        <ShieldAlert className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-black text-slate-900">
                          10-Year Waterproof Warranty:
                        </span>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black tracking-wide ${warrantyProvided
                          ? "bg-emerald-600 text-white"
                          : "bg-rose-600 text-white"
                          }`}>
                          {warrantyProvided ? "Warranty Provided (ON)" : "Warranty Not Provided (OFF)"}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {warrantyProvided
                          ? "Warranty is active for this inquiry. Official certificate will be generated and marked 'Warranty Provided'."
                          : "Warranty is turned OFF. Groutix is NOT providing warranty for this job. Marked as 'Warranty Not Provided'."}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Slider Switch */}
                  <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center bg-white/80 px-3 py-1.5 rounded-xl border border-slate-200">
                    <span className={`text-xs font-bold transition-colors ${!warrantyProvided ? "text-rose-700 font-black" : "text-slate-400"}`}>
                      OFF
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={warrantyProvided}
                      onClick={() => {
                        const nextVal = !warrantyProvided;
                        setWarrantyProvided(nextVal);
                        if (activeWarrantyLead) {
                          updateLeadField(activeWarrantyLead.id, {
                            warrantyProvided: nextVal,
                            warranty: {
                              ...(activeWarrantyLead.warranty || {}),
                              provided: nextVal,
                            },
                          });
                          setActiveWarrantyLead({
                            ...activeWarrantyLead,
                            warrantyProvided: nextVal,
                            warranty: {
                              ...(activeWarrantyLead.warranty || {}),
                              provided: nextVal,
                            },
                          });
                        }
                      }}
                      className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${warrantyProvided ? "bg-emerald-600" : "bg-slate-300"
                        }`}
                      title={warrantyProvided ? "Click slider to Turn OFF Warranty" : "Click slider to Turn ON Warranty"}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ease-in-out ${warrantyProvided ? "translate-x-8" : "translate-x-1"
                          }`}
                      />
                    </button>
                    <span className={`text-xs font-bold transition-colors ${warrantyProvided ? "text-emerald-700 font-black" : "text-slate-400"}`}>
                      ON
                    </span>
                  </div>
                </div>
              </div>

              {/* When Warranty is turned OFF */}
              {!warrantyProvided ? (
                <div className="p-5 bg-rose-50/70 border border-rose-200 rounded-xl space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-rose-100 rounded-lg shrink-0 text-rose-700 mt-0.5">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-rose-900">Warranty Coverage Disabled For This Inquiry</h3>
                      <p className="text-xs text-rose-700 mt-1 leading-relaxed">
                        You have set this query to <strong>Warranty Not Provided</strong>. No 10-year waterproof warranty certificate will be emailed to the customer. When completed, this query will be explicitly stamped with <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-rose-200 text-rose-900 font-black text-[10px]">⚠️ Warranty Not Provided</span> across all reports, client cards, and achievements.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-rose-200">
                    <div className="text-xs text-rose-600 font-medium">
                      To re-enable warranty, click the slider switch above to <strong>ON</strong>.
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setWarrantyModalOpen(false)}
                        className="px-4 py-2 border border-slate-300 bg-white rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeWarrantyLead) {
                            updateLeadField(activeWarrantyLead.id, {
                              warrantyProvided: false,
                              warranty: {
                                ...(activeWarrantyLead.warranty || {}),
                                provided: false,
                              },
                            });
                          }
                          setWarrantyModalOpen(false);
                        }}
                        className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shadow-xs transition-colors cursor-pointer"
                      >
                        Save &amp; Confirm (Warranty Not Provided)
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Warranty Form Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Job / Certificate No.</label>
                      <input
                        type="text"
                        value={warrantyJobNo}
                        onChange={(e) => setWarrantyJobNo(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Completion Date</label>
                      <input
                        type="date"
                        value={warrantyCompletion}
                        onChange={(e) => {
                          setWarrantyCompletion(e.target.value);
                          const d = new Date(e.target.value);
                          if (!isNaN(d.getTime())) {
                            d.setFullYear(d.getFullYear() + 10);
                            setWarrantyExpiry(d.toISOString().slice(0, 10));
                          }
                        }}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Warranty Expiry (10 Yrs)</label>
                      <input
                        type="date"
                        value={warrantyExpiry}
                        readOnly
                        className="w-full p-2 bg-slate-100 border border-slate-200 rounded-lg font-bold text-emerald-700"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Date Issued</label>
                      <input
                        type="date"
                        value={warrantyIssued}
                        onChange={(e) => setWarrantyIssued(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Customer Name</label>
                      <input
                        type="text"
                        value={warrantyCustomer}
                        onChange={(e) => setWarrantyCustomer(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Authorised By</label>
                      <input
                        type="text"
                        value={warrantyAuthorised}
                        onChange={(e) => setWarrantyAuthorised(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="font-bold text-slate-700 block mb-1">Property Address</label>
                      <input
                        type="text"
                        value={warrantyAddress}
                        onChange={(e) => setWarrantyAddress(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Tab Switcher */}
                  <div className="flex items-center justify-between border-b border-slate-200 pt-2 pb-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setWarrantyTab("page1")}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${warrantyTab === "page1"
                          ? "bg-[#071c4d] text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                      >
                        Page 1: Warranty Certificate
                      </button>
                      <button
                        type="button"
                        onClick={() => setWarrantyTab("page2")}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${warrantyTab === "page2"
                          ? "bg-[#071c4d] text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                      >
                        Page 2: Terms &amp; Conditions
                      </button>
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
                      Official 2-Page Executive Template
                    </span>
                  </div>

                  {warrantyTab === "page1" && !warrantyTemplate && (
                    <p role="status" className={`text-xs font-medium ${warrantyTemplateError ? "text-red-600" : "text-slate-500"}`}>
                      {warrantyTemplateError ? "Could not load the certificate artwork. Close and reopen the warranty to retry." : "Loading certificate artwork…"}
                    </p>
                  )}

                  {/* Canvas Preview */}
                  <div className="border border-slate-300 rounded-xl overflow-hidden bg-slate-200 max-h-[60vh] overflow-y-auto flex justify-center p-3">
                    <canvas
                      ref={canvasRef}
                      width={warrantyTab === "page1" ? WARRANTY_CERTIFICATE_WIDTH : 1000}
                      height={warrantyTab === "page1" ? WARRANTY_CERTIFICATE_HEIGHT : 630}
                      className="w-full max-w-[780px] h-auto shadow-md rounded bg-white block"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-[11px] text-slate-500 gap-1 px-1">
                    <span>Warranty governed by Australian Consumer Law &amp; Groutix 10-Year Shower Warranty Terms</span>
                    <a
                      href="/terms-conditions"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 underline font-bold inline-flex items-center gap-1 hover:text-blue-800"
                    >
                      <span>View Full Terms &amp; Conditions</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="text-[11px] text-slate-500">
                      <span>High-resolution PNG warranty certificate ready to download or email to customer.</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={downloadWarrantyCard}
                        disabled={warrantyTab === "page1" && !warrantyTemplate}
                        className="flex items-center gap-1.5 px-4 py-2 border border-slate-300 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-100"
                      >
                        <Download className="w-4 h-4" />
                        Download PNG
                      </button>
                      <button
                        type="button"
                        onClick={handleSendWarranty}
                        disabled={warrantyTab === "page1" && !warrantyTemplate}
                        className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700"
                        title="Email the warranty PNG certificate to the customer and mark it sent"
                      >
                        <Send className="w-4 h-4" />
                        Email to Customer
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
      {/* =========================================================================
          MODAL: CLIENT JOB CARD (Manager workflow)
         ========================================================================= */}
        {jobCardLead && (
          <JobCardModal lead={jobCardLead} onClose={() => setJobCardLead(null)} />
        )}
        {/* =========================================================================
          MODAL: AUTO INVOICE
         ========================================================================= */}
        {invoiceModalOpen && activeInvoiceLead && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-start justify-center p-4 sm:pt-10 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full p-6 space-y-4 my-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-lg font-black text-slate-900">Tax Invoice Generator</h2>
                  <DocumentDeliveryStatus label="Invoice"
                    sentAt={invoiceDelivery?.invoices.find(invoice => invoice.id === activeInvoiceLead.id)?.invoiceSentAt || activeInvoiceLead.invoiceSentAt}
                    openedAt={invoiceDelivery?.invoices.find(invoice => invoice.id === activeInvoiceLead.id)?.invoiceOpenedAt || activeInvoiceLead.invoiceOpenedAt} />
                </div>
                <button
                  onClick={() => { ++invoiceLoadVersion.current; setInvoiceListBusy(false); setInvoiceModalOpen(false); }}
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <p className="font-bold">Customer invoices</p>
                <div className="flex flex-wrap gap-2">
                  {customerInvoices.map(item => {
                    const delivery = invoiceDelivery?.invoices.find(invoice => invoice.id === item.id) || item;
                    const invoiceStatus = invoicePaymentStatus({ ...item, invoiceSentAt: delivery.invoiceSentAt || item.invoiceSentAt });
                    const invoiceStatusLabel = invoiceStatus === "paid" ? "Paid" : invoiceStatus === "partial" ? "Partially paid" : invoiceStatus === "pending" ? "Payment pending" : "Not sent";
                    return <div key={item.id} className={`space-y-2 rounded-lg border p-3 ${item.id === activeInvoiceLead.id ? "border-teal-600 bg-teal-50" : "bg-white"}`}>
                      <button type="button" disabled={invoiceListBusy || savingInvoice || sendingInvoice}
                        onClick={() => { if (item.id === activeInvoiceLead.id || window.confirm("Switch invoice? Unsaved edits will be discarded.")) selectInvoice(item); }}
                        className="w-full text-left">
                        <span className="block font-bold">{item.invoiceNumber} · ${Number(item.invoiceAmount || 0).toFixed(2)} · {invoiceStatusLabel}</span>
                        <span>{item.sourceQuoteNumber ? `Quote ${item.sourceQuoteNumber}` : "Existing job invoice"} · {item.qboInvoiceId ? "QuickBooks synced" : "Not synced"}</span>
                      </button>
                      {delivery.invoiceSentAt || delivery.invoiceOpenedAt
                        ? <DocumentDeliveryStatus label="Invoice" sentAt={delivery.invoiceSentAt} openedAt={delivery.invoiceOpenedAt} />
                        : <p className="text-[10px] text-slate-500">Invoice not sent yet</p>}
                      {["finance", "manager", "super_admin"].includes(role) && canDeleteInvoiceDraft({ ...item,
                        invoiceSentAt: delivery.invoiceSentAt || item.invoiceSentAt, invoiceOpenedAt: delivery.invoiceOpenedAt || item.invoiceOpenedAt,
                      }) && <button type="button" disabled={invoiceListBusy || savingInvoice || sendingInvoice}
                        className="text-[11px] font-semibold text-rose-700 underline disabled:opacity-50" onClick={() => void deleteInvoiceDraft(item)}>Delete draft</button>}
                    </div>;
                  })}
                </div>
                <p>Total invoiced: ${customerInvoices.reduce((sum, item) => sum + Number(item.invoiceAmount || 0), 0).toFixed(2)} · Outstanding: ${(customerInvoices.reduce((sum, item) => sum + invoiceBalance(item).remainingCents, 0) / 100).toFixed(2)}</p>
                {["finance", "manager", "super_admin"].includes(role) && <select aria-label="Create invoice from accepted quote" value="" disabled={invoiceListBusy || savingInvoice || sendingInvoice}
                  className="w-full rounded-lg border p-2" onChange={event => { if (event.target.value && window.confirm("Open the invoice for this accepted quote? Unsaved edits will be discarded.")) void createInvoiceForQuote(event.target.value); }}>
                  <option value="">{invoiceListBusy ? "Loading invoices…" : "Create / open invoice from an accepted quote…"}</option>
                  {invoiceQuotes.map(quote => <option key={quote.id} value={quote.id}>{quote.number || quote.title} — {quote.title}</option>)}
                </select>}
                {!invoiceListBusy && !invoiceQuotes.length && <p>No accepted quotes available. Accept the agreed quote before creating its invoice.</p>}
                {activeInvoiceLead.sourceQuoteId && <p>Source: {activeInvoiceLead.sourceQuoteNumber || activeInvoiceLead.sourceQuoteId}. Agreed items and GST are preserved. Payment status applies only to this invoice.</p>}
                {activeInvoiceLead.invoiceNumber && ["finance", "manager", "super_admin"].includes(role) && <button type="button" onClick={() => openInvoicePayment(activeInvoiceLead.invoiceParentId || activeInvoiceLead.id, "full", activeInvoiceLead.id)} className="font-semibold text-teal-700 underline">Receive payment</button>}
                {activeInvoiceLead.paymentReceipt && <button type="button" onClick={() => openPaymentReceipt(activeInvoiceLead.id)} className="font-semibold text-teal-700 underline">View / email payment receipt</button>}
                {activeInvoiceLead.invoiceNumber && <SendInvoiceToQuickBooksButton key={activeInvoiceLead.id} lead={activeInvoiceLead} onSynced={item => {
                  setActiveInvoiceLead(item);
                  setCustomerInvoices(current => current.map(invoice => invoice.id === item.id ? item : invoice));
                  if (invoiceCustomer) void refreshCustomerInvoices(invoiceCustomer, invoiceLoadVersion.current);
                }} />}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Customer</label>
                    <input
                      type="text"
                      readOnly
                      value={activeInvoiceLead.name || ""}
                      className="w-full p-2 bg-slate-100 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Service</label>
                    <input
                      type="text"
                      disabled={Boolean(activeInvoiceLead.sourceQuoteId || activeInvoiceLead.invoiceSentAt || activeInvoiceLead.qboInvoiceId || activeInvoiceLead.amountPaid || activeInvoiceLead.paymentReceipt || activeInvoiceLead.invoiceStatus === "Paid")}
                      value={invoiceService}
                      onChange={(e) => setInvoiceService(e.target.value)}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Description</label>
                    <textarea
                      rows={4}
                      disabled={Boolean(activeInvoiceLead.sourceQuoteId || activeInvoiceLead.invoiceSentAt || activeInvoiceLead.qboInvoiceId || activeInvoiceLead.amountPaid || activeInvoiceLead.paymentReceipt || activeInvoiceLead.invoiceStatus === "Paid")}
                      value={invoiceDescription}
                      onChange={(e) => setInvoiceDescription(e.target.value)}
                      className="w-full p-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-700 block text-[11px] uppercase tracking-wider">Extra / Add-On Work (Editable)</label>
                      {(activeInvoiceLead.technicianNotes || activeInvoiceLead.scopeNotes) && (
                        <span className="text-[9.5px] font-black text-amber-800 bg-amber-200/80 px-1.5 py-0.5 rounded">
                          From Technician Notes
                        </span>
                      )}
                    </div>
                    <div>
                      <label className="font-bold text-slate-600 text-[11px] block mb-1">Heading / Title</label>
                      <input
                        type="text"
                        placeholder="Additional Work"
                        value={invoiceExtraWorkTitle}
                        onChange={(e) => setInvoiceExtraWorkTitle(e.target.value)}
                        className="w-full p-2 border border-amber-200 rounded-lg text-xs bg-white font-semibold text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-600 text-[11px] block mb-1">Description (Optional)</label>
                      <textarea
                        rows={2}
                        placeholder="e.g. Additional silicone replacement in second bathroom, or discount details"
                        value={invoiceExtraWork}
                        onChange={(e) => setInvoiceExtraWork(e.target.value)}
                        className="w-full p-2 border border-amber-200 rounded-lg text-xs bg-white"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="font-bold text-slate-600 text-xs whitespace-nowrap">Extra Charge / Discount ($):</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="0"
                        disabled={Boolean(activeInvoiceLead.qboInvoiceId)}
                        value={invoiceExtraCharge === 0 ? "" : String(invoiceExtraCharge)}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "" || val === "-" || /^-?\d*\.?\d*$/.test(val)) {
                            setInvoiceExtraCharge(val);
                          }
                        }}
                        onBlur={() => {
                          const num = Number(invoiceExtraCharge);
                          setInvoiceExtraCharge(Number.isFinite(num) ? num : 0);
                        }}
                        className="w-24 p-2 border border-amber-200 rounded-lg text-xs font-bold bg-white"
                      />
                      {(Number(invoiceExtraCharge) || 0) !== 0 && (
                        <span className={`text-xs font-semibold ${(Number(invoiceExtraCharge) || 0) < 0 ? "text-emerald-700" : "text-amber-700"}`}>
                          {(Number(invoiceExtraCharge) || 0) < 0
                            ? `Discount: -$${Math.abs(Number(invoiceExtraCharge) || 0).toFixed(2)} · `
                            : `Extra: +$${(Number(invoiceExtraCharge) || 0).toFixed(2)} · `}
                          New total: ${(invoicePrice + (Number(invoiceExtraCharge) || 0)).toFixed(2)}
                        </span>
                      )}
                    </div>
                    {activeInvoiceLead.qboInvoiceId ? <p className="text-[11px] text-amber-800">This invoice is synced to QuickBooks. Add new charges on a separate invoice.</p> : invoiceBalance(activeInvoiceLead).paidCents > 0 && <p className="text-[11px] text-amber-800">Previously received: ${(invoiceBalance(activeInvoiceLead).paidCents / 100).toFixed(2)} · Outstanding after changes: ${Math.max(0, invoicePrice + (Number(invoiceExtraCharge) || 0) - invoiceBalance(activeInvoiceLead).paidCents / 100).toFixed(2)}. Saving extra charges preserves the original receipt and updates the balance.</p>}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Total (incl GST)</label>
                      <input
                        type="number"
                        disabled={Boolean(activeInvoiceLead.sourceQuoteId || activeInvoiceLead.invoiceSentAt || activeInvoiceLead.qboInvoiceId || activeInvoiceLead.amountPaid || activeInvoiceLead.paymentReceipt || activeInvoiceLead.invoiceStatus === "Paid")}
                        value={invoicePrice || ""}
                        placeholder="0.00"
                        onChange={(e) => setInvoicePrice(parseFloat(e.target.value) || 0)}
                        className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Payment Status</label>
                      <select
                        value={invoiceStatus}
                        onChange={(e) => setInvoiceStatus(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg"
                      >
                        <option value="Unpaid">Unpaid</option>
                        {activeInvoiceLead.invoiceStatus === "Partially Paid" && <option value="Partially Paid">Partially Paid</option>}
                        <option value="Paid">Paid</option>
                      </select>
                    </div>
                  </div>

                  {/* Editable Payment Information Box */}
                  <div className="pt-2.5 border-t border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                        💳 Payment &amp; Bank Details
                      </label>
                      <span className="text-[10px] text-slate-400">Shown in payment box</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Bank Name</label>
                        <input
                          type="text"
                          value={invoiceBankName}
                          onChange={(e) => {
                            setInvoiceBankName(e.target.value);
                            if (activeInvoiceLead?.leadBrand !== "groutncaulk") {
                              try { localStorage.setItem("groutix_inv_bank", e.target.value); } catch { }
                            }
                          }}
                          placeholder="ANZ"
                          className="w-full p-2 text-xs border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 block mb-0.5">BSB</label>
                        <input
                          type="text"
                          value={invoiceBsb}
                          onChange={(e) => {
                            setInvoiceBsb(e.target.value);
                            if (activeInvoiceLead?.leadBrand !== "groutncaulk") {
                              try { localStorage.setItem("groutix_inv_bsb", e.target.value); } catch { }
                            }
                          }}
                          placeholder="013442"
                          className="w-full p-2 text-xs border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Account Name</label>
                        <input
                          type="text"
                          value={invoiceAccountName}
                          onChange={(e) => {
                            setInvoiceAccountName(e.target.value);
                            if (activeInvoiceLead?.leadBrand !== "groutncaulk") {
                              try { localStorage.setItem("groutix_inv_acc_name", e.target.value); } catch { }
                            }
                          }}
                          placeholder={getLeadBrand(activeInvoiceLead?.leadBrand).legalName}
                          className="w-full p-2 text-xs border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Account Number</label>
                        <input
                          type="text"
                          value={invoiceAccountNumber}
                          onChange={(e) => {
                            const accountNumber = e.target.value.replace(/\s+/g, "");
                            setInvoiceAccountNumber(accountNumber);
                            if (activeInvoiceLead?.leadBrand !== "groutncaulk") {
                              try { localStorage.setItem("groutix_inv_acc_num", accountNumber); } catch { }
                            }
                          }}
                          placeholder="Enter account number"
                          className="w-full p-2 text-xs border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Payment Due Date Note</label>
                      <input
                        type="text"
                        value={invoiceDueDate}
                        onChange={(e) => {
                          setInvoiceDueDate(e.target.value);
                          if (activeInvoiceLead?.leadBrand !== "groutncaulk") {
                              try { localStorage.setItem("groutix_inv_due_date", e.target.value); } catch { }
                            }
                        }}
                        placeholder="Within 7 days of invoice date"
                        className="w-full p-2 text-xs border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {/* Invoice Preview (Matches official Groutix Tax Invoice layout) */}
                <div className="border border-slate-300 rounded-xl p-5 bg-white space-y-3 font-sans shadow-sm text-slate-800 max-h-[70vh] overflow-y-auto">
                  {/* 1. Header: Logo & Right Column */}
                  <div className="flex items-start justify-between gap-4 pb-1">
                    <div>
                      <img src={groutCaulkInvoice ? invoiceBrand.logo : siteLogoUrl} alt={invoiceBrand.name} className="h-10 object-contain" />
                    </div>
                    <div className="text-right text-[10px] leading-tight text-slate-700 space-y-0.5">
                      {groutCaulkInvoice ? <div>{invoiceBrand.address}</div> : <><div>Melbourne</div><div>VIC</div></>}
                      <div>{invoiceBrand.phone}</div>
                      <div>{invoiceBrand.email}</div>
                      <div className="pt-2 font-bold text-base text-[#d4af37]">Tax Invoice</div>
                      <div className="font-bold text-slate-900">{invoiceBrand.registration}</div>
                      <div className="pt-1.5 text-slate-900">Invoice # {invoiceNumberForJob(activeInvoiceLead)}</div>
                      <div className="text-slate-600">{new Date().toLocaleDateString("en-AU", { timeZone: "Australia/Sydney", day: "2-digit", month: "short", year: "numeric" })}</div>
                    </div>
                  </div>

                  {/* 2. Customer / Billing Address */}
                  <div className="text-[11px] leading-relaxed text-slate-800">
                    <div className="font-bold text-slate-900">{activeInvoiceLead.name}</div>
                    {activeInvoiceLead.address && <div>{activeInvoiceLead.address}</div>}
                    {(activeInvoiceLead.phone || activeInvoiceLead.email) && (
                      <div className="text-slate-500 text-[10px]">
                        {[activeInvoiceLead.phone, activeInvoiceLead.email].filter(Boolean).join(" • ")}
                      </div>
                    )}
                  </div>

                  {/* 3. WORK COMPLETED */}
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-[#e5a910] uppercase tracking-wide">WORK COMPLETED</div>
                    {(() => {
                      const workText = invoiceDescription || invoiceService || (groutCaulkInvoice ? "Flexi Grout and resealing" : "Full shower epoxy regrouting, deep clean, and perimeter silicone reseal.");
                      const lines = workText.split("\n").filter((l) => l.trim());
                      if (lines.length <= 1) {
                        return <div className="text-[11px] text-slate-700">{workText}</div>;
                      }
                      return (
                        <ul className="space-y-0.5">
                          {lines.map((line, i) => (
                            <li key={i} className="flex items-start gap-1 text-[11px] text-slate-700 leading-snug">
                              <span className="text-[#e5a910] font-bold shrink-0 mt-px">•</span>
                              <span>{line.replace(/^[•o]\s*/, "").trim()}</span>
                            </li>
                          ))}
                        </ul>
                      );
                    })()}
                  </div>

                  {/* 4. Table */}
                  {(() => {
                    const extraVal = Number(invoiceExtraCharge) || 0;
                    const effectiveTotal = (invoicePrice || 0) + extraVal;
                    const subtotal = effectiveTotal / (1 + invoiceGst / 100);
                    const gst = effectiveTotal - subtotal;
                    return (
                      <>
                        <div>
                          <div className="grid grid-cols-12 text-[10px] font-bold text-[#e5a910] uppercase pb-1 border-b border-slate-200">
                            <div className="col-span-6">DESCRIPTION</div>
                            <div className="col-span-2 text-right">QUANTITY</div>
                            <div className="col-span-2 text-right">PRICE</div>
                            <div className="col-span-2 text-right">TOTAL</div>
                          </div>
                          <div className="grid grid-cols-12 text-[11px] text-slate-800 py-1.5 border-b border-slate-200 items-start">
                            <div className="col-span-6">
                              <div className="font-semibold">{invoiceService || "Shower Cubicle Regrouting"}</div>
                              {invoiceDescription && (
                                <ul className="mt-1 space-y-0.5">
                                  {invoiceDescription.split("\n").filter((l) => l.trim()).map((line, li) => (
                                    <li key={li} className="flex items-start gap-1 text-[10px] text-slate-500 leading-snug">
                                      <span className="text-blue-600 font-bold shrink-0 mt-px">•</span>
                                      <span>{line.replace(/^[•o]\s*/, "").trim()}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                            <div className="col-span-2 text-right">1</div>
                            <div className="col-span-2 text-right">${(invoicePrice || 0).toFixed(2)}</div>
                            <div className="col-span-2 text-right font-bold">${(invoicePrice || 0).toFixed(2)}</div>
                          </div>
                          {(invoiceExtraWork || extraVal !== 0) && (
                            <div className="grid grid-cols-12 text-[11px] text-slate-800 py-1.5 border-b border-slate-200 items-start">
                              <div className="col-span-6">
                                <div className="font-semibold text-amber-700">{invoiceExtraWorkTitle || "Additional Work"}</div>
                                {invoiceExtraWork && <div className="text-[10px] text-slate-500 mt-0.5 whitespace-pre-wrap">{invoiceExtraWork}</div>}
                              </div>
                              <div className="col-span-2 text-right">1</div>
                              <div className="col-span-2 text-right">{extraVal < 0 ? `-$${Math.abs(extraVal).toFixed(2)}` : `$${extraVal.toFixed(2)}`}</div>
                              <div className="col-span-2 text-right font-bold">{extraVal < 0 ? `-$${Math.abs(extraVal).toFixed(2)}` : `$${extraVal.toFixed(2)}`}</div>
                            </div>
                          )}
                        </div>

                        {/* 5. Financial Summary */}
                        <div className="text-right text-[11px] space-y-1 text-slate-800">
                          <div className="flex justify-end gap-6"><span className="text-slate-500 font-bold">SUBTOTAL</span> <span className="w-20">${subtotal.toFixed(2)}</span></div>
                          <div className="flex justify-end gap-6"><span className="text-slate-500 font-bold">GST ({invoiceGst}%)</span> <span className="w-20">${gst.toFixed(2)}</span></div>
                          <div className="flex justify-end gap-6 font-bold"><span className="text-slate-900">TOTAL</span> <span className="w-20">${effectiveTotal.toFixed(2)}</span></div>
                          <div className="flex justify-end gap-6"><span className="text-slate-500 font-bold">AMOUNT PAID</span> <span className="w-20">${invoiceStatus === "Paid" ? effectiveTotal.toFixed(2) : "0.00"}</span></div>
                          <div className="flex justify-end gap-6 font-black text-sm text-slate-900"><span>BALANCE DUE</span> <span className="w-20">${invoiceStatus === "Paid" ? "0.00" : effectiveTotal.toFixed(2)}</span></div>
                        </div>
                      </>
                    );
                  })()}

                  {/* 6. HOW TO PAY: */}
                  <div className="space-y-1 pt-1">
                    <div className="text-xs font-bold text-[#e5a910] uppercase tracking-wide">HOW TO PAY:</div>
                    <div className="text-[10px] text-slate-700">We accept payment by: Deposit</div>

                    {/* Coral/red payment box with dynamic values */}
                    <div className="border border-red-300 rounded-lg p-2.5 bg-red-50/20 max-w-sm text-[10px] space-y-0.5">
                      <div className="font-black text-[11px] text-slate-900 pb-0.5">PAYMENT INFORMATION</div>
                      <div className="text-slate-700">• Bank Name: <span className="font-bold text-slate-900">{invoiceBankName || (groutCaulkInvoice ? "—" : "ANZ")}</span></div>
                      <div className="text-slate-700">• Account Name: <span className="font-bold text-slate-900">{invoiceAccountName || getLeadBrand(activeInvoiceLead?.leadBrand).legalName}</span></div>
                      <div className="text-slate-700">• Account Number: <span className="font-bold text-slate-900">{activeInvoiceLead?.leadBrand === "groutncaulk" ? invoiceAccountNumber : resolveInvoiceAccountNumber(invoiceAccountNumber)}</span></div>
                      <div className="text-slate-700">• BSB: <span className="font-bold text-slate-900">{invoiceBsb || (groutCaulkInvoice ? "—" : "013442")}</span></div>
                    </div>
                  </div>

                  {/* 7. TERMS & CONDITIONS */}
                  <div className="text-center pt-2 space-y-0.5">
                    <div className="text-xs font-black text-[#1e4e8c] tracking-wide uppercase">TERMS &amp; CONDITIONS</div>
                    <div className="text-[10px] text-slate-600 space-y-0.5">
                      <div>• Payment is due {invoiceDueDate || (groutCaulkInvoice ? "as agreed with Grout & Caulk" : "within 7 days of invoice date")}</div>
                      <div>• Access our Terms &amp; Conditions</div>
                      <a
                        href={invoiceBrand.termsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 underline font-medium"
                      >
                        {invoiceBrand.termsUrl}
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {invoiceSaveError && <p role="alert" className="text-sm font-semibold text-red-700">{invoiceSaveError}</p>}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    const extraVal = Number(invoiceExtraCharge) || 0;
                    const q = new URLSearchParams({
                      bankName: invoiceBankName,
                      accountName: invoiceAccountName,
                      accountNumber: invoiceAccountNumber,
                      bsb: invoiceBsb,
                      dueDate: invoiceDueDate,
                      price: String(invoicePrice + extraVal),
                      extraWorkTitle: invoiceExtraWorkTitle || "Additional Work",
                      extraWork: invoiceExtraWork,
                      extraCharge: String(extraVal),
                      gst: String(invoiceGst),
                      status: invoiceStatus,
                      service: invoiceService,
                      description: invoiceDescription,
                    });
                    window.open(`/api/admin/invoice/pdf/${activeInvoiceLead.id}?${q.toString()}`, "_blank");
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100"
                  title="Print or view official PDF invoice with current payment information"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / View PDF
                </button>
                <button
                  type="button"
                  onClick={handleSaveInvoice}
                  disabled={invoiceListBusy || savingInvoice || sendingInvoice || Boolean(invoiceCustomer?.hasCustomerQuotes && !activeInvoiceLead.invoiceNumber)}
                  className="px-5 py-2 bg-white border border-teal-700 text-teal-700 rounded-xl text-xs font-bold hover:bg-teal-50"
                >
                  {savingInvoice ? "Saving…" : "Save Invoice"}
                </button>
                <button
                  type="button"
                  onClick={handleSendInvoice}
                  disabled={invoiceListBusy || savingInvoice || sendingInvoice || !activeInvoiceLead.email || Boolean(invoiceCustomer?.hasCustomerQuotes && !activeInvoiceLead.invoiceNumber)}
                  title={!activeInvoiceLead.email ? "No email address saved for this customer" : "Email this invoice to the customer"}
                  className="flex items-center gap-1.5 px-5 py-2 bg-teal-700 text-white rounded-xl text-xs font-bold hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sendingInvoice ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  {sendingInvoice ? "Sending…" : "Send Invoice"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
          MODAL: GROUTIX FIELD INSPECTION REPORT
         ========================================================================= */}
        {inspectionModalOpen && activeInspectionLead && (
          <InspectionModal
            isOpen={inspectionModalOpen}
            onClose={() => {
              setInspectionModalOpen(false);
              setActiveInspectionLead(null);
            }}
            lead={activeInspectionLead}
            currentUsername={username || undefined}
            technicians={assignableTechnicians}
            readOnly={isTechnician}
            onPhotosChanged={(photos) => {
              setActiveInspectionLead((prev) =>
                prev ? { ...prev, photos: photos as any, photosCount: photos.length } : prev
              );
              setLeads((prev) =>
                prev.map((l) =>
                  l.id === activeInspectionLead.id
                    ? { ...l, photos: photos as any, photosCount: photos.length }
                    : l
                )
              );
            }}
            onSave={async (report, method) => {
              const updates: Partial<Lead> = {
                inspectionReport: report,
              };
              if (method) {
                updates.status = "Inspection Completed";
                updates.inspectionCompletionMethod = method;
              }
              if (report.suggestedTechnician) {
                const tech = assignableTechnicians.find((t) => t.name === report.suggestedTechnician);
                updates.technician = report.suggestedTechnician;
                updates.technicianId = tech?.id || "";
              }
              // Propagate inspector's warranty selection to the finance-stage fields
              if (report.warrantyEligible === "NO") {
                updates.warrantyProvided = false;
                updates.warranty = { ...(activeInspectionLead.warranty || {}), provided: false };
              } else if (report.warrantyEligible === "YES") {
                updates.warrantyProvided = true;
                updates.warranty = { ...(activeInspectionLead.warranty || {}), provided: true };
              }
              const ok = await updateLeadField(activeInspectionLead.id, updates);
              if (ok) {
                setActiveInspectionLead((prev) => (prev ? { ...prev, ...updates } : null));
              }
              return ok;
            }}
          />
        )}

        {/* =========================================================================
      {/* =========================================================================
          MODAL: TEAM CHAT (staff-to-staff)
         ========================================================================= */}
        {chatWith && (
          <TeamChatModal
            chatWith={chatWith}
            chatMessages={chatMessages}
            chatText={chatText}
            chatLoading={chatLoading}
            chatSending={chatSending}
            username={username || ""}
            onClose={() => setChatWith(null)}
            setChatText={setChatText}
            onSend={sendChat}
          />
        )}

        {/* Start Job — days prompt */}
        {startJobPrompt && (
          <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-xs w-full mx-4 space-y-4">
              <div>
                <h3 className="text-base font-black text-slate-900">Start Job</h3>
                <p className="text-xs text-slate-500 mt-0.5">{startJobPrompt.lead.name || "Customer"} · {startJobPrompt.lead.address || ""}</p>
                {startJobPrompt.lead.jobAt && <p className="mt-2 text-xs font-semibold text-blue-700">{formatApptDate(startJobPrompt.lead.jobAt)} · {formatApptTime(startJobPrompt.lead.jobAt)} · {startJobPrompt.lead.technician || "Unassigned"}</p>}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600">How many days will this job take?</label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStartJobDays((d) => Math.max(1, d - 1))}
                    className="w-9 h-9 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 font-black text-lg hover:bg-slate-200 transition-colors cursor-pointer"
                  >−</button>
                  <span className="text-2xl font-black text-blue-600 w-8 text-center">{startJobDays}</span>
                  <button
                    type="button"
                    onClick={() => setStartJobDays((d) => Math.min(45, d + 1))}
                    className="w-9 h-9 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 font-black text-lg hover:bg-slate-200 transition-colors cursor-pointer"
                  >+</button>
                  <span className="text-xs text-slate-400 font-semibold">{startJobDays === 1 ? "Single day" : `${startJobDays} days`}</span>
                </div>
              </div>
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  disabled={Boolean(jobBookingsSaving[leadRowKey(startJobPrompt.lead)])}
                  onClick={async () => {
                    const saved = await updateJobBooking(startJobPrompt.lead, {
                      status: "Job In Progress",
                      jobTotalDays: startJobDays,
                      jobDaysDone: 1,
                    });
                    if (saved) setStartJobPrompt(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 transition-colors cursor-pointer shadow-xs"
                >
                  Start Job
                </button>
                <button
                  type="button"
                  onClick={() => setStartJobPrompt(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 font-bold text-sm hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Notify customer prompt for On the Way / Reached */}
        {notifyPrompt && (
          <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-xs w-full mx-4">
              <h3 className="text-base font-black text-slate-900 mb-1">
                {notifyPrompt.eventType === "en_route" ? "Notify customer you're on the way?" : "Notify customer you've arrived?"}
              </h3>
              <p className="text-xs text-slate-500 mb-5">
                {notifyPrompt.eventType === "en_route"
                  ? `We will attempt SMS and email, with an approximate ETA and tracking link when available, to ${notifyPrompt.lead.name || "the customer"}. Keep this dashboard open and allow location access to share updates.`
                  : `We will attempt SMS and email letting ${notifyPrompt.lead.name || "the customer"} know you've arrived.`}
              </p>
              {notifyPrompt.lead.activeBooking && <p className="mb-3 text-xs font-semibold text-blue-700">Booking: {formatApptDate(notifyPrompt.lead.activeBooking.start)} · {formatApptTime(notifyPrompt.lead.activeBooking.start)}</p>}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => executeOnTheWayNotification(notifyPrompt.lead, notifyPrompt.eventType)}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 transition-colors cursor-pointer shadow-xs"
                >
                  Yes, notify
                </button>
                <button
                  type="button"
                  onClick={() => setNotifyPrompt(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 font-bold text-sm hover:bg-slate-200 transition-colors"
                >
                  Skip
                </button>
              </div>
            </div>
          </div>
        )}

        {notificationAttempt && <VisitNotificationDialog
          lead={notificationAttempt.lead} eventType={notificationAttempt.eventType} requestId={notificationAttempt.requestId}
          currentGps={liveGpsCoords} onResult={applyVisitNotificationResult} onBusy={visitNotificationBusy}
          onClose={() => setNotificationAttempt(null)} />}

        {/* ETA / notification toast */}
        {etaToast && (
          <div className="fixed bottom-6 right-6 z-[9999] bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl text-sm font-semibold flex items-center gap-3 animate-in slide-in-from-bottom-4">
            <span>{etaToast.msg}</span>
            <button
              onClick={() => setEtaToast(null)}
              className="text-slate-400 hover:text-white ml-2"
            >
              ✕
            </button>
          </div>
        )}
      </div>
      <InvoicePaymentModal onChanged={parent => { if (parent) { setStatusFilter(filter => statusFilterAfterChange(filter, leads.find(lead => lead.id === parent.id)?.status, parent.status)); publishCrmChange(parent); } void loadData(); if (invoiceModalOpen && invoiceCustomer && (!parent || parent.id === invoiceCustomer.id)) void refreshCustomerInvoices(invoiceCustomer, ++invoiceLoadVersion.current); }} />
      <PaymentReceiptModal />
    </AdminPageProvider>
  );
}
