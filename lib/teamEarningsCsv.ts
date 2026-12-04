import { applyDailyEarningsCaps, calculateEarnings, earningsPaymentBalance, sumInvoiceShares, type EarningsJob } from "./teamEarnings";

export const earningsStatus = (job: EarningsJob) => job.changed ? "Needs review" : job.ledger?.status === "approved" ? earningsPaymentBalance(job.ledger).due === 0 ? "Settled" : "Approved" : job.ledger ? "Draft" : "Not configured";
export function estimatedEarningsShares(job: EarningsJob) {
  if (job.ledger?.status === "approved") return job.ledger.shares;
  if (job.ledger?.invoiceShares?.length) {
    const items = job.invoice?.items || (job.invoice ? [{ ...job.invoice, key: "primary" }] : []);
    const used = new Map(job.dailyCapUsage?.map(cap => [cap.memberId, cap.usedCents]) || []);
    return sumInvoiceShares(job.ledger.invoiceShares.map(allocation => {
      const item = items.find(invoice => invoice.key === allocation.invoiceKey);
      const calculated = applyDailyEarningsCaps(calculateEarnings(allocation.shares, item?.baseCents || 0), allocation.manualShares ? [] : job.dailyCapUsage?.map(cap => ({ ...cap, usedCents: used.get(cap.memberId) || 0 })));
      for (const share of calculated) used.set(share.memberId, (used.get(share.memberId) || 0) + share.earnedCents);
      return { ...allocation, shares: calculated };
    }));
  }
  return applyDailyEarningsCaps(calculateEarnings(job.ledger?.shares || job.defaultShares || [], job.invoice?.baseCents || 0), job.ledger?.manualShares ? [] : job.dailyCapUsage);
}

function cell(value: string | number): string {
  let text = String(value);
  // Keep customer/member text from being interpreted as a spreadsheet formula.
  if (typeof value === "string" && (/^[\s\uFEFF]*[=+@-]/u.test(text) || /^[\t\r\n]/.test(text))) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
const csv = (rows: (string | number)[][]) => rows.map(row => row.map(cell).join(",")).join("\r\n") + "\r\n";
const amount = (cents: number) => (cents / 100).toFixed(2);

export function earningsJobsCsv(jobs: EarningsJob[]): string {
  return csv([
    ["Job / lead", "Customer", "Job status", "Service", "Assigned members", "Completed visits", "Total visits", "Recorded job days", "Planned job days", "Invoice", "Invoice total (AUD)", "Customer invoice paid", "Earnings status", "Draft estimate (AUD)", "Approved earnings (AUD)", "Paid (AUD)", "Outstanding (AUD)", "Member shares", "Customer received (AUD)", "Customer outstanding (AUD)", "Scheduled job time"],
    ...jobs.map(job => {
      const shares = estimatedEarningsShares(job);
      const total = shares.reduce((sum, share) => sum + share.earnedCents, 0);
      const approved = job.ledger?.status === "approved";
      const paid = approved ? shares.reduce((sum, share) => sum + share.paidCents, 0) : 0;
      return [job.jobLabel, job.customer, job.status, job.service, job.assignedNames.join("; "), job.completedVisits, job.totalVisits,
        job.daysDone, job.daysPlanned, job.invoice?.number || "", job.invoice ? amount(job.invoice.totalCents) : "", job.invoicePaid ? "Yes" : "No",
        earningsStatus(job), amount(approved ? 0 : total), amount(approved ? total : 0), amount(paid), amount(earningsPaymentBalance(job.ledger).due),
        job.ledger?.invoiceShares?.length ? job.ledger.invoiceShares.map(allocation => `${(job.invoice?.items || [job.invoice]).find(item => item?.key === allocation.invoiceKey)?.number || allocation.invoiceKey}: ${allocation.shares.filter(share => !share.paidOnly).map(share => `${share.name} ${share.fixedAmountCents !== undefined ? `AUD ${amount(share.fixedAmountCents)} fixed` : `${share.rateBps / 100}%`}`).join(", ")}`).join("; ") : shares.filter(share => !share.paidOnly).map(share => `${share.name}: ${share.fixedAmountCents !== undefined ? `AUD ${amount(share.fixedAmountCents)} fixed` : `${share.rateBps / 100}%`}`).join("; "), amount((job.receipts || []).reduce((sum, receipt) => sum + receipt.paidCents, 0)), amount((job.receipts || []).reduce((sum, receipt) => sum + receipt.remainingCents, 0)), job.scheduledAt || ""];
    }),
  ]);
}

interface MemberBalanceRow {
  name: string; role: string; active: boolean; assigned: number; visits: number; days: number;
  estimated: number; earned: number; paid: number; due?: number;
}
export function earningsMembersCsv(members: MemberBalanceRow[]): string {
  return csv([
    ["Member", "Role", "Active", "Assigned leads", "Completed visits", "Recorded job days", "Draft estimate (AUD)", "Approved earnings (AUD)", "Paid (AUD)", "Outstanding (AUD)"],
    ...members.map(member => [member.name, member.role, member.active ? "Yes" : "No", member.assigned, member.visits, member.days,
      amount(member.estimated), amount(member.earned), amount(member.paid), amount(member.due ?? Math.max(0, member.earned - member.paid))]),
  ]);
}
