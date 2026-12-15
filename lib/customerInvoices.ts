import { ObjectId } from "mongodb";
import { invoiceBalance } from "./invoiceBalance";
import { invoiceNumberForJob, quoteNumberForJob } from "./documentNumbers";
import { getDb } from "./mongodb";
import { getSubmission, updateSubmission, appendActivity, type SubmissionJSON, type SubmissionDoc, type ActivityEntry } from "./submissions";
import { listCustomerQuotes } from "./customerQuotes";
import { invoiceDraftForLead, invoiceChanges, hasRecordedInvoicePayment, isInvoicePaymentCorrection } from "./invoiceDraft";
import { computeQuoteTotals } from "./quotePdf";
import { receiptFromInvoice } from "./paymentReceipt";
import { canDeleteInvoiceDraft } from "./invoiceDeletion";

// References keep existing invoice endpoints compatible without confusing a quote
// reference with an invoice reference. Mongo's unique _id makes creation idempotent.
export const invoiceLeadId = (id: string) => id.split("~invoice~")[0];
export const isCustomerInvoice = (id: string) => id.includes("~invoice~");
interface CustomerInvoice {
  _id: string;
  leadId: string;
  sourceQuoteId: string;
  sourceQuoteNumber?: string;
  sourceQuoteSnapshot: Record<string, unknown>;
  values: Partial<SubmissionDoc>;
  createdAt: string;
  issueAttempted?: boolean;
  deletedAt?: string;
  deletedBy?: string;
}
async function collection() { return (await getDb()).collection<CustomerInvoice>("customer_invoices"); }
const invoiceFields = ["invoiceDraft", "invoiceAmount", "invoiceNumber", "invoiceSentAt", "invoiceOpenedAt", "invoiceStatus", "qboInvoiceId", "qboSyncedAt", "qboError", "qboErrorAt", "paymentReceipt", "receiptSentAt", "amountPaid", "paymentType", "invoicePayments", "invoicePaymentVersion", "invoiceReceivedAt"] as const;

function invoiceView(lead: SubmissionJSON, doc: CustomerInvoice): SubmissionJSON {
  const base = { ...lead };
  for (const field of invoiceFields) delete base[field];
  const invoice = { ...base, ...doc.values, invoiceNumber: invoiceNumberForJob({ ...lead, ...doc.values }), id: doc._id, sourceQuoteId: doc.sourceQuoteId, sourceQuoteNumber: quoteNumberForJob({ ...lead, quoteNumber: doc.sourceQuoteNumber }),
    invoiceParentId: doc.leadId, invoiceIssueAttempted: doc.issueAttempted, createdAt: lead.createdAt, status: invoiceBalance(doc.values).remainingCents === 0 && !!doc.values.invoiceAmount ? "Payment Received"
      : Number(doc.values.amountPaid) > 0 ? "Payment Pending" : doc.values.invoiceSentAt ? "Payment Pending" : "Job Done" };
  if (invoice.invoiceDraft) invoice.invoiceDraft = invoiceDraftForLead(invoice);
  return invoice;
}
export async function getInvoiceSubmission(id: string): Promise<SubmissionJSON | null> {
  if (!isCustomerInvoice(id)) {
    const lead = await getSubmission(id);
    return lead && lead.invoiceNumber ? { ...lead, invoiceNumber: invoiceNumberForJob(lead) } : lead;
  }
  const lead = await getSubmission(invoiceLeadId(id));
  if (!lead) return null;
  const doc = await (await collection()).findOne({ _id: id, leadId: lead.id, deletedAt: { $exists: false } });
  return doc ? invoiceView(lead, doc) : null;
}
export async function listCustomerInvoices(leadId: string) {
  const lead = await getSubmission(leadId);
  if (!lead) return null;
  const docs = await (await collection()).find({ leadId, deletedAt: { $exists: false } }).sort({ createdAt: 1, _id: 1 }).toArray();
  const legacy = { ...lead, invoiceNumber: invoiceNumberForJob(lead), invoiceStatus: lead.invoiceStatus || (lead.paymentReceipt || lead.paymentType === "full" || lead.status === "Payment Received" ? "Paid" : "Unpaid") };
  return [...(lead.invoiceNumber ? [legacy] : []), ...docs.map(doc => invoiceView(lead, doc))];
}
export async function createQuoteInvoice(leadId: string, quoteId: string): Promise<SubmissionJSON> {
  const lead = await getSubmission(leadId);
  if (!lead) throw new Error("Customer not found.");
  const quotes = await listCustomerQuotes(leadId);
  const quote = quotes?.find(item => item._id === quoteId);
  if (!quote) throw new Error("Quote not found for this customer.");
  // Recover an existing invoice even if the source quote has since been archived.
  const baseId = `${leadId}~invoice~${quoteId.slice(leadId.length + 1)}`;
  let id = baseId;
  const col = await collection();
  let existing = await col.findOne({ _id: id, leadId });
  for (let revision = 2; existing?.deletedAt; revision++) {
    id = `${baseId}~revision~${revision}`;
    existing = await col.findOne({ _id: id, leadId });
  }
  if (existing) return invoiceView(lead, existing);
  if (lead.invoiceNumber && (lead.quoteReference === quoteId || (!lead.quoteReference && quoteId === `${leadId}~original`))) return { ...lead, invoiceNumber: invoiceNumberForJob(lead) };
  if (quote.state !== "accepted") throw new Error("Only an accepted quote can be invoiced. Alternative and draft quotes must not be billed.");
  const source = quote.values;
  const rate = source.quoteTaxMode === "none" ? 0 : source.quoteTaxRate ?? 10;
  if (!Number.isFinite(rate) || rate < 0) throw new Error("The accepted quote has an invalid GST rate.");
  const items = source.quoteItems || [];
  const { total } = computeQuoteTotals(items, source.quoteTaxMode, rate, source.quoteAmount);
  if (!Number.isFinite(total) || total <= 0 || items.some(item => !Number.isFinite(Number(item.price || 0)) || Number(item.price || 0) < 0 || (item.qty !== undefined && (!Number.isFinite(item.qty) || item.qty <= 0)))) throw new Error("The accepted quote has invalid invoice amounts.");
  const draft = invoiceDraftForLead({ id, leadBrand: lead.leadBrand, service: source.service, quoteScope: source.quoteScope, quoteAmount: total });
  draft.extraWork = ""; draft.extraCharge = 0; draft.gst = rate;
  // Allocate quoted rounding across the lines so PDF, email and QBO total agree.
  const rawTotal = items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1), 0);
  let allocated = 0, cumulativeRaw = 0;
  draft.lines = rawTotal > 0 ? items.map((item, index) => {
    cumulativeRaw += Number(item.price || 0) * Number(item.qty || 1);
    const target = index === items.length - 1 ? Math.round(total * 100) : Math.round(total * 100 * cumulativeRaw / rawTotal);
    const cents = target - allocated;
    allocated = target;
    return { description: [item.service || item.code, item.description || item.scope, `Quantity: ${item.qty || 1}`].filter(Boolean).join(" — "), amount: cents / 100 };
  }) : [{ description: source.quoteScope || source.service || "Quoted work", amount: total }];
  draft.description = "";
  const doc: CustomerInvoice = { _id: id, leadId, sourceQuoteId: quoteId, sourceQuoteNumber: quoteNumberForJob({ ...lead, ...source }),
    sourceQuoteSnapshot: { ...source }, createdAt: new Date().toISOString(), values: {
      invoiceDraft: draft, invoiceAmount: total, invoiceStatus: "Unpaid", invoiceNumber: invoiceNumberForJob(lead),
    } };
  try { await col.updateOne({ _id: id }, { $setOnInsert: doc }, { upsert: true }); }
  catch (error) { if ((error as { code?: number }).code !== 11000) throw error; }
  const saved = await col.findOne({ _id: id, leadId, deletedAt: { $exists: false } });
  if (!saved) throw new Error("Could not create the invoice.");
  await refreshInvoiceSummary(leadId);
  return invoiceView(lead, saved);
}

/** Record the attempt before contacting an external system. A failed local save
 * can leave a real invoice outside the CRM, so the attempt blocks deletion. */
export async function markCustomerInvoiceIssueAttempt(id: string): Promise<boolean> {
  const result = await (await collection()).updateOne({ _id: id, leadId: invoiceLeadId(id), deletedAt: { $exists: false } }, { $set: { issueAttempted: true } });
  return result.matchedCount > 0;
}

export async function deleteCustomerInvoiceDraft(leadId: string, id: string, actor: string) {
  if (!id.startsWith(`${leadId}~invoice~`)) return "missing";
  const col = await collection();
  const doc = await col.findOne({ _id: id, leadId, deletedAt: { $exists: false } });
  if (!doc) return "missing";
  if (!canDeleteInvoiceDraft({ ...doc.values, invoiceParentId: leadId, invoiceIssueAttempted: doc.issueAttempted })) return "protected";

  const guardedFields = ["invoiceSentAt", "invoiceOpenedAt", "qboInvoiceId", "qboSyncedAt", "qboErrorAt", "invoiceStatus", "amountPaid", "paymentType",
    "paymentReceipt", "receiptSentAt", "invoicePayments", "invoicePaymentVersion"] as const;
  const unchanged = Object.fromEntries(guardedFields.map(field => [`values.${field}`, doc.values[field] === undefined ? { $exists: false } : doc.values[field]]));
  const deleted = await col.deleteOne({ _id: id, leadId, deletedAt: { $exists: false }, issueAttempted: doc.issueAttempted ?? { $exists: false }, ...unchanged });
  if (!deleted.deletedCount) return "protected";

  await refreshInvoiceSummary(leadId);
  await appendInvoiceActivity(id, { time: new Date().toISOString(), actor, action: "Invoice draft deleted", detail: doc.sourceQuoteNumber || doc.sourceQuoteId });
  return "deleted";
}

export async function deleteCustomerInvoice(leadId: string, id: string, actor: string) {
  if (id !== leadId && !id.startsWith(`${leadId}~invoice~`)) return "missing";
  const invoice = await getInvoiceSubmission(id);
  if (!invoice?.invoiceNumber) return "missing";
  if (hasRecordedInvoicePayment(invoice) || invoice.qboInvoiceId || invoice.qboSyncedAt) return "protected";

  const deletedAt = new Date().toISOString();
  const guarded = ["invoiceNumber", "invoiceSentAt", "invoiceStatus", "amountPaid", "paymentType",
    "invoicePaymentVersion", "invoiceReceivedAt", "receiptSentAt", "qboInvoiceId", "qboSyncedAt"] as const;
  if (id === leadId) {
    if (!ObjectId.isValid(id)) return "missing";
    const col = (await getDb()).collection<SubmissionDoc & { deletedInvoices?: Record<string, unknown>[] }>("submissions");
    const current = await col.findOne({ _id: new ObjectId(id) });
    if (!current?.invoiceNumber) return "missing";
    // The public view can normalize the invoice number. Check the stored value when clearing it.
    if (guarded.some(field => field !== "invoiceNumber" && current[field] !== invoice[field])) return "protected";
    const match = Object.fromEntries(guarded.map(field => [field, current[field] ?? { $exists: false }]));
    const snapshot = Object.fromEntries(invoiceFields.filter(field => current[field] !== undefined).map(field => [field, current[field]]));
    const unset = Object.fromEntries(invoiceFields.map(field => [field, "" as const]));
    const result = await col.updateOne({ _id: current._id, ...match }, {
      $push: { deletedInvoices: { ...snapshot, deletedAt, deletedBy: actor } },
      $unset: unset,
    });
    if (!result.matchedCount) return "protected";
  } else {
    if (canDeleteInvoiceDraft(invoice)) return deleteCustomerInvoiceDraft(leadId, id, actor);
    const col = await collection();
    const match = Object.fromEntries(guarded.filter(field => field !== "invoiceNumber")
      .map(field => [`values.${field}`, invoice[field] ?? { $exists: false }]));
    const result = await col.updateOne({ _id: id, leadId, deletedAt: { $exists: false }, ...match }, { $set: { deletedAt, deletedBy: actor } });
    if (!result.matchedCount) return "protected";
  }
  await refreshInvoiceSummary(leadId, "deleted");
  await appendInvoiceActivity(id, { time: deletedAt, actor, action: "Invoice deleted", detail: invoice.invoiceNumber });
  return "deleted";
}
export async function updateInvoiceSubmission(id: string, updates: Partial<SubmissionDoc>, actor = "staff"): Promise<boolean> {
  let editSnapshot: SubmissionJSON | null = null;
  let correctingPayment = false;
  if (updates.invoiceDraft && updates.invoiceAmount !== undefined) {
    editSnapshot = await getInvoiceSubmission(id);
    if (!editSnapshot) return false;
    correctingPayment = isInvoicePaymentCorrection(editSnapshot, updates.invoiceStatus);
    updates = { ...updates, ...invoiceChanges(editSnapshot, { ...updates.invoiceDraft, price: updates.invoiceAmount, status: updates.invoiceStatus }) };
  }
  // Delivery and payment update the customer pipeline from all saved invoices.
  // Draft edits, open tracking and accounting sync must not advance it.
  const sent = updates.invoiceSentAt || (updates.invoiceDraft && (await getInvoiceSubmission(id))?.invoiceSentAt);
  const stage = correctingPayment || updates.invoiceStatus === "Paid" || updates.invoiceStatus === "Partially Paid" ? true : sent ? "sent" as const : false;
  const logCorrection = () => appendInvoiceActivity(id, { time: new Date().toISOString(), actor,
    action: "Invoice payment status corrected", detail: `${editSnapshot?.invoiceNumber} marked Unpaid${editSnapshot?.paymentReceipt ? `; automatic receipt ${editSnapshot.paymentReceipt.number} cleared` : ""}`,
  });
  if (!isCustomerInvoice(id)) {
    const saved = await updateSubmission(id, updates, editSnapshot ? { expectedInvoice: editSnapshot, clearInvoicePayment: correctingPayment } : undefined);
    if (saved && correctingPayment) await logCorrection();
    if (saved && (stage || (await getSubmission(id))?.customerInvoiceCount)) await refreshInvoiceSummary(id, stage);
    return saved;
  }
  const col = await collection();
  const doc = await col.findOne({ _id: id, leadId: invoiceLeadId(id), deletedAt: { $exists: false } });
  if (!doc) return false;
  const set: Record<string, unknown> = {};
  for (const field of invoiceFields) if (updates[field] !== undefined) set[`values.${field}`] = updates[field];
  if (updates.invoiceStatus === "Paid" && !doc.values.paymentReceipt) {
    const lead = await getInvoiceSubmission(id);
    if (!lead) return false;
    set["values.paymentReceipt"] = receiptFromInvoice({ ...lead, ...updates });
  }
  // Preserve receipts when add-ons create a balance; direct payment resets still need a credit.
  if (!correctingPayment && updates.invoiceStatus && updates.invoiceStatus !== "Paid" && doc.values.paymentReceipt && !(updates.invoiceDraft && updates.invoiceStatus === "Partially Paid" && updates.amountPaid !== undefined)) throw new Error("This invoice has a payment receipt. Record a refund or credit before reopening it.");
  if (!Object.keys(set).length) return true;
  const result = await col.updateOne({ _id: id, leadId: doc.leadId, deletedAt: { $exists: false },
    ...(editSnapshot ? {
      "values.invoiceAmount": editSnapshot!.invoiceAmount,
      "values.amountPaid": editSnapshot!.amountPaid === undefined ? { $exists: false } : editSnapshot!.amountPaid,
      "values.invoiceStatus": editSnapshot!.invoiceStatus,
      "values.invoicePaymentVersion": editSnapshot!.invoicePaymentVersion === undefined ? { $exists: false } : editSnapshot!.invoicePaymentVersion,
      "values.invoiceSentAt": editSnapshot!.invoiceSentAt === undefined ? { $exists: false } : editSnapshot!.invoiceSentAt,
      "values.qboInvoiceId": editSnapshot!.qboInvoiceId === undefined ? { $exists: false } : editSnapshot!.qboInvoiceId,
      "values.receiptSentAt": editSnapshot!.receiptSentAt === undefined ? { $exists: false } : editSnapshot!.receiptSentAt,
      "values.invoiceReceivedAt": editSnapshot!.invoiceReceivedAt === undefined ? { $exists: false } : editSnapshot!.invoiceReceivedAt,
      "values.paymentType": editSnapshot!.paymentType === undefined ? { $exists: false } : editSnapshot!.paymentType,
    } : {}),
  }, { $set: set, ...(correctingPayment ? { $unset: { "values.paymentReceipt": "", "values.amountPaid": "", "values.paymentType": "" } } : {}) });
  if (result.matchedCount > 0 && correctingPayment) await logCorrection();
  if (result.matchedCount > 0) await refreshInvoiceSummary(doc.leadId, stage);
  return result.matchedCount > 0;
}
export async function appendInvoiceActivity(id: string, entry: ActivityEntry) {
  return appendActivity(invoiceLeadId(id), { ...entry, detail: `${isCustomerInvoice(id) ? `${id}: ` : ""}${entry.detail || ""}` });
}

export async function saveInvoiceCustomerId(id: string, qboCustomerId: string) {
  if (!await updateSubmission(invoiceLeadId(id), { qboCustomerId })) throw new Error("Could not save the QuickBooks customer link. Retry invoice sync.");
}

export async function refreshInvoiceSummary(leadId: string, updatePaymentStage: boolean | "sent" | "deleted" = false) {
  const invoices = await listCustomerInvoices(leadId);
  if (!invoices) return;
  const cents = (amount?: number) => Math.round(Number(amount || 0) * 100);
  const paid = (item: SubmissionJSON) => invoiceBalance(item).paidCents;
  const outstanding = invoices.reduce((sum, item) => sum + Math.max(0, cents(item.invoiceAmount) - paid(item)), 0) / 100;
  const lead = updatePaymentStage ? await getSubmission(leadId) : null;
  const saved = await updateSubmission(leadId, {
    ...(lead && !["Completed", "Warranty Sent", "Cancelled", "Lost"].includes(lead.status)
      ? invoices.length ? { status: outstanding > 0 ? "Payment Pending" : "Payment Received" }
        : updatePaymentStage === "deleted" && ["Payment Pending", "Payment Received"].includes(lead.status) ? { status: "Job Done" } : {}
      : {}),
    customerInvoiceCount: invoices.length,
    customerInvoiceSyncedCount: invoices.filter(item => Boolean(item.qboInvoiceId)).length,
    customerInvoiceTotal: invoices.reduce((sum, item) => sum + cents(item.invoiceAmount), 0) / 100,
    customerInvoiceOutstanding: outstanding,
  });
  if (!saved) throw new Error("Could not save the customer's invoice status. Refresh and retry saving the invoice.");
}
