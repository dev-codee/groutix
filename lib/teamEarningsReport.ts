import type { EarningsJob } from "./teamEarnings";
import { matchesRegisterFilter } from "./teamEarningsRegister";

export const EARNINGS_REPORT_COLUMNS = [
  "Sr. No", "Name", "Status", "Job Completed Date", "Invoice Status",
  "Technicians with share", "Expenditures", "Groutix Share",
] as const;

const invoiceStatuses = {
  no_invoice: "No invoice", unsent: "Unsent", pending: "Pending", partial: "Partially paid", paid: "Paid",
};
const aud = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", currencyDisplay: "code" });
const amount = (cents: number) => aud.format(cents / 100);

export function teamEarningsReport(jobs: EarningsJob[]) {
  const rows = jobs.filter(job => matchesRegisterFilter(job, "All Jobs")).map((job, index) => {
    const shares = job.ledger?.status === "approved" ? job.ledger.shares : [];
    const technicianCents = shares.reduce((sum, share) => sum + share.earnedCents, 0);
    const expenseCents = (job.expenses ?? []).reduce((sum, expense) => sum + (expense.voidedAt ? 0 : expense.amountCents), 0);
    return {
      number: index + 1,
      name: job.customer,
      status: job.status,
      completedDate: matchesRegisterFilter(job, "Completed") ? job.completionDate : "",
      invoiceStatus: invoiceStatuses[job.paymentStatus] ?? (job.invoice ? job.invoicePaid ? "Paid" : "Pending" : "No invoice"),
      shares: shares.map(share => `${share.name} · ${amount(share.earnedCents)}`).join("\n") || "—",
      technicianCents,
      expenseCents,
      groutixCents: (job.invoice?.totalCents ?? 0) - technicianCents - expenseCents,
    };
  });
  const totals = rows.reduce((totals, row) => ({
    technicianCents: totals.technicianCents + row.technicianCents,
    expenseCents: totals.expenseCents + row.expenseCents,
    groutixCents: totals.groutixCents + row.groutixCents,
  }), { technicianCents: 0, expenseCents: 0, groutixCents: 0 });
  return { rows, totals, grandTotalCents: totals.technicianCents + totals.expenseCents + totals.groutixCents };
}

export type TeamEarningsReport = ReturnType<typeof teamEarningsReport>;

export function earningsReportDisplayRows(report: TeamEarningsReport): string[][] {
  const day = new Intl.DateTimeFormat("en-AU", { timeZone: "UTC", day: "2-digit", month: "short", year: "numeric" });
  const { technicianCents, expenseCents, groutixCents } = report.totals;
  return [
    ...report.rows.map(row => {
      const date = new Date(`${row.completedDate}T00:00:00Z`);
      return [
        String(row.number), row.name, row.status, Number.isNaN(date.getTime()) ? "—" : day.format(date),
        row.invoiceStatus, row.shares, amount(row.expenseCents), amount(row.groutixCents),
      ];
    }),
    ["", "Totals", "", "", "", amount(technicianCents), amount(expenseCents), amount(groutixCents)],
    ["", "Grand Total", "", "", "", "", "", amount(report.grandTotalCents)],
  ];
}
