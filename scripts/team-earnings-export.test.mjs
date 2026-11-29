import assert from "node:assert/strict";
import test from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { loadTs } from "./test-ts-loader.mjs";

const { EARNINGS_REPORT_COLUMNS, teamEarningsReport } = loadTs("lib/teamEarningsReport.ts");
const { exportTeamEarningsReport } = loadTs("lib/teamEarningsExport.ts");
const completed = {
  customer: '=Example & Co. <North>',
  status: "Completed",
  completionDate: "2026-11-29",
  workVisits: [],
  paymentStatus: "partial",
  invoice: { totalCents: 110000 },
  ledger: { status: "approved", shares: [{ name: "Alex & Jordan", earnedCents: 25050 }] },
  expenses: [{ amountCents: 1500 }, { amountCents: 900, voidedAt: "2026-11-29" }],
};
const other = { ...completed, customer: "Second customer", status: "Job Booked", invoice: null, paymentStatus: "no_invoice", expenses: [], ledger: { status: "draft", shares: [{ name: "Worker", earnedCents: 9000 }] } };
const report = teamEarningsReport([completed, { ...completed, status: "Cancelled" }, other]);

test("report includes the requested columns, actual completion dates, approved shares and exact totals", () => {
  assert.deepEqual(Array.from(EARNINGS_REPORT_COLUMNS), ["Sr. No", "Name", "Status", "Job Completed Date", "Invoice Status", "Technicians with share", "Expenditures", "Groutix Share"]);
  assert.equal(report.rows.length, 2);
  assert.equal(report.rows[0].completedDate, "2026-11-29");
  assert.equal(report.rows[0].invoiceStatus, "Partially paid");
  assert.equal(report.rows[1].completedDate, "");
  assert.equal(report.rows[1].technicianCents, 0);
  assert.equal(report.totals.technicianCents, 25050);
  assert.equal(report.totals.expenseCents, 1500);
  assert.equal(report.totals.groutixCents, 83450);
  assert.equal(report.grandTotalCents, 110000);
});

test("Word and Excel exports are OOXML files and Excel totals remain numeric", async () => {
  const word = unzipSync(await exportTeamEarningsReport(report, "docx"));
  const document = strFromU8(word["word/document.xml"]);
  assert.match(document, /w:tblHeader/);
  assert.match(document, /=Example &amp; Co\. &lt;North&gt;/);
  assert.match(document, /Grand Total/);

  const excel = unzipSync(await exportTeamEarningsReport(report, "xlsx"));
  const sheet = strFromU8(excel["xl/worksheets/sheet1.xml"]);
  assert.match(sheet, /dimension ref="A1:H5"/);
  assert.match(sheet, /c r="B2"[^>]+t="inlineStr"/);
  assert.match(sheet, /c r="D2" s="6"><v>\d+<\/v>/);
  assert.match(sheet, /<f>SUM\(F4:H4\)<\/f><v>1100<\/v>/);
});

test("PDF export paginates landscape report rows", async () => {
  const pdf = await PDFDocument.load(await exportTeamEarningsReport(teamEarningsReport(Array.from({ length: 55 }, (_, index) => ({ ...completed, customer: `Customer ${index + 1}` }))), "pdf"));
  assert.ok(pdf.getPageCount() > 1);
  assert.ok(pdf.getPages().every(page => page.getWidth() > page.getHeight()));
});
