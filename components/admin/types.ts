// Shared types for the admin CRM — imported by page.tsx and all sub-components.

export interface QuoteItem {
  templateNo?: string | number;
  code?: string;
  service?: string;
  scope?: string;
  description?: string;
  price?: number;
  qty?: number;
}

export interface CustomerMessage {
  deletedAt?: string;
  toEmail?: string;
  fromEmail?: string;
  emailMessageId?: string;
  id: string;
  from: "customer" | "groutix";
  channel?: "email" | "sms" | "lead" | "internal";
  subject?: string;
  text: string;
  time: string;
  initial?: boolean;
  read?: boolean;
  attachments?: {
    name: string;
    contentType?: string;
    size?: number;
    url?: string;
    secureUrl?: string;
    publicId?: string;
    contentId?: string;
  }[];
}

export interface GpsCheckin {
  lat: number;
  lng: number;
  accuracy?: number;
  time: string;
}

export interface WarrantyDoc {
  jobNo?: string;
  warrantyNo?: string;
  completionDate?: string;
  expiryDate?: string;
  customerName?: string;
  address?: string;
  authorisedBy?: string;
  dateIssued?: string;
  sentAt?: string;
  provided?: boolean;
}

export interface ActivityEntry {
  bookingId?: string;
  time: string;
  actor: string;
  action: string;
  detail?: string;
}

export interface Lead {
  leadBrand?: import("@/lib/leadBrand").LeadBrand;
  deletedAt?: string;
  /** Lightweight read model; fetch full details before editing quote content. */
  dashboardSummary?: boolean;
  hasQuoteSignature?: boolean;
  hasCustomerUnread?: boolean;
  hasCustomerReplied?: boolean;
  id: string;
  type?: "quote" | "support_ticket" | "lead";
  status: string;
  previousStatus?: string;
  createdAt: string;
  jobNo?: string;
  name?: string;
  phone?: string;
  email?: string;
  service?: string;
  enquiry?: string;
  message?: string;
  address?: string;
  city?: string;
  state?: string;
  assigned?: string;
  inspectorId?: string;
  inspectorUsername?: string;
  technician?: string;
  technicianId?: string;
  technicianUsername?: string;
  priority?: string;
  received?: string;
  contacted?: string;
  follow?: string;
  source?: string;
  notes?: string;
  technicianNotes?: string;
  inspectionNotes?: string;
  scopeNotes?: string;
  customerType?: string;
  agency?: string;
  tenants?: { name: string; phone: string; email?: string }[];
  areas?: string;
  leaking?: string;
  damagedTiles?: string;
  quoteItems?: QuoteItem[];
  quoteItemCode?: string;
  quoteScope?: string;
  quoteTaxMode?: "inclusive" | "exclusive" | "none";
  quoteTaxRate?: number;
  quoteTerms?: string;
  quoteUpdated?: string;
  quoteAmount?: number;
  photosCount?: number;
  photos?: {
    name: string;
    category?: string;
    contentType?: string;
    url?: string;
    secureUrl?: string;
    publicId?: string;
    dataUrl?: string;
    width?: number;
    height?: number;
    size?: number;
    added?: string;
    uploadedBy?: string;
  }[];
  messages?: CustomerMessage[];
  gps?: GpsCheckin | null;
  warranty?: WarrantyDoc;
  warrantyProvided?: boolean;
  activity?: ActivityEntry[];
  /** Compact audit evidence supplied by dashboard reads. */
  recordedWorkflowSteps?: Pick<ActivityEntry, "action" | "detail" | "bookingId">[];
  quoteReference?: string;
  quoteNumber?: string;
  hasCustomerQuotes?: boolean;
  acceptedCustomerQuoteCount?: number;
  quoteSentAt?: string;
  quoteOpenedAt?: string;
  quoteAcceptedAt?: string;
  quoteDeclinedAt?: string;
  quoteSignature?: string;
  quoteSignedName?: string;
  quoteSignedAt?: string;
  followUpStage?: number;
  followUpNext?: string;
  paymentReceipt?: import("@/lib/paymentReceipt").PaymentReceipt;
  receiptSentAt?: string;
  invoiceDraft?: import("@/lib/invoiceDraft").InvoiceDraft;
  invoiceAmount?: number;
  invoiceNumber?: string;
  customerInvoiceCount?: number;
  customerInvoiceSyncedCount?: number;
  customerInvoiceTotal?: number;
  customerInvoiceOutstanding?: number;
  invoicePayments?: import("@/lib/invoicePayments").InvoicePaymentRecord[];
  invoicePaymentVersion?: number;
  invoiceParentId?: string;
  sourceQuoteId?: string;
  sourceQuoteNumber?: string;
  invoiceSentAt?: string;
  invoiceIssueAttempted?: boolean;
  invoiceReceivedAt?: string;
  invoiceStatus?: string;
  invoiceOpenedAt?: string;
  qboCustomerId?: string;
  qboInvoiceId?: string;
  qboSyncedAt?: string;
  qboError?: string;
  qboErrorAt?: string;
  inspectionWorkSegments?: { date: string; time: string; scheduledMinutes: number }[];
  jobWorkSegments?: { date: string; time: string; scheduledMinutes: number }[];
  inspectionEndAt?: string;
  jobEndAt?: string;
  primaryInspectionBookingId?: string;
  primaryJobBookingId?: string;
  inspectionAt?: string;
  /** UI-only identity for a selected visit. Never persisted on the customer. */
  activeBooking?: { type: "job" | "inspection"; start: string; bookingId?: string };
  bookings?: import("@/lib/leadBookings").LeadBooking[];
  jobAt?: string;
  inspectionReminderSent?: boolean;
  inspectionRescheduled?: boolean;
  jobReminderSent?: boolean;
  inspectionReport?: import("@/lib/inspection").InspectionReportDoc;
  inspectionCompletionMethod?: import("@/lib/inspectionCompletion").InspectionCompletionMethod;
  jobTotalDays?: number;
  jobDaysDone?: number;
  paymentType?: "full" | "half" | "partial"; // full or partial payment received
  amountPaid?: number;                        // actual amount received (for partial)
  // Regrouting & resealing checklist lifecycle.
  checklist?: import("@/lib/checklist").ChecklistDoc;
  quoteChecklist?: Record<string, string | string[]>;
  jobChecklistCustomAnswers?: import("@/lib/jobChecklistSettings").JobChecklistAnswer[];
  additionalBalconies?: import("@/lib/quoteBalconies").QuoteBalcony[];
  additionalShowers?: import("@/lib/quoteJobChecklist").AdditionalShower[];
  quoteRequestMode?: "quote" | "inspection";
  requestedInspectionAt?: string;
  checklistSentAt?: string;
  checklistOpenedAt?: string;
  checklistFilledAt?: string;
  checklistSubmittedAt?: string;
}

export interface CrmTask {
  id: string;
  text: string;
  done: boolean;
}

export type StaffMember = {
  id: string;
  username: string;
  name: string;
  email?: string;
  role: string;
  active: boolean;
};
