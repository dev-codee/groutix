import { quoteNumberForJob, invoiceNumberForJob } from "./documentNumbers";
import { isLeadBrand, type LeadBrand } from "./leadBrand";
import { prepareFlexiGroutQuote } from "./flexiGrout";
import { savedWorkSegments } from "./bookingSpan";
import { isPrimaryBooking, canonicalLeadBookings } from "./leadBookings";
import { withBookingCalendarLock } from "./bookingCalendarLock";
import { acceptedQuoteFields, changesAcceptedQuote } from "./quoteIntegrity";
import { bookingReminderCandidates } from "./bookingReminders";
import { randomUUID } from "node:crypto";
import { initialChecklistRevision } from "./quoteChecklistLink";
import type { AdditionalShower, describeJobChecklist } from "./quoteJobChecklist";
import type { describeSmartQuote } from "./smartQuoteChecklist";
import type { QuoteBalcony } from "./quoteBalconies";
// Data-access layer for form submissions (quotes + support tickets).
//
// Everything the admin panel reads and everything the public forms write goes
// through here. Writes are deliberately best-effort: recordSubmission swallows
// errors and returns null so a Mongo outage can never break a lead's email
// flow. Reads are only ever called from authenticated admin routes.

import { ObjectId, type Collection, type Filter } from "mongodb";
import { getDb, getMongoClient, isMongoConfigured } from "@/lib/mongodb";
import { getActiveUsersByRole } from "@/lib/users";
import type { InspectionReportDoc } from "@/lib/inspection";
import { normalizeApptString } from "@/lib/scheduling";
import { getBookingRules } from "./bookingRulesServer";
import { savedBookingMinutes } from "./bookingDuration";
import { validBookingStatus, combinedJobStatus } from "./bookingStatus";

/**
 * Force `inspectionAt` / `jobAt` in a submission patch to the canonical naive
 * Melbourne wall-clock before it ever reaches the database. Every write to a
 * submission goes through here, so no future caller can persist a timezone-shifted
 * appointment (e.g. via `new Date(...).toISOString()`). See normalizeApptString.
 */
function normalizeApptFields<T extends { inspectionAt?: unknown; jobAt?: unknown }>(patch: T): T {
  for (const key of ["inspectionAt", "jobAt"] as const) {
    if (typeof patch[key] === "string") {
      (patch as Record<string, unknown>)[key] = normalizeApptString(patch[key] as string) ?? "";
    }
  }
  return patch;
}

export type SubmissionType = "quote" | "support_ticket" | "lead";
export type SubmissionStatus = string;

export type TranscriptMessage = { role: "user" | "assistant"; content: string };

export interface TenantDoc {
  name: string;
  phone: string;
  email?: string;
}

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
  // Files attached to the message. For outbound mail we keep metadata only
  // (the bytes are forwarded to the customer at send time). For inbound customer
  // emails we upload the file to Cloudinary and keep a link so staff can open it
  // straight from the dashboard.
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

// A single entry in a lead's audit trail. `actor` is the staff username, or
// "system" for automatic steps (assignment, follow-ups, timestamps).
export interface ActivityEntry {
  bookingId?: string;
  time: string;
  actor: string;
  action: string;
  detail?: string;
}

export interface SubmissionPhoto {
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
}

export interface SubmissionDoc {
  _id?: ObjectId;
  type: SubmissionType;
  status: SubmissionStatus;
  previousStatus?: string;
  jobNo?: string;
  createdAt: Date;
  // Contact / lead fields (subset present depends on type).
  customerType?: string;
  agency?: string;
  tenants?: TenantDoc[];
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  enquiry?: string;
  service?: string;
  damagedTiles?: string;
  leaking?: string;
  message?: string;
  quoteChecklist?: Record<string, string | string[]>;
  jobChecklistCustomAnswers?: import("./jobChecklistSettings").JobChecklistAnswer[];
  quoteChecklistRevision?: string;
  additionalBalconies?: import("@/lib/quoteBalconies").QuoteBalcony[];
  additionalShowers?: AdditionalShower[];
  quoteRequestMode?: "quote" | "inspection";
  requestedInspectionAt?: string;
  areas?: string;
  heard?: string;
  sourcePage?: string;
  source?: string;
  leadBrand?: LeadBrand;
  issue?: string;
  assigned?: string;
  // Field technician (from the technicians roster) dispatched to physically do
  // the inspection/job. Separate from `assigned`, which is the CRM staffer who
  // owns the lead. `technician` is the display name; `technicianId` links to the
  // technicians collection so we can notify them by email.
  technician?: string;
  technicianId?: string;
  technicianUsername?: string;
  priority?: string;
  received?: string;
  contacted?: string;
  follow?: string;
  notes?: string;
  technicianNotes?: string;
  inspectionNotes?: string;
  scopeNotes?: string;
  // Quote / Invoice / Workflow fields
  quoteItems?: QuoteItem[];
  quoteItemCode?: string;
  quoteScope?: string;
  quoteTaxMode?: "inclusive" | "exclusive" | "none";
  quoteTaxRate?: number;
  quoteTerms?: string;
  quoteUpdated?: string;
  quoteAmount?: number;
  // Media / Communications
  transcript?: TranscriptMessage[];
  photosCount?: number;
  photos?: SubmissionPhoto[];
  messages?: CustomerMessage[];
  gps?: GpsCheckin | null;
  /** Revokes an earlier customer tracking link when the visit leaves en route. */
  customerTrackingEndedAt?: Date;
  warranty?: WarrantyDoc;
  warrantyProvided?: boolean;
  activity?: ActivityEntry[];
  /** Compact audit evidence supplied by dashboard reads. */
  recordedWorkflowSteps?: Pick<ActivityEntry, "action" | "detail" | "bookingId">[];
  quoteNumber?: string;
  quoteReference?: string;
  hasCustomerQuotes?: boolean;
  acceptedCustomerQuoteCount?: number;
  quoteSentAt?: string;
  quoteOpenedAt?: string;
  quoteAcceptedAt?: string; // ISO time the customer accepted the quote online
  quoteDeclinedAt?: string; // ISO time the customer declined the quote online
  quoteSignature?: string; // Base64 data URL of the customer's signature
  quoteSignedName?: string; // Name entered/confirmed on signature
  quoteSignedAt?: string; // ISO time the signature was captured
  quoteSignedIp?: string; // IP address of the signer
  paymentType?: "full" | "half" | "partial";
  amountPaid?: number;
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
  invoiceSentAt?: string; // ISO time the invoice was emailed to the customer
  invoiceIssueAttempted?: boolean;
  invoiceReceivedAt?: string;
  invoiceOpenedAt?: string; // ISO time the customer first opened the invoice email
  invoiceStatus?: string; // "Paid" | "Unpaid"
  // QuickBooks Online sync outcome for the emailed invoice. Sync failures
  // are recorded separately so they do not undo a successful invoice email.
  qboCustomerId?: string;
  qboInvoiceId?: string; // QBO Invoice Id once the push succeeded
  qboSyncedAt?: string; // ISO time the invoice reached QBO
  qboError?: string; // Last push failure message ("" once a retry succeeds)
  qboErrorAt?: string; // ISO time of that failure
  followUpStage?: number; // 0 = none, 1..3 = follow-up sent, 4 = no response
  followUpNext?: string; // ISO time the next follow-up is due
  // Scheduling — the booked date/time for the free inspection and the job. Set
  // by staff today (and by the public booking flow in Phase E). Drive the 24h
  // reminder cron; the *ReminderSent flags stop duplicate reminders.
  inspectionWorkSegments?: { date: string; time: string; scheduledMinutes: number }[];
  jobWorkSegments?: { date: string; time: string; scheduledMinutes: number }[];
  inspectorId?: string;
  inspectorUsername?: string;
  inspectionEndAt?: string;
  jobEndAt?: string;
  primaryInspectionBookingId?: string;
  primaryJobBookingId?: string;
  inspectionAt?: string; // ISO datetime of the booked inspection
  bookings?: import("@/lib/leadBookings").LeadBooking[];
  jobAt?: string; // ISO datetime of the booked job
  inspectionReminderSent?: boolean; // 24h-before reminder
  jobReminderSent?: boolean; // 24h-before reminder
  inspectionReminder1hSent?: boolean; // 1h-before reminder
  jobReminder1hSent?: boolean; // 1h-before reminder
  inspectionRescheduled?: boolean; // true once the inspection has been moved from its original time
  inspectionReport?: InspectionReportDoc;
  inspectionCompletionMethod?: import("./inspectionCompletion").InspectionCompletionMethod;
  // Request metadata.
  ip?: string;
  userAgent?: string;
  emailDelivered?: boolean;
  // Regrouting & resealing checklist (included in the website confirmation email).
  checklist?: import("@/lib/checklist").ChecklistDoc;
  checklistSentAt?: string; // checklist email delivered
  checklistOpenedAt?: string; // checklist email opened (tracking pixel)
  checklistFilledAt?: string; // customer started filling the checklist
  checklistSubmittedAt?: string; // customer submitted the checklist
}

// Serialised shape sent to the browser (ObjectId -> string, Date -> ISO).
export type SubmissionJSON = Omit<SubmissionDoc, "_id" | "createdAt"> & {
  id: string;
  reminderBookingId?: string;
  createdAt: string;
};

export interface TaskDoc {
  _id?: ObjectId;
  id: string;
  text: string;
  done: boolean;
  createdAt: Date;
}

let indexesEnsured = false;

async function collection(ensureIndexes = true): Promise<Collection<SubmissionDoc>> {
  const db = await getDb();
  const col = db.collection<SubmissionDoc>("submissions");
  if (ensureIndexes && !indexesEnsured) {
    try {
      await col.createIndexes([
        { key: { createdAt: -1 } },
        { key: { type: 1, createdAt: -1 } },
        { key: { status: 1 } },
      ]);
      indexesEnsured = true;
    } catch (err) {
      console.error("ensure submission indexes failed (non-fatal):", err);
    }
  }
  return col;
}

async function taskCollection(): Promise<Collection<TaskDoc>> {
  const db = await getDb();
  return db.collection<TaskDoc>("crm_tasks");
}

// ── Recycle Bin ────────────────────────────────────────────────────────────────

export interface RecycleBinDoc extends SubmissionDoc {
  deletedAt: Date;
  deletedBy?: string;
  /** The original status the lead had before it was deleted. */
  originalStatus?: string;
}

export type RecycleBinJSON = Omit<RecycleBinDoc, "_id" | "createdAt" | "deletedAt" | "messages"> & {
  id: string;
  createdAt: string;
  deletedAt: string;
  unreadReplyIds: string[];
};

function recycleBinToJSON(doc: RecycleBinDoc): RecycleBinJSON {
  const { _id, createdAt, deletedAt, messages, ...rest } = doc;
  return {
    ...rest,
    status: rest.status?.trim().toLowerCase() === "invoice sent" ? "Payment Pending" : rest.status,
    id: _id ? _id.toString() : "",
    createdAt: (createdAt instanceof Date ? createdAt : new Date(createdAt)).toISOString(),
    deletedAt: (deletedAt instanceof Date ? deletedAt : new Date(deletedAt)).toISOString(),
    unreadReplyIds: (messages ?? []).filter(message => message.from === "customer" && message.read === false &&
      message.initial !== true && message.deletedAt === undefined &&
      (message.channel === undefined || message.channel === "email" || message.channel === "sms")).map(message => message.id),
  };
}

async function recycleBinCollection(): Promise<Collection<RecycleBinDoc>> {
  const db = await getDb();
  return db.collection<RecycleBinDoc>("recycle_bin");
}

/**
 * Atomically increment and return a named counter (e.g. "quote", "warranty").
 * Used to mint sequential, human-friendly document numbers.
 */
export async function getNextSequence(name: string): Promise<number> {
  const db = await getDb();
  const col = db.collection<{ _id: string; seq: number }>("counters");
  const res = await col.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" }
  );
  return res?.seq ?? 1;
}

/** Format a sequential number as a padded, prefixed document number. */
export function formatDocNumber(prefix: string, seq: number): string {
  const yy = new Date().getFullYear().toString().slice(-2);
  return `${prefix}-${yy}-${String(seq).padStart(4, "0")}`;
}

export const JOB_NO_START = 1201;
export const JOB_NO_PREFIX = "JOBNO-";

/**
 * Atomically increment and return the next sequential Job Number (e.g. "JOBNO-1201", "JOBNO-1202").
 * Sequence starts at 1201 and only increments for new incoming leads.
 */
export async function getNextJobNo(): Promise<string> {
  const db = await getDb();
  const col = db.collection<{ _id: string; seq: number }>("counters");
  await col.updateOne(
    { _id: "jobNo" },
    { $setOnInsert: { seq: JOB_NO_START - 1 } },
    { upsert: true }
  );
  const res = await col.findOneAndUpdate(
    { _id: "jobNo" },
    { $inc: { seq: 1 } },
    { returnDocument: "after" }
  );
  const seq = res?.seq ?? JOB_NO_START;
  return `${JOB_NO_PREFIX}${seq}`;
}

/**
 * Persist a submission. Never throws - logs and returns null on failure so the
 * caller (a public form route) can carry on delivering the email.
 */
export async function recordSubmission(
  doc: Omit<SubmissionDoc, "_id" | "createdAt" | "status"> & { status?: SubmissionStatus },
  id?: ObjectId,
): Promise<string | null> {
  if (!isMongoConfigured()) return null;
  try {
    const col = await collection();
    const isLeadOrQuote = !doc.type || doc.type === "quote" || doc.type === "lead";
    if (id && await col.findOne({ _id: id }, { projection: { _id: 1 } })) return id.toHexString();
    const jobNo = doc.jobNo || (isLeadOrQuote ? await getNextJobNo() : undefined);
    const entry = normalizeApptFields({
      ...doc,
      jobNo,
      status: doc.status ?? "New",
      createdAt: new Date(),
    });
    if (id) {
      try {
        await col.updateOne({ _id: id }, { $setOnInsert: entry }, { upsert: true });
      } catch (error) {
        if ((error as { code?: number }).code !== 11000 || !await col.findOne({ _id: id }, { projection: { _id: 1 } })) throw error;
      }
      return id.toHexString();
    }
    const res = await col.insertOne(entry);
    return res.insertedId.toString();
  } catch (err) {
    console.error("recordSubmission failed (non-fatal):", err);
    return null;
  }
}

export async function createLead(
  doc: Partial<SubmissionDoc>
): Promise<SubmissionJSON | null> {
  if (!isMongoConfigured()) return null;
  try {
    const col = await collection();
    const now = new Date();
    // New leads land Unassigned on purpose: they stay in the manager's
    // Unassigned box until someone picks them up. Only an explicit assignee
    // passed in by the caller is honoured.
    const assigned = doc.assigned || "";
    const jobNo = doc.jobNo || (await getNextJobNo());
    const fullDoc: SubmissionDoc = {
      type: (doc.type as SubmissionType) || "lead",
      status: doc.status || "New",
      ...(doc.inspectionCompletionMethod ? { inspectionCompletionMethod: doc.inspectionCompletionMethod } : {}),
      jobNo,
      createdAt: now,
      name: doc.name || "",
      phone: doc.phone || "",
      email: doc.email || "",
      service: doc.service || "",
      address: doc.address || "",
      assigned,
      priority: doc.priority || "Medium",
      received: doc.received || now.toISOString(),
      contacted: doc.contacted || "",
      follow: doc.follow || "",
      source: doc.source || "Manual Entry",
      ...(isLeadBrand(doc.leadBrand) ? { leadBrand: doc.leadBrand } : {}),
      notes: doc.notes || "",
      quoteItems: doc.quoteItems || [],
      quoteTaxMode: doc.quoteTaxMode || "exclusive",
      quoteTaxRate: doc.quoteTaxRate ?? 10,
      quoteTerms: doc.quoteTerms || "",
      photos: doc.photos || [],
      messages: doc.messages || [],
      gps: doc.gps || null,
      warranty: doc.warranty,
      activity: doc.activity || [
        { time: now.toISOString(), actor: "system", action: "Lead created", detail: doc.source || "Manual Entry" },
        ...(assigned
          ? [{ time: now.toISOString(), actor: "system", action: "Assigned", detail: assigned }]
          : []),
      ],
    };
    const res = await col.insertOne(fullDoc);
    return toJSON({ ...fullDoc, _id: res.insertedId });
  } catch (err) {
    console.error("createLead failed:", err);
    return null;
  }
}

// ── Auto-assignment (round-robin, least-loaded) ──────────────────────────────

// Stages that no longer need attention, so they don't count toward workload.
const CLOSED_STATUSES = ["Lost", "Payment Received", "Warranty Sent", "Completed"];

/**
 * Pick the active intake staffer with the fewest open leads. Falls back to
 * "Unassigned" when no intake accounts exist yet.
 */
export async function pickAssignee(): Promise<string> {
  return pickAssigneeForRole("intake");
}

/**
 * Pick the active staffer of a given role with the fewest open leads. Used for
 * auto-handoff (e.g. reassign to Finance when a job is marked done). Falls back
 * to "Unassigned" when no accounts of that role exist yet.
 */
export async function pickAssigneeForRole(
  role: import("@/lib/roles").Role
): Promise<string> {
  try {
    const staff = await getActiveUsersByRole(role);
    if (staff.length === 0) return "Unassigned";
    const names = staff.map((u) => u.name);
    const col = await collection();
    const rows = await col
      .aggregate<{ _id: string; count: number }>([
        { $match: { assigned: { $in: names }, status: { $nin: CLOSED_STATUSES } } },
        { $group: { _id: "$assigned", count: { $sum: 1 } } },
      ])
      .toArray();
    const load = new Map(rows.map((r) => [r._id, r.count]));
    let best = names[0];
    let bestLoad = Infinity;
    for (const name of names) {
      const c = load.get(name) ?? 0;
      if (c < bestLoad) {
        bestLoad = c;
        best = name;
      }
    }
    return best;
  } catch (err) {
    console.error("pickAssignee failed:", err);
    return "Unassigned";
  }
}

/**
 * Hand a customer-booked inspection to Johny, the dedicated inspector.
 *
 * Without this the lead keeps whatever assignee it had — usually none, since new
 * leads are created with `assigned: ""` — and the inspection dashboard only shows
 * leads assigned to the signed-in inspector. A customer self-booking would create
 * an appointment its own inspector could never see.
 *
 * Booking an inspection moves the lead into a stage the inspection role owns (see
 * lib/pipeline.ts), so this is a stage handoff, the same shape as reassigning to
 * Finance when a job is marked done. It therefore takes over an assignee from
 * another team — but never from someone already on the inspection team, because
 * that was a deliberate choice about WHICH inspector goes.
 *
 * Returns the name assigned, or null when nothing changed. Best-effort: a booking
 * must never fail because assignment did.
 */
export async function assignInspectorOnBooking(
  id: string,
  currentAssigned?: string | null
): Promise<string | null> {
  try {
    const inspectors = await getActiveUsersByRole("inspection");
    const johny = inspectors.find(u => u.name.trim().toLowerCase() === "johny" || u.username.trim().toLowerCase() === "johny");
    if (!johny) return null;

    // Already with an inspector? Leave their choice alone.
    const held = (currentAssigned || "").trim().toLowerCase();
    if (held && held !== "unassigned") {
      const alreadyInspection = inspectors.some(
        (u) => u.name.trim().toLowerCase() === held || u.username.trim().toLowerCase() === held
      );
      if (alreadyInspection) return null;
    }

    const name = johny.name;
    if (name.trim().toLowerCase() === held) return null;

    const lead = await getSubmission(id);
    await updateSubmission(id, { assigned: name, inspectorId: johny.id, inspectorUsername: johny.username });
    if (lead?.inspectionAt) {
      const db = await getDb();
      await db.collection("bookings").updateOne(
        { leadId: id, type: "inspection", date: lead.inspectionAt.slice(0, 10), time: lead.inspectionAt.slice(11, 16), status: { $ne: "Cancelled" } },
        { $set: { assigned: name, inspectorId: johny.id, inspectorUsername: johny.username } }
      );
    }
    await appendActivity(id, {
      time: new Date().toISOString(),
      actor: "system",
      action: "Inspection assigned",
      detail: `Auto-assigned to ${name} when the inspection was booked.`,
    });
    return name;
  } catch (err) {
    console.error("assignInspectorOnBooking failed (non-fatal):", err);
    return null;
  }
}

/** Append one entry to a lead's audit trail. Best-effort; never throws. */
export async function appendActivity(id: string, entry: ActivityEntry): Promise<void> {
  if (!ObjectId.isValid(id)) return;
  try {
    const col = await collection();
    await col.updateOne({ _id: new ObjectId(id) }, { $push: { activity: entry } });
  } catch (err) {
    console.error("appendActivity failed (non-fatal):", err);
  }
}

export function toJSON(doc: SubmissionDoc): SubmissionJSON {
  const { _id, createdAt, ...rest } = doc;
  return {
    ...rest,
    ...(rest.quoteNumber ? { quoteNumber: quoteNumberForJob({ ...rest, id: _id?.toString() || "" }) } : {}),
    ...(rest.invoiceNumber ? { invoiceNumber: invoiceNumberForJob({ ...rest, id: _id?.toString() || "" }) } : {}),
    status: rest.status?.trim().toLowerCase() === "invoice sent" ? "Payment Pending" : rest.status,
    id: _id ? _id.toString() : "",
    createdAt: (createdAt instanceof Date ? createdAt : new Date(createdAt)).toISOString(),
  };
}

export interface ListParams {
  dashboard?: boolean;
  inbox?: boolean;
  onTiming?: (stage: string, durationMs: number) => void;
  type?: SubmissionType;
  status?: SubmissionStatus;
  priority?: string;
  from?: Date;
  to?: Date;
  search?: string;
  page?: number;
  pageSize?: number;
}

/** Parse admin list/export filters from a URL query string. */
export function parseListParams(sp: URLSearchParams): ListParams {
  const type = sp.get("type");
  const status = sp.get("status");
  const priority = sp.get("priority");
  const from = sp.get("from");
  const to = sp.get("to");
  const params: ListParams = {};
  if (type === "quote" || type === "support_ticket" || type === "lead") params.type = type;
  if (status) params.status = status;
  if (priority) params.priority = priority;
  if (from) {
    const d = new Date(from);
    if (!Number.isNaN(d.getTime())) params.from = d;
  }
  if (to) {
    const d = new Date(to);
    if (!Number.isNaN(d.getTime())) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) d.setUTCHours(23, 59, 59, 999);
      params.to = d;
    }
  }
  const search = sp.get("search");
  if (search) params.search = search.trim();
  return params;
}

function buildFilter(params: ListParams): Filter<SubmissionDoc> {
  const filter: Filter<SubmissionDoc> = {};
  if (params.type) filter.type = params.type;
  if (params.status) filter.status = ["Payment Pending", "Invoice Sent"].includes(params.status) ? { $in: ["Payment Pending", "Invoice Sent"] } : params.status;
  if (params.priority) filter.priority = params.priority;
  if (params.from || params.to) {
    filter.createdAt = {};
    if (params.from) (filter.createdAt as Record<string, Date>).$gte = params.from;
    if (params.to) (filter.createdAt as Record<string, Date>).$lte = params.to;
  }
  if (params.search) {
    const rx = { $regex: escapeRegex(params.search), $options: "i" };
    // Also build a space/separator-stripped variant for the phone field so that
    // "0412 345 678", "0412-345-678", or "+61 412 345 678" all match the
    // compactly-stored number (e.g. "0412345678") in the database.
    const phoneQuery = params.search.replace(/[\s\-().]/g, "");
    const phoneRx = phoneQuery
      ? { $regex: escapeRegex(phoneQuery), $options: "i" }
      : rx;
    filter.$or = [
      { jobNo: rx },
      { name: rx },
      { customerType: rx },
      { agency: rx },
      { email: rx },
      { phone: phoneRx },
      { message: rx },
      { issue: rx },
      { city: rx },
      { address: rx },
      { service: rx },
      { notes: rx },
      { source: rx },
    ];
  }
  return filter;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const bookingProjection = {
  _id: 1, bookingId: 1, leadId: 1, type: 1, date: 1, time: 1, endAt: 1, workSegments: 1, status: 1,
  jobTotalDays: 1, jobDaysDone: 1, scheduledMinutes: 1, technicianId: 1, technician: 1,
  technicianUsername: 1, inspectorId: 1, assigned: 1, inspectorUsername: 1, inspectionCompletionMethod: 1,
};
type DashboardBatch = {
  items: SubmissionDoc[];
  bookings: import("./bookings").BookingDoc[];
  acceptedQuotes: { leadId: string }[];
  invoiceSyncs?: { _id: string; count: number; synced: number }[];
};

async function withBookings(items: SubmissionJSON[], prefetched?: Pick<DashboardBatch, "bookings" | "acceptedQuotes">): Promise<SubmissionJSON[]> {
  if (!items.length) return items;
  const leadIds = items.map(item => item.id);
  const [bookings, acceptedQuotes] = prefetched ? [prefetched.bookings, prefetched.acceptedQuotes] : await (async () => {
    const db = await getDb();
    return Promise.all([
      db.collection<import("./bookings").BookingDoc>("bookings")
        .find({ leadId: { $in: leadIds } }, { projection: bookingProjection }).toArray(),
      db.collection<import("./customerQuotes").CustomerQuote>("customer_quotes")
        .find({ leadId: { $in: leadIds }, state: "accepted" }, { projection: { leadId: 1, _id: 0 } }).toArray(),
    ]);
  })();
  const acceptedCounts = new Map<string, number>();
  for (const quote of acceptedQuotes) acceptedCounts.set(quote.leadId, (acceptedCounts.get(quote.leadId) || 0) + 1);
  const needsRepair = (segments?: { time: string; scheduledMinutes: number }[]) => !!segments && segments.length > 1 && segments.some(s => s.time === "00:00" || Number(s.time.slice(0, 2)) * 60 + Number(s.time.slice(3, 5)) + s.scheduledMinutes >= 1440);
  const rules = items.some(item => needsRepair(item.jobWorkSegments)) || bookings.some(b => needsRepair(b.workSegments)) ? await getBookingRules() : undefined;
  return items.map(item => {
    const visits = bookings.filter(b => b.leadId === item.id);
    const repairedLead = rules && item.jobAt && needsRepair(item.jobWorkSegments) ? { ...item, jobWorkSegments: savedWorkSegments("job", item.jobAt, item.jobEndAt, item.jobWorkSegments, rules) } : item;
    return canonicalLeadBookings({ ...repairedLead, acceptedCustomerQuoteCount: acceptedCounts.get(item.id) || 0, bookings: visits.map(b => ({
    bookingId: b.bookingId || b._id?.toString(), type: b.type, date: b.date, time: b.time, endAt: b.endAt, workSegments: rules && needsRepair(b.workSegments) ? savedWorkSegments(b.type, `${b.date}T${b.time}`, b.endAt, b.workSegments, rules) : b.workSegments, status: b.status,
    jobTotalDays: b.jobTotalDays, jobDaysDone: b.jobDaysDone, inspectionCompletionMethod: b.inspectionCompletionMethod,
    scheduledMinutes: b.scheduledMinutes, technicianId: b.technicianId, technician: b.technician,
    technicianUsername: b.technicianUsername, inspectorId: b.inspectorId, assigned: b.assigned,
    inspectorUsername: b.inspectorUsername,
  })) });
  });
}

// Explicit read model: new stored documents/history must not silently enlarge
// every dashboard refresh. Editors always load the complete lead separately.
const dashboardFields = [
  "leadBrand",
  "dashboardSummary", "recordedWorkflowSteps", "hasQuoteSignature", "hasCustomerUnread", "hasCustomerReplied", "type", "status",
  "previousStatus", "createdAt", "jobNo", "name", "phone", "email",
  "service", "enquiry", "message", "address", "city", "state",
  "assigned", "inspectorId", "inspectorUsername", "technician", "technicianId", "technicianUsername",
  "priority", "received", "contacted", "follow", "source", "notes",
  "technicianNotes", "inspectionNotes", "scopeNotes", "customerType", "agency", "tenants",
  "areas", "leaking", "damagedTiles", "quoteChecklist", "additionalBalconies", "quoteRequestMode", "requestedInspectionAt",
  "quoteItemCode", "quoteTaxMode", "quoteTaxRate",
  "quoteUpdated", "quoteAmount", "photosCount", "gps", "warranty", "warrantyProvided",
  "quoteReference", "quoteNumber", "hasCustomerQuotes", "acceptedCustomerQuoteCount", "quoteSentAt", "quoteOpenedAt",
  "quoteAcceptedAt", "quoteDeclinedAt", "quoteSignedName", "quoteSignedAt", "followUpStage", "followUpNext",
  "paymentReceipt", "receiptSentAt", "invoiceDraft", "invoiceAmount", "invoiceNumber", "customerInvoiceCount", "customerInvoiceSyncedCount",
  "customerInvoiceTotal", "customerInvoiceOutstanding", "invoicePayments", "invoicePaymentVersion", "invoiceParentId", "sourceQuoteId",
  "sourceQuoteNumber", "invoiceSentAt", "invoiceStatus", "invoiceOpenedAt", "qboCustomerId", "qboInvoiceId",
  "qboSyncedAt", "qboError", "qboErrorAt", "inspectionWorkSegments", "jobWorkSegments", "inspectionEndAt",
  "jobEndAt", "primaryInspectionBookingId", "primaryJobBookingId", "inspectionAt", "jobAt", "inspectionReminderSent",
  "inspectionRescheduled", "jobReminderSent", "inspectionReport", "inspectionCompletionMethod", "jobTotalDays", "jobDaysDone", "paymentType",
  "amountPaid", "checklistSentAt", "checklistOpenedAt", "checklistFilledAt", "checklistSubmittedAt",
] as const;
const dashboardProjection = {
  _id: 1,
  ...Object.fromEntries(dashboardFields.map(field => [field, 1])),
  quoteItems: { $map: { input: { $ifNull: ["$quoteItems", []] }, as: "item", in: { price: "$$item.price", qty: "$$item.qty" } } },
};

export async function listSubmissions(
  params: ListParams
): Promise<{ items: SubmissionJSON[]; total: number }> {
  const started = Date.now();
  // Index creation belongs to writes/maintenance, never the dashboard read path.
  const col = await collection(false);
  const connected = Date.now();
  params.onTiming?.("db_connect", connected - started);
  const filter = buildFilter(params);
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(500, Math.max(1, params.pageSize ?? 25));

  const [docsOrBatch, total] = await Promise.all([
    (params.dashboard || params.inbox) ? col.aggregate<SubmissionDoc | DashboardBatch>([
      { $match: filter },
      { $sort: { createdAt: -1, _id: -1 } },
      { $skip: (page - 1) * pageSize },
      { $limit: pageSize },
      { $set: {
        dashboardSummary: true,
        recordedWorkflowSteps: { $map: {
          input: { $filter: { input: { $ifNull: ["$activity", []] }, as: "entry", cond: {
            $in: ["$$entry.action", ["Status changed", "Booking status changed"]],
          } } }, as: "entry", in: { action: "$$entry.action", detail: "$$entry.detail", bookingId: "$$entry.bookingId" },
        } },
        hasQuoteSignature: { $ne: [{ $ifNull: ["$quoteSignature", ""] }, ""] },
        hasCustomerQuotes: { $ifNull: ["$hasCustomerQuotes", { $or: [
          { $gt: [{ $size: { $ifNull: ["$quoteItems", []] } }, 0] },
          { $eq: ["$status", "Quote Sent"] },
          { $ne: [{ $ifNull: ["$quoteTerms", ""] }, ""] },
        ] }] },
        quoteSentAt: { $cond: [
          { $ne: [{ $ifNull: ["$quoteSentAt", ""] }, ""] }, "$quoteSentAt",
          { $let: { vars: { sends: { $filter: { input: { $ifNull: ["$activity", []] }, as: "entry", cond: { $eq: ["$$entry.action", "Quote emailed"] } } } }, in: { $arrayElemAt: ["$$sends.time", -1] } } },
        ] },
        photosCount: { $size: { $ifNull: ["$photos", []] } },
        hasCustomerUnread: { $anyElementTrue: [{ $map: { input: { $ifNull: ["$messages", []] }, as: "message", in: {
          $and: [{ $eq: ["$$message.from", "customer"] }, { $eq: ["$$message.read", false] }],
        } } }] },
        hasCustomerReplied: { $in: ["customer", { $ifNull: ["$messages.from", []] }] },
        // The inbox keeps full bodies and legacy dispatch messages on demand.
        activity: { $filter: { input: { $ifNull: ["$activity", []] }, as: "entry", cond: {
          $in: ["$$entry.action", ["On The Way notification sent", "Arrived notification sent"]],
        } } },
      } },
      ...(params.inbox ? [{ $project: { _id: 1, createdAt: 1, dashboardSummary: 1, name: 1, email: 1, phone: 1, jobNo: 1, messages: 1, activity: 1 } }]
        : [
          { $project: dashboardProjection },
          // Omitted optional empty values have the same UI defaults. Keep false
          // and zero: payment, warranty and read flags depend on those values.
          { $replaceWith: { $arrayToObject: { $filter: {
            input: { $objectToArray: "$$ROOT" }, as: "field",
            cond: { $not: [{ $in: ["$$field.v", ["", null, []]] }] },
          } } } },
        ]),
      ...(params.dashboard ? [
        // One database result carries the selected compact leads and their
        // related records, avoiding cursor and follow-up network round trips.
        { $group: { _id: null, items: { $push: "$$ROOT" }, leadIds: { $push: { $toString: "$_id" } } } },
        { $lookup: { from: "bookings", localField: "leadIds", foreignField: "leadId", pipeline: [{ $project: bookingProjection }], as: "bookings" } },
        { $lookup: { from: "customer_quotes", localField: "leadIds", foreignField: "leadId", pipeline: [{ $match: { state: "accepted" } }, { $project: { leadId: 1, _id: 0 } }], as: "acceptedQuotes" } },
        { $lookup: { from: "customer_invoices", localField: "leadIds", foreignField: "leadId", pipeline: [
          { $match: { deletedAt: { $exists: false } } },
          { $group: { _id: "$leadId", count: { $sum: 1 }, synced: { $sum: { $cond: [{ $ne: [{ $ifNull: ["$values.qboInvoiceId", ""] }, ""] }, 1, 0] } } } },
        ], as: "invoiceSyncs" } },
        { $project: { _id: 0, items: 1, bookings: 1, acceptedQuotes: 1, invoiceSyncs: 1 } },
      ] : []),
    ], { maxTimeMS: 10_000 }).toArray() : col
      .find(filter, { projection: { "photos.dataUrl": 0 } })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray(),
    col.countDocuments(filter, { maxTimeMS: 10_000 }),
  ]);

  const queried = Date.now();
  params.onTiming?.("lead_query", queried - connected);
  const batch = params.dashboard ? (docsOrBatch as DashboardBatch[])[0] : undefined;
  const docs = params.dashboard ? batch?.items || [] : docsOrBatch as SubmissionDoc[];
  const summaries = docs.map(toJSON);
  if (batch?.invoiceSyncs) {
    const byId = new Map(batch.invoiceSyncs.map(item => [item._id, item]));
    for (const item of summaries) {
      const child = byId.get(item.id);
      item.customerInvoiceSyncedCount = (child?.synced || 0) + Number(Boolean(item.invoiceNumber && item.qboInvoiceId));
      if (child) item.customerInvoiceCount = child.count + Number(Boolean(item.invoiceNumber));
    }
  }
  const items = params.inbox ? summaries : await withBookings(summaries, batch);
  params.onTiming?.("booking_join", Date.now() - queried);
  return { items, total };
}

/** Stream-friendly export: every matching doc, newest first, no pagination. */
export async function exportSubmissions(params: ListParams): Promise<SubmissionJSON[]> {
  const col = await collection();
  const docs = await col.find(buildFilter(params)).sort({ createdAt: -1, _id: -1 }).toArray();
  return docs.map(toJSON);
}

/**
 * Leads sitting in "Quote Sent" that still owe a follow-up (fewer than 3 sent).
 * The cron endpoint decides which are actually due based on followUpNext.
 */
export async function listFollowUpCandidates(): Promise<SubmissionJSON[]> {
  const col = await collection();
  // Include stage 3 (all nudges sent) so the sweep can auto-close it to Lost
  // once the grace period lapses; stage 4 = already closed, so excluded.
  const docs = await col
    .find({
      status: "Quote Sent",
      $or: [{ followUpStage: { $exists: false } }, { followUpStage: { $lt: 4 } }],
    })
    .toArray();
  return docs.map(toJSON);
}

/**
 * Leads with a booked inspection or job that hasn't had its 24h reminder sent
 * yet. The cron decides which are actually within the reminder window.
 */
export async function listReminderCandidates(): Promise<SubmissionJSON[]> {
  const col = await collection();
  const db = await getDb();
  const bookings = await db.collection<import("./bookings").BookingDoc>("bookings").find({}).toArray();
  const ids = [...new Set(bookings.map(b => b.leadId))].filter(id => ObjectId.isValid(id));
  const docs = await col.find({
    status: { $nin: ["Lost", "Cancelled", "Closed", "No Response"] },
    $or: [{ inspectionAt: { $gt: "" } }, { jobAt: { $gt: "" } }, { _id: { $in: ids.map(id => new ObjectId(id)) } }],
  }).toArray();
  return bookingReminderCandidates(docs.map(toJSON), bookings);
}

/** Mark only the visit that received a reminder; never suppress a sibling visit. */
export async function markBookingReminderSent(id: string, type: "inspection" | "job", at: string, tier: "1h" | "24h", bookingId?: string): Promise<void> {
  const db = await getDb();
  await db.collection("bookings").updateOne({ leadId: id, type, date: at.slice(0, 10), time: at.slice(11, 16), ...(bookingId ? { $or: [{ bookingId }, ...(ObjectId.isValid(bookingId) ? [{ _id: new ObjectId(bookingId) }] : [])] } : {}) },
    { $set: { [tier === "1h" ? "reminder1hSent" : "reminderSent"]: true } });
  const col = await collection(false);
  const field = type === "job" ? "jobAt" : "inspectionAt";
  if (bookingId) {
    const lead = await getSubmission(id);
    const primary = lead?.bookings?.find(b => b.type === type && isPrimaryBooking(lead, b));
    if (primary?.bookingId !== bookingId) return;
  }
  await col.updateOne({ _id: new ObjectId(id), [field]: { $in: [at, `${at.slice(0, 16)}:00`] } },
    { $set: { [`${type}Reminder${tier === "1h" ? "1h" : ""}Sent`]: true } });
}

export async function getSubmission(id: string): Promise<SubmissionJSON | null> {
  if (!ObjectId.isValid(id)) return null;
  const col = await collection(false);
  const doc = await col.findOne({ _id: new ObjectId(id) });
  return doc ? (await withBookings([toJSON(doc)]))[0] : null;
}

export async function updateStatus(
  id: string,
  status: SubmissionStatus
): Promise<boolean> {
  if (typeof status !== "string" || !status.trim()) return false;
  return updateSubmission(id, { status });
}

/** Existing lead workflow buttons address the primary visit, never siblings. */
async function syncPrimaryBookingStatus(id: string, status?: string, method?: SubmissionDoc["inspectionCompletionMethod"]): Promise<void> {
  if (!status || status === "Cancelled") return;
  if (status === "Completed") {
    const db = await getDb();
    await db.collection("bookings").updateMany(
      { leadId: id, type: "job", status: { $ne: "Cancelled" } },
      { $set: { status: "Job Done" } },
    );
    return;
  }
  const type = validBookingStatus("job", status) ? "job" : validBookingStatus("inspection", status) ? "inspection" : undefined;
  if (!type) return;
  const col = await collection(false);
  const lead = await col.findOne({ _id: new ObjectId(id) });
  const start = lead?.[type === "job" ? "jobAt" : "inspectionAt"];
  if (!start) return;
  const db = await getDb();
  await db.collection("bookings").updateOne({ leadId: id, type, date: start.slice(0, 10), time: start.slice(11, 16), ...(type === "job" ? lead.technicianId ? { technicianId: lead.technicianId } : lead.technician ? { technician: lead.technician } : {} : lead.inspectorId ? { inspectorId: lead.inspectorId } : lead.assigned ? { assigned: lead.assigned } : {}), status: { $ne: "Cancelled" } },
    { $set: { status, ...(status === "Inspection Completed" && method ? { inspectionCompletionMethod: method } : {}) } });
}

/** Append in one database operation so simultaneous staff uploads cannot overwrite each other. */
export async function appendSubmissionPhotos(id: string, photos: SubmissionPhoto[]): Promise<SubmissionPhoto[] | null> {
  if (!ObjectId.isValid(id)) return null;
  const col = await collection(false);
  const updated = await col.findOneAndUpdate({ _id: new ObjectId(id) }, [
    { $set: { photos: { $concatArrays: [{ $ifNull: ["$photos", []] }, { $literal: photos }] } } },
    { $set: { photosCount: { $size: "$photos" } } },
  ], { returnDocument: "after", projection: { photos: 1 } });
  return updated?.photos || null;
}

/** A revision can submit once. Save the answers, photos and receipt together. */
export async function saveResentJobChecklist(
  id: string,
  revision: string,
  job: ReturnType<typeof describeJobChecklist> | ReturnType<typeof describeSmartQuote>,
  additionalBalconies: QuoteBalcony[],
  photos: SubmissionPhoto[],
  additionalShowers: AdditionalShower[] = [],
): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const col = await collection(false);
  const time = new Date().toISOString();
  const activity = { time, actor: "customer", action: "Checklist submitted", detail: "Job checklist received" };
  const saved = await col.updateOne({
    _id: new ObjectId(id),
    quoteChecklistRevision: revision === initialChecklistRevision ? { $exists: false } : revision,
  }, [
    { $set: {
      photos: { $concatArrays: [{ $ifNull: ["$photos", []] }, { $literal: photos }] },
      activity: { $concatArrays: [{ $ifNull: ["$activity", []] }, { $literal: [activity] }] },
      additionalBalconies: { $literal: additionalBalconies },
      additionalShowers: { $literal: additionalShowers },
      jobChecklistCustomAnswers: { $literal: job.customAnswers },
      areas: { $literal: job.areas },
      service: { $literal: job.service },
      leaking: { $literal: job.leaking },
      damagedTiles: { $literal: job.damagedTiles },
      ...(job.message ? { message: { $literal: job.message } } : {}),
      checklistFilledAt: { $ifNull: ["$checklistFilledAt", time] },
      checklistSubmittedAt: time,
      quoteChecklistRevision: randomUUID(),
    } },
    { $set: {
      photosCount: { $size: "$photos" },
      quoteChecklist: { $mergeObjects: [
        { $literal: job.quoteChecklist },
        { photoLabels: { $map: {
          input: "$photos", as: "photo",
          in: { $cond: ["$$photo.category", { $concat: ["$$photo.category", " — ", "$$photo.name"] }, "$$photo.name"] },
        } } },
      ] },
    } },
  ]);
  return saved.matchedCount === 1;
}

export async function updateSubmission(
  id: string,
  updates: Partial<SubmissionDoc>,
  options?: { expectedStatus?: string; expectedInvoice?: Partial<SubmissionDoc> | SubmissionJSON; clearInvoicePayment?: boolean }
): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const col = await collection(false);
  const { _id, leadBrand, ...safeUpdates } = updates;
  if ("quoteItems" in safeUpdates || "quoteScope" in safeUpdates) {
    const current = await col.findOne({ _id: new ObjectId(id), leadBrand: "groutncaulk" }, { projection: { _id: 1 } });
    if (current) Object.assign(safeUpdates, prepareFlexiGroutQuote(safeUpdates));
  }
  // Optional fields with undefined values mean "leave unchanged", not null.
  for (const key of Object.keys(safeUpdates) as (keyof typeof safeUpdates)[]) {
    if (safeUpdates[key] === undefined) delete safeUpdates[key];
  }
  // Status cannot be cleared by a partial edit (including older clients).
  if ("status" in safeUpdates && (typeof safeUpdates.status !== "string" || !safeUpdates.status.trim())) delete safeUpdates.status;
  const writeFilter: Filter<SubmissionDoc> = { _id: new ObjectId(id) };
  if (options?.expectedInvoice) {
    for (const field of ["invoicePaymentVersion", "invoiceAmount", "amountPaid", "invoiceStatus", "qboInvoiceId", "invoiceSentAt", "paymentType", "receiptSentAt", "invoiceReceivedAt"] as const) {
      const value = options.expectedInvoice[field];
      Object.assign(writeFilter, { [field]: value === undefined ? { $exists: false } : value });
    }
  }
  // A stale full-form save must not reset an established lead to New through
  // another API/automation. New belongs to intake, rather than rescheduling.
  if (options?.expectedStatus === undefined && typeof safeUpdates.status === "string" && /^(new|new lead)$/i.test(safeUpdates.status.trim())) {
    const current = await col.findOne({ _id: new ObjectId(id) }, { projection: { status: 1 } });
    if (!current) return false;
    if (typeof current.status === "string" && current.status.trim() && !/^(new|new lead)$/i.test(current.status.trim())) {
      delete safeUpdates.status;
    } else {
      // Do not overwrite a workflow transition that races this stale save.
      writeFilter.status = current.status === undefined ? { $exists: false } : current.status;
      safeUpdates.status = "New";
    }
  }
  if (acceptedQuoteFields.some(field => field in safeUpdates)) {
    const current = await col.findOne({ _id: new ObjectId(id) });
    if (!current || changesAcceptedQuote(current as unknown as Record<string, unknown>, safeUpdates as Record<string, unknown>)) return false;
    // An acceptance racing a draft save must not have its terms overwritten.
    for (const field of ["quoteAcceptedAt", "quoteSignedAt"] as const) {
      writeFilter[field] = current[field] === undefined ? { $exists: false } : current[field];
    }
  }
  if (safeUpdates.status?.trim().toLowerCase() === "invoice sent") safeUpdates.status = "Payment Pending";
  normalizeApptFields(safeUpdates);
  // Every booking path resets reminders for a changed appointment, including Dispatch.
  if ("inspectionAt" in safeUpdates || "jobAt" in safeUpdates) {
    const before = await col.findOne({ _id: new ObjectId(id) }, { projection: { inspectionAt: 1, jobAt: 1, inspectionWorkSegments: 1, jobWorkSegments: 1 } });
    for (const type of ["inspection", "job"] as const) {
      const field = type === "inspection" ? "inspectionAt" : "jobAt";
      const segmentsField = type === "inspection" ? "inspectionWorkSegments" : "jobWorkSegments";
      if (!(field in safeUpdates) || safeUpdates[segmentsField]?.length) continue;
      const start = safeUpdates[field];
      if (!start) { safeUpdates[segmentsField] = []; continue; }
      const previous = before?.[segmentsField];
      const minutes = before?.[field]
        ? previous?.reduce((sum, segment) => sum + segment.scheduledMinutes, 0) || 60
        : (await getBookingRules())[type].slotMinutes;
      // Explicit end times have their own segments supplied by the booking routes.
      safeUpdates[segmentsField] = [{ date: start.slice(0, 10), time: start.slice(11, 16), scheduledMinutes: savedBookingMinutes({ scheduledMinutes: minutes }) }];
    }
    if ("inspectionAt" in safeUpdates && normalizeApptString(safeUpdates.inspectionAt) !== normalizeApptString(before?.inspectionAt)) {
      safeUpdates.inspectionReminderSent = false;
      safeUpdates.inspectionReminder1hSent = false;
    }
    if ("jobAt" in safeUpdates && normalizeApptString(safeUpdates.jobAt) !== normalizeApptString(before?.jobAt)) {
      safeUpdates.jobReminderSent = false;
      safeUpdates.jobReminder1hSent = false;
    }
  }
  if (safeUpdates.status && !["Inspection En Route", "Job En Route"].includes(safeUpdates.status)) {
    safeUpdates.customerTrackingEndedAt = new Date();
  }
  if (options?.expectedStatus !== undefined) writeFilter.status = options.expectedStatus === "Payment Pending" ? { $in: ["Payment Pending", "Invoice Sent"] } : options.expectedStatus;
  const res = await col.updateOne(writeFilter, { $set: safeUpdates,
    ...(options?.clearInvoicePayment ? { $unset: { paymentReceipt: "", amountPaid: "", paymentType: "" } } : {}),
  });
  if (res.matchedCount) await syncPrimaryBookingStatus(id, safeUpdates.status, safeUpdates.inspectionCompletionMethod);
  return res.matchedCount > 0;
}

export async function deleteSubmission(id: string, deletedBy?: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const col = await collection(false);
  const bin = await recycleBinCollection();
  const session = (await getMongoClient()).startSession();
  // Move the latest document atomically so email sync cannot write to a stale copy.
  try {
    return await session.withTransaction(async () => {
      const doc = await col.findOneAndDelete({ _id: new ObjectId(id) }, { session });
      if (!doc) return false;
      await bin.insertOne({
        ...doc, deletedAt: new Date(), deletedBy: deletedBy || "system", originalStatus: doc.status,
      }, { session });
      return true;
    });
  } finally {
    await session.endSession();
  }
}

export async function updateEmailDelivered(
  id: string,
  emailDelivered: boolean
): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const col = await collection();
  const res = await col.updateOne({ _id: new ObjectId(id) }, { $set: { emailDelivered } });
  return res.matchedCount > 0;
}

// ── CRM Tasks ──────────────────────────────────────────────────────────────

export async function listTasks(): Promise<Array<{ id: string; text: string; done: boolean }>> {
  if (!isMongoConfigured()) return [];
  try {
    const col = await taskCollection();
    const docs = await col.find({}).sort({ createdAt: -1 }).toArray();
    return docs.map((d) => ({
      id: d._id ? d._id.toString() : d.id,
      text: d.text,
      done: Boolean(d.done),
    }));
  } catch (err) {
    console.error("listTasks failed:", err);
    return [];
  }
}

export async function createTask(text: string): Promise<{ id: string; text: string; done: boolean } | null> {
  if (!isMongoConfigured()) return null;
  try {
    const col = await taskCollection();
    const doc: TaskDoc = {
      id: "task_" + Date.now(),
      text,
      done: false,
      createdAt: new Date(),
    };
    const res = await col.insertOne(doc);
    return {
      id: res.insertedId.toString(),
      text: doc.text,
      done: false,
    };
  } catch (err) {
    console.error("createTask failed:", err);
    return null;
  }
}

export async function updateTask(id: string, done: boolean): Promise<boolean> {
  if (!isMongoConfigured()) return false;
  try {
    const col = await taskCollection();
    if (ObjectId.isValid(id)) {
      const res = await col.updateOne({ _id: new ObjectId(id) }, { $set: { done } });
      return res.matchedCount > 0;
    } else {
      const res = await col.updateOne({ id }, { $set: { done } });
      return res.matchedCount > 0;
    }
  } catch (err) {
    console.error("updateTask failed:", err);
    return false;
  }
}

export async function deleteTask(id: string): Promise<boolean> {
  if (!isMongoConfigured()) return false;
  try {
    const col = await taskCollection();
    if (ObjectId.isValid(id)) {
      const res = await col.deleteOne({ _id: new ObjectId(id) });
      return res.deletedCount > 0;
    } else {
      const res = await col.deleteOne({ id });
      return res.deletedCount > 0;
    }
  } catch (err) {
    console.error("deleteTask failed:", err);
    return false;
  }
}

// ── Analytics ──────────────────────────────────────────────────────────────

export interface DashboardStats {
  total: number;
  today: number;
  last7Days: number;
  last30Days: number;
  newCount: number;
  byType: { type: SubmissionType; count: number }[];
  byStatus: { status: SubmissionStatus; count: number }[];
  timeline: { date: string; quote: number; support_ticket: number }[];
  topEnquiries: { label: string; count: number }[];
  topCities: { label: string; count: number }[];
  topSources: { label: string; count: number }[];
}

function startOfUTCDay(offsetDays = 0): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - offsetDays);
  return d;
}

export async function getDashboardStats(days = 30): Promise<DashboardStats> {
  const col = await collection();
  const since = startOfUTCDay(days - 1);
  const startToday = startOfUTCDay(0);
  const start7 = startOfUTCDay(6);
  const start30 = startOfUTCDay(29);

  const [
    total,
    today,
    last7Days,
    last30Days,
    newCount,
    byTypeRaw,
    byStatusRaw,
    timelineRaw,
    topEnquiriesRaw,
    topCitiesRaw,
    topSourcesRaw,
  ] = await Promise.all([
    col.countDocuments({}),
    col.countDocuments({ createdAt: { $gte: startToday } }),
    col.countDocuments({ createdAt: { $gte: start7 } }),
    col.countDocuments({ createdAt: { $gte: start30 } }),
    col.countDocuments({ status: "new" }),
    col
      .aggregate<{ _id: SubmissionType; count: number }>([
        { $group: { _id: "$type", count: { $sum: 1 } } },
      ])
      .toArray(),
    col
      .aggregate<{ _id: SubmissionStatus; count: number }>([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ])
      .toArray(),
    col
      .aggregate<{ _id: { date: string; type: SubmissionType }; count: number }>([
        { $match: { createdAt: { $gte: since } } },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
              type: "$type",
            },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    topGroup(col, "enquiry"),
    topGroup(col, "city"),
    topGroup(col, "sourcePage"),
  ]);

  return {
    total,
    today,
    last7Days,
    last30Days,
    newCount,
    byType: byTypeRaw.map((r) => ({ type: r._id, count: r.count })),
    byStatus: byStatusRaw.map((r) => ({ status: r._id, count: r.count })),
    timeline: buildTimeline(days, timelineRaw),
    topEnquiries: topEnquiriesRaw,
    topCities: topCitiesRaw,
    topSources: topSourcesRaw,
  };
}

async function topGroup(
  col: Collection<SubmissionDoc>,
  field: keyof SubmissionDoc,
  limit = 8
): Promise<{ label: string; count: number }[]> {
  const rows = await col
    .aggregate<{ _id: string; count: number }>([
      { $match: { [field]: { $nin: [null, ""] } } },
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
    ])
    .toArray();
  return rows.map((r) => ({ label: r._id, count: r.count }));
}

function buildTimeline(
  days: number,
  raw: { _id: { date: string; type: SubmissionType }; count: number }[]
): DashboardStats["timeline"] {
  const map = new Map<string, { quote: number; support_ticket: number }>();
  for (let i = days - 1; i >= 0; i--) {
    const key = startOfUTCDay(i).toISOString().slice(0, 10);
    map.set(key, { quote: 0, support_ticket: 0 });
  }
  for (const row of raw) {
    const bucket = map.get(row._id.date);
    if (bucket && (row._id.type === "quote" || row._id.type === "support_ticket")) {
      bucket[row._id.type] = row.count;
    }
  }
  return Array.from(map.entries()).map(([date, v]) => ({ date, ...v }));
}

// ── Recycle Bin Operations ─────────────────────────────────────────────────────

const deletedUnreadReply = {
  from: "customer", read: false, initial: { $ne: true }, deletedAt: { $exists: false },
  $or: [{ channel: { $in: ["email", "sms"] } }, { channel: { $exists: false } }],
};

export async function getDeletedLeadUnreadCount(): Promise<number> {
  const bin = await recycleBinCollection();
  return bin.countDocuments({ messages: { $elemMatch: deletedUnreadReply } });
}

/** List all soft-deleted leads, newest deletions first. */
export async function listRecycleBin(
  params?: { search?: string; id?: string; unread?: boolean; page?: number; pageSize?: number }
): Promise<{ items: RecycleBinJSON[]; total: number }> {
  const bin = await recycleBinCollection();
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(200, Math.max(1, params?.pageSize ?? 50));

  const filter: Filter<RecycleBinDoc> = {};
  if (params?.id) {
    if (!ObjectId.isValid(params.id)) return { items: [], total: 0 };
    filter._id = new ObjectId(params.id);
  }
  if (params?.unread) filter.messages = { $elemMatch: deletedUnreadReply };
  if (params?.search) {
    const esc = escapeRegex(params.search);
    const rx = { $regex: esc, $options: "i" };
    filter.$or = [
        { name: rx },
        { email: rx },
        { phone: rx },
        { jobNo: rx },
        { address: rx },
        { service: rx },
    ];
  }

  const [docs, total] = await Promise.all([
    bin
      .find(filter, { projection: {
        createdAt: 1, deletedAt: 1, deletedBy: 1, originalStatus: 1, status: 1,
        name: 1, email: 1, phone: 1, address: 1, service: 1, jobNo: 1,
        "messages.id": 1, "messages.from": 1, "messages.read": 1, "messages.channel": 1, "messages.initial": 1, "messages.deletedAt": 1,
      } })
      .sort({ deletedAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray(),
    bin.countDocuments(filter),
  ]);

  return { items: docs.map(recycleBinToJSON), total };
}

/** Restore a lead from the recycle bin back to the submissions collection. */
export async function restoreFromRecycleBin(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const bin = await recycleBinCollection();
  const col = await collection(false);
  const session = (await getMongoClient()).startSession();
  try {
    return await session.withTransaction(async () => {
      const doc = await bin.findOneAndDelete({ _id: new ObjectId(id) }, { session });
      if (!doc) return false;
      const { deletedAt, deletedBy, originalStatus, ...original } = doc;
      if (originalStatus) original.status = originalStatus;
      await col.insertOne(original, { session });
      return true;
    });
  } finally {
    await session.endSession();
  }
}

/** Permanently delete a single lead from the recycle bin. */
export async function permanentlyDeleteFromRecycleBin(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const bin = await recycleBinCollection();
  const res = await bin.deleteOne({ _id: new ObjectId(id) });
  return res.deletedCount > 0;
}

/** Empty the entire recycle bin (permanent deletion of all trashed leads). */
export async function emptyRecycleBin(): Promise<number> {
  const bin = await recycleBinCollection();
  const res = await bin.deleteMany({});
  return res.deletedCount;
}

/** Get the count of items in the recycle bin. */
export async function getRecycleBinCount(): Promise<number> {
  const bin = await recycleBinCollection();
  return bin.countDocuments({});
}

/** Summarize visit progress without copying it back onto the primary booking. */
export async function syncJobBookingWorkflow(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  return withBookingCalendarLock(`job-workflow:${id}`, "job", async () => {
    const lead = await getSubmission(id);
    if (!lead) return false;
    const jobStages = ["Won", "Job Booked", "Scheduled", "Job Confirmed", "Job En Route", "Job Arrived", "Job Started", "Job In Progress", "In Progress", "Job Done"];
    if (!jobStages.includes(lead.status)) return false;
    const jobs = (lead.bookings || []).filter(booking => booking.type === "job");
    // A legacy primary still deriving status from the customer must stay frozen
    // until it has its own saved status; changing the customer would change it too.
    if (lead.jobAt && !jobs.some(booking => `${booking.date}T${booking.time}` === lead.jobAt?.slice(0, 16))) return false;
    if (jobs.some(booking => !validBookingStatus("job", booking.status))) return false;
    const status = combinedJobStatus(jobs.map(booking => booking.status!));
    if (!status || status === lead.status) return false;
    const col = await collection(false);
    const result = await col.updateOne({ _id: new ObjectId(id), status: lead.status }, { $set: { status } });
    return result.matchedCount > 0 && status === "Job Done";
  });
}
