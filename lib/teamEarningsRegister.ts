import { earningsExpenseTotal, earningsPaymentBalance, isCancelledEarningsJob, type EarningsJob } from "./teamEarnings";
import { estimatedEarningsShares } from "./teamEarningsCsv";
import { melbournePaymentInput } from "./invoicePaymentTime";

export const registerFilters = ["All Jobs", "Booked", "Scheduled", "In Progress", "Completed", "Invoiced", "Paid", "Pending"] as const;
export type RegisterFilter = typeof registerFilters[number];
export const earningsShareStatuses = ["Share Distributed", "Share Not Distributed", "Needs Review"] as const;

export function customerInvoicesForRegister(job?: EarningsJob) {
  const items = job?.invoice?.items || (job?.invoice ? [{ ...job.invoice, key: "primary" }] : []);
  return items.flatMap((item, index) => {
    const receipt = job?.receipts?.[index];
    return receipt && receipt.status !== "unsent" ? [{ item, receipt }] : [];
  });
}

export function earningsRegisterDate(job: EarningsJob) {
  return (job.latestCustomerPaymentAt && melbournePaymentInput(job.latestCustomerPaymentAt).slice(0, 10)) || job.completionDate || job.scheduledAt?.slice(0, 10) || "";
}

export function earningsShareStatus(job: EarningsJob): typeof earningsShareStatuses[number] {
  if (job.changed) return "Needs Review";
  return job.ledger?.status === "approved" && job.ledger.shares.some(share => share.earnedCents > 0) ? "Share Distributed" : "Share Not Distributed";
}

export function matchesRegisterFilter(job: EarningsJob, filter: RegisterFilter): boolean {
  if (isCancelledEarningsJob(job.status)) return false;
  const visits = job.workVisits.filter(visit => visit.type === "job");
  const active = job.status !== "Lost";
  switch (filter) {
    case "All Jobs": return true;
    case "Booked": return active && (job.status === "Job Booked" || visits.some(v => v.status === "Job Booked"));
    case "Scheduled": return active && !!job.scheduledAt && (!visits.length || visits.some(v => v.status !== "Job Done"));
    case "In Progress": return active && (["Job Started", "In Progress", "Job In Progress", "Job En Route", "Job Arrived"].includes(job.status) || visits.some(v => ["Job In Progress", "Job En Route", "Job Arrived"].includes(v.status)) || visits.some(v => v.status === "Job Done") && visits.some(v => v.status !== "Job Done"));
    case "Completed": return active && (visits.length ? visits.every(v => v.status === "Job Done") : ["Job Done", "Invoice Sent", "Payment Pending", "Payment Received", "Warranty Sent", "Completed"].includes(job.status));
    case "Invoiced": return active && !!job.invoice;
    case "Paid": return active && !!job.invoice && job.invoicePaid;
    case "Pending": return active && !!job.invoice && !job.invoicePaid;
  }
}
export function registerTotals(jobs: EarningsJob[]) {
  return jobs.reduce((sum, job) => {
    if (isCancelledEarningsJob(job.status)) return sum;
    sum.invoices += job.receipts?.length || job.invoice?.items?.length || (job.invoice ? 1 : 0);
    sum.value += job.invoice?.totalCents || 0;
    sum.expenses += earningsExpenseTotal(job.expenses);
    sum.received += (job.receipts || []).reduce((total, invoice) => total + invoice.paidCents, 0);
    for (const share of estimatedEarningsShares(job)) {
      if (job.ledger?.status === "approved") { sum.earned += share.earnedCents; sum.paid += share.paidCents; }
      else sum.estimated += share.earnedCents;
    }
    const balance = earningsPaymentBalance(job.ledger);
    sum.outstanding += balance.due;
    sum.paidAboveShares += balance.aboveShares;
    return sum;
  }, { invoices: 0, value: 0, received: 0, earned: 0, paid: 0, estimated: 0, outstanding: 0, paidAboveShares: 0, expenses: 0 });
}

export function memberPaymentEntries(jobs: EarningsJob[], memberId: string) {
  return jobs.flatMap(job => {
    const ledger = job.ledger;
    if (!ledger || ledger.status !== "approved" || job.changed) return [];
    const allocations = ledger.invoiceShares?.length
      ? ledger.invoiceShares.map(allocation => ({ invoiceKey: allocation.invoiceKey, shares: allocation.shares, invoiceNumber: (ledger.invoice?.items || []).find(item => item.key === allocation.invoiceKey)?.number || ledger.invoice?.number }))
      : [{ invoiceKey: undefined, shares: ledger.shares, invoiceNumber: ledger.invoice?.number }];
    return allocations.flatMap(allocation => {
      const share = allocation.shares.find(item => item.memberId === memberId);
      const amountCents = share ? share.earnedCents - share.paidCents : 0;
      return amountCents > 0 ? [{ jobId: job.id, jobLabel: job.jobLabel, invoiceKey: allocation.invoiceKey, invoiceNumber: allocation.invoiceNumber, version: ledger.version, amountCents }] : [];
    });
  });
}

// Financial records must be visible before unscheduled leads on the first page.
export function compareRegisterJobs(a: EarningsJob, b: EarningsJob): number {
  return Number(!!b.invoice) - Number(!!a.invoice) || Number(b.changed) - Number(a.changed)
    || (b.latestCustomerPaymentAt || b.scheduledAt || b.id).localeCompare(a.latestCustomerPaymentAt || a.scheduledAt || a.id);
}
