export function canDeleteInvoiceDraft(invoice: {
  invoiceParentId?: string;
  invoiceIssueAttempted?: boolean;
  invoiceSentAt?: string;
  invoiceOpenedAt?: string;
  qboInvoiceId?: string;
  qboSyncedAt?: string;
  qboErrorAt?: string;
  invoiceStatus?: string;
  amountPaid?: number;
  paymentType?: string;
  paymentReceipt?: unknown;
  receiptSentAt?: string;
  invoicePayments?: unknown[];
  invoicePaymentVersion?: number;
}) {
  return Boolean(invoice.invoiceParentId) && !invoice.invoiceIssueAttempted && !invoice.invoiceSentAt && !invoice.invoiceOpenedAt &&
    !invoice.qboInvoiceId && !invoice.qboSyncedAt && !invoice.qboErrorAt && (!invoice.invoiceStatus || invoice.invoiceStatus === "Unpaid") &&
    !invoice.amountPaid && !invoice.paymentType && !invoice.paymentReceipt && !invoice.receiptSentAt && !invoice.invoicePayments?.length && !invoice.invoicePaymentVersion;
}
