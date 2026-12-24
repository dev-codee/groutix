import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadTs } from './test-ts-loader.mjs';
const member = { id: 'worker-1', name: 'Test Worker', role: 'technician', active: true, aliases: [] };
const invoice = { number: 'INV-TEST', totalCents: 110000, baseCents: 100000, gstBps: 1000 };
const job = { id: 'job-1', jobLabel: 'JOB-TEST', customer: 'Test Customer', service: 'Regrouting', status: 'Completed', scheduledAt: '2026-01-01T08:00:00+11:00', receipts: [{ number: 'INV-TEST', totalCents: 110000, paidCents: 50000, remainingCents: 60000 }], assignedIds: [member.id], assignedNames: [member.name], completedVisits: 1, totalVisits: 1, workVisits: [], memberWork: [], daysDone: 1, daysPlanned: 1, invoice, invoicePaid: false, eligible: true, changed: false, ledger: { id: 'job-1', version: 1, status: 'approved', basis: 'ex_gst', invoice, shares: [{ memberId: member.id, name: member.name, rateBps: 2500, earnedCents: 25000, paidCents: 10000 }], notes: '', updatedAt: '2026-11-19' } };
function render({ open = false, pay = false, failed = false, draft = false, multi = false, cents = false, expenses = false } = {}) {
  let index = 0;
  const mocked = { ...React, useState: initial => {
    const position = index++;
    const base = draft ? { ...job, ledger: null } : cents ? { ...job, ledger: { ...job.ledger, shares: [{ ...job.ledger.shares[0], earnedCents: 25018 }] } } : job;
    const displayedJob = expenses ? { ...base, expenses: [
      { id: 'fuel', name: 'Fuel', amountCents: 2518, source: 'automatic', date: '2026-01-01' },
      { id: 'removed', name: 'Old cost', amountCents: 1900, source: 'manual', voidedAt: '2026-01-02' },
    ] } : base;
    const extra = { number: 'INV-SECOND', key: 'invoice-second', totalCents: 50000, baseCents: 50000, gstBps: 0 };
    const overrides = { 0: { members: [member], jobs: [multi ? { ...displayedJob, invoice: { ...invoice, items: [{ ...invoice, key: 'primary' }, extra], totalCents: 160000, baseCents: 150000 }, receipts: [...job.receipts, { number: extra.number, totalCents: extra.totalCents, paidCents: 0, remainingCents: extra.totalCents }] } : displayedJob] }, 1: false, 2: failed ? 'Connection failed' : '', 8: new Set(open ? [job.id] : []), 9: pay ? { id: job.id, memberId: member.id } : null, 12: 'all', 15: open ? job.id : '' };
    return [Object.hasOwn(overrides, position) ? overrides[position] : typeof initial === 'function' ? initial() : initial, () => {}];
  }, useEffect: () => {}, useCallback: fn => fn, useRef: value => ({ current: value }) };
  const { TeamEarningsView } = loadTs('components/admin/views/TeamEarningsView.tsx', { react: mocked });
  return renderToStaticMarkup(React.createElement(TeamEarningsView, { query: '', onQueryChange() {}, onOpenJob() {}, onAddJob() {}, onManageTeam() {} }));
}
test('monthly register renders receipts, employee balances and manager reserve from the same jobs', () => {
  const html = render();
  for (const text of ['Job &amp; Team Payment Management', 'Received', 'Test Worker', 'Employee Summary', 'Manager Summary', '$500', '$250', '$150', 'Edit Job', 'Add Job', 'Settings']) assert.ok(html.includes(text), text);
  assert.ok(html.includes('aria-expanded="false"'));
});
test('earnings dropdown groups draft, approved and changed shares under the requested labels', () => {
  const html = render();
  for (const option of ['Share Distributed', 'Share Not Distributed', 'Needs Review']) assert.ok(html.includes(`>${option}</option>`));
  for (const option of ['Not configured', 'Draft', 'Approved', 'Settled', 'Cancelled']) assert.ok(!html.includes(`>${option}</option>`));
  const { earningsShareStatus } = loadTs('lib/teamEarningsRegister.ts');
  assert.equal(earningsShareStatus(job), 'Share Distributed');
  assert.equal(earningsShareStatus({ ...job, ledger: { ...job.ledger, status: 'draft' } }), 'Share Not Distributed');
  assert.equal(earningsShareStatus({ ...job, ledger: null }), 'Share Not Distributed');
  assert.equal(earningsShareStatus({ ...job, changed: true }), 'Needs Review');
});
test('selected job exposes team shares and direct worker payment form inline', () => {
  const html = render({ open: true, pay: true });
  for (const text of ['INV-TEST', 'Remaining', '$600', 'Invoices', 'Team Shares', 'Record Payment', 'Payments &amp; audit log']) assert.ok(html.includes(text), text);
  assert.ok(html.includes('aria-expanded="true"'));
  assert.ok(!html.includes('<dialog'));
  const paidShareInput = html.match(/<input[^>]*aria-label="Share value 1"[^>]*>/)?.[0];
  assert.ok(paidShareInput, 'an approved share with a partial payment is still editable');
  assert.doesNotMatch(paidShareInput, /\b(?:max|disabled|readonly)(?:=|\s|\/)/);
  const poolInput = html.match(/<input[^>]*aria-label="Total team pool percentage"[^>]*>/)?.[0];
  assert.ok(poolInput);
  assert.doesNotMatch(poolInput, /\bmax=/);
  const remove = html.match(/<button[^>]*aria-label="Remove share 1"[^>]*>/)?.[0];
  assert.ok(remove);
  assert.doesNotMatch(remove, /\bdisabled(?:=|\s|>)/);
  assert.match(html, /Save share changes/);
});
test('failed refresh hides stale balances and exposes retry', () => {
  const html = render({ failed: true });
  assert.ok(html.includes('Connection failed'));
  assert.ok(html.includes('Retry'));
  assert.ok(!html.includes('$500'));
  assert.ok(!html.includes('Manager Summary'));
});

test('unconfigured jobs immediately render editable CRM members and share amounts', () => {
  const html = render({ open: true, draft: true });
  for (const text of ['Employee 1', 'Share type 1', 'Save draft shares', 'Test Worker', 'Add Employee', 'Total team pool (%)', 'Leave blank to use the member percentages']) assert.ok(html.includes(text), text);
  assert.ok(html.includes('type="number"'));
  assert.ok(!html.includes('No team shares configured.'));
});

test('register uses compact cards and a scrollable single-row status filter', () => {
  const html = render();
  assert.ok(html.includes('xl:grid-cols-7'));
  assert.ok(html.includes('overflow-x-auto whitespace-nowrap'));
  assert.ok(html.includes('lg:grid-cols-['));
});

test('team summary fits the sidebar, shows whole dollars, and offers Pay', () => {
  const html = render({ cents: true });
  const summary = html.slice(html.indexOf('aria-label="Team Summary'), html.indexOf('</aside>')).replace(/title="[^"]*"/g, '');
  assert.ok(summary.includes('Test Worker'));
  assert.ok(summary.includes('>Pay</button>'));
  assert.ok(summary.includes('$150'));
  assert.ok(!summary.includes('$150.18'));
  assert.ok(!summary.includes('min-w-[340px]'));
  assert.ok(!summary.includes('overflow-x-auto'));
});

test('multiple saved invoices expose separate share selection cards', () => {
  const html = render({ open: true, draft: true, multi: true });
  assert.ok(html.includes('aria-label="Select invoice team shares"'));
  assert.ok(html.includes('INV-TEST'));
  assert.ok(html.includes('INV-SECOND'));
  assert.ok(html.includes('Invoice INV-TEST'));
  assert.ok(html.includes('Not set'));
});

test('saved invoices sort onto the first register page before uninvoiced leads', () => {
  const { compareRegisterJobs } = loadTs('lib/teamEarningsRegister.ts');
  const freshLeads = Array.from({ length: 25 }, (_, i) => ({ ...job, id: `new-${i}`, invoice: null, scheduledAt: '2027-01-01' }));
  const sorted = [...freshLeads, job].sort(compareRegisterJobs);
  assert.equal(sorted[0].id, job.id);
  assert.ok(sorted.slice(0, 20).some(row => row.invoice?.totalCents === 110000));
});

test('job expenses can be edited and are deducted once across multiple invoices', () => {
  const html = render({ open: true, multi: true, expenses: true });
  assert.match(html, /aria-label="Edit expense Fuel"/);
  assert.match(html, /aria-label="Remove expense Fuel"/);
  assert.match(html, /Job balance after expenses<\/span><span>\$1,324\.82/);
  assert.match(html, /Manager final balance<\/dt><dd[^>]*>\$1,324\.82/);
  assert.doesNotMatch(html, /Old cost/);
});
