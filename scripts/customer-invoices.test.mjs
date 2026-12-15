import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTs } from './test-ts-loader.mjs';

function setup() {
  const leads = new Map([['customer', { id: 'customer', createdAt: '2026-01-01', type: 'lead', jobNo: 'JOBNO-1111', name: 'Sam', email: 'sam@example.com', status: 'Job Done',
    invoiceNumber: 'OLD-1', invoiceAmount: 500, invoiceStatus: 'Paid', qboInvoiceId: 'old-qbo', invoiceOpenedAt: 'old-open',
    paymentReceipt: { number: 'old-receipt' }, paymentType: 'full', amountPaid: 500 }], ['other', { id: 'other', createdAt: '2026-01-01', name: 'Other' }]]);
  const quotes = ['a', 'b', 'draft', 'declined'].map(key => ({ _id: `customer~${key}`, leadId: 'customer', state: key === 'draft' || key === 'declined' ? key : 'accepted', values: {
    quoteNumber: `Q-${key}`, quoteScope: `Work ${key}`, service: 'Regrouting', quoteTaxMode: key === 'b' ? 'none' : 'exclusive', quoteTaxRate: 10,
    quoteItems: [{ service: 'Bathroom', description: `Scope ${key}`, price: 100, qty: 2 }, { service: 'Kitchen', price: 50, qty: 1 }],
  } }));
  const docs = new Map(), activity = []; let seq = 0;
  const matches = (doc, filter) => Object.entries(filter).every(([key, value]) => {
    const current = key.split('.').reduce((obj, part) => obj?.[part], doc);
    return value && typeof value === 'object' && '$exists' in value ? (current !== undefined) === value.$exists : current === value;
  });
  const col = {
    findOne: async filter => [...docs.values()].find(doc => matches(doc, filter)) || null,
    find: filter => ({ sort: () => ({ toArray: async () => [...docs.values()].filter(doc => matches(doc, filter)) }) }),
    deleteOne: async filter => {
      const doc = [...docs.values()].find(row => matches(row, filter));
      return { deletedCount: doc && docs.delete(doc._id) ? 1 : 0 };
    },
    updateOne: async (filter, update, options) => {
      let doc = [...docs.values()].find(doc => matches(doc, filter));
      if (!doc && options?.upsert) { doc = structuredClone(update.$setOnInsert); docs.set(doc._id, doc); }
      if (!doc) return { matchedCount: 0 };
      for (const [key, value] of Object.entries(update.$set || {})) {
        if (key.startsWith('values.')) doc.values[key.slice('values.'.length)] = structuredClone(value);
        else doc[key] = structuredClone(value);
      }
      for (const key of Object.keys(update.$unset || {})) {
        if (key.startsWith('values.')) delete doc.values[key.slice('values.'.length)];
        else delete doc[key];
      }
      for (const [key, value] of Object.entries(update.$push || {})) { const field = key.slice('values.'.length); (doc.values[field] ||= []).push(structuredClone(value)); }
      return { matchedCount: 1 };
    },
  };
  const api = loadTs('lib/customerInvoices.ts', {
    './mongodb': { getDb: async () => ({ collection: () => col }) },
    './submissions': { getSubmission: async id => structuredClone(leads.get(id) || null), updateSubmission: async (id, update) => { const lead = leads.get(id); if (!lead) return false; Object.assign(lead, structuredClone(update)); return true; },
      appendActivity: async (id, entry) => activity.push({ id, ...entry }), getNextSequence: async () => ++seq, formatDocNumber: (prefix, n) => `${prefix}-${n}` },
    './customerQuotes': { listCustomerQuotes: async id => quotes.filter(quote => quote.leadId === id) },
  }, { Error });
  return { ...api, docs, quotes, leads, activity, db: { collection: () => col } };
}

test('multiple accepted quotes get distinct invoices and isolate legacy invoice/payment/QBO state', async () => {
  const api = setup();
  const a = await api.createQuoteInvoice('customer', 'customer~a');
  const b = await api.createQuoteInvoice('customer', 'customer~b');
  assert.notEqual(a.id, b.id);
  assert.equal(a.invoiceNumber, 'INV-1111'); assert.equal(b.invoiceNumber, 'INV-1111');
  assert.equal(a.sourceQuoteNumber, 'QT-1111');
  assert.equal(a.invoiceAmount, 275); assert.equal(b.invoiceAmount, 250);
  assert.equal(a.invoiceDraft.gst, 10); assert.equal(b.invoiceDraft.gst, 0);
  for (const invoice of [a, b]) {
    assert.equal(invoice.invoiceStatus, 'Unpaid');
    for (const key of ['qboInvoiceId', 'paymentReceipt', 'invoiceOpenedAt', 'amountPaid', 'paymentType']) assert.equal(invoice[key], undefined, key);
    assert.equal(invoice.invoiceDraft.lines.reduce((sum, line) => sum + line.amount, 0), invoice.invoiceAmount);
  }
  assert.equal((await api.listCustomerInvoices('customer')).length, 3);
  assert.equal(api.leads.get('customer').customerInvoiceTotal, 1025);
  assert.equal(api.leads.get('customer').customerInvoiceOutstanding, 525);
  assert.equal(api.leads.get('customer').invoiceNumber, 'OLD-1');
  assert.equal(api.leads.get('customer').status, 'Job Done');
});

test('concurrent repeated creation reuses the same invoice, rejects alternatives and foreign quotes', async () => {
  const api = setup();
  const result = await Promise.all(Array.from({ length: 5 }, () => api.createQuoteInvoice('customer', 'customer~a')));
  assert.equal(new Set(result.map(invoice => invoice.invoiceNumber)).size, 1);
  assert.equal(api.docs.size, 1);
  for (const id of ['customer~draft', 'customer~declined', 'other~a']) await assert.rejects(api.createQuoteInvoice('customer', id));
  await assert.rejects(api.createQuoteInvoice('other', 'customer~a'), /not found/);
  assert.equal(await api.getInvoiceSubmission('other~invoice~a'), null);
});

test('deleting a single draft preserves the accepted quote, other invoices and customer totals', async () => {
  const api = setup();
  const draft = await api.createQuoteInvoice('customer', 'customer~a');
  const issued = await api.createQuoteInvoice('customer', 'customer~b');
  assert.equal(await api.markCustomerInvoiceIssueAttempt(issued.id), true);
  assert.equal(await api.deleteCustomerInvoiceDraft('customer', issued.id, 'finance'), 'protected');
  assert.equal(await api.deleteCustomerInvoiceDraft('other', draft.id, 'finance'), 'missing');
  assert.equal(await api.deleteCustomerInvoiceDraft('customer', draft.id, 'finance'), 'deleted');
  assert.equal(await api.markCustomerInvoiceIssueAttempt(draft.id), false);
  assert.deepEqual(Array.from(await api.listCustomerInvoices('customer'), item => item.id), ['customer', issued.id]);
  assert.equal(api.leads.get('customer').customerInvoiceTotal, 750);
  assert.equal(api.activity.at(-1).action, 'Invoice draft deleted');
  assert.equal((await api.createQuoteInvoice('customer', 'customer~a')).id, draft.id);
});

test('a manually paid invoice can be corrected and resent, then deleted without losing the quote', async () => {
  const api = setup();
  const invoice = await api.createQuoteInvoice('customer', 'customer~a');
  const other = await api.createQuoteInvoice('customer', 'customer~b');
  const emails = [];
  const overrides = {
    '@/lib/customerInvoices': api,
    '@/lib/adminAuth': { verifyRequestSession: async () => ({ role: 'finance', username: 'finance' }) },
    '@/lib/email': { sendEmail: async email => emails.push(email), isEmailConfigured: () => true, wrapEmailHtml: html => html, getEmailLogoUrl: async () => '' },
    '@/lib/quotePdf': { buildQuotePdfBase64: async () => 'AABB' },
    '@/lib/automations': { invoiceTrackingPixel: () => '' },
  };
  const send = loadTs('app/api/admin/invoice/send/route.ts', overrides);
  const save = loadTs('app/api/admin/invoice/save/route.ts', overrides);
  const input = { id: invoice.id, price: 275, status: 'Paid' };
  assert.equal((await send.POST({ json: async () => input })).status, 200);
  assert.equal((await send.POST({ json: async () => input })).status, 200);
  assert.equal((await api.getInvoiceSubmission(invoice.id)).amountPaid, 275);
  const correction = { ...input, status: 'Unpaid' };
  assert.equal((await save.POST({ json: async () => correction })).status, 200);
  const reopened = await api.getInvoiceSubmission(invoice.id);
  assert.equal(reopened.invoiceStatus, 'Unpaid');
  assert.equal(reopened.paymentReceipt, undefined);
  assert.equal(reopened.amountPaid, undefined);
  assert.equal(reopened.paymentType, undefined);
  assert.equal((await send.POST({ json: async () => correction })).status, 200);
  assert.match(emails.at(-1).html, />UNPAID</);
  assert.equal(await api.deleteCustomerInvoice('customer', invoice.id, 'finance'), 'deleted');
  assert.equal(await api.getInvoiceSubmission(invoice.id), null);
  assert.equal(await api.markCustomerInvoiceIssueAttempt(invoice.id), false);
  assert.equal(api.docs.get(invoice.id).values.invoiceNumber, invoice.invoiceNumber);
  assert.equal((await api.getInvoiceSubmission(other.id)).invoiceAmount, 250);
  assert.equal(api.leads.get('customer').customerInvoiceOutstanding, 250);
  assert.notEqual((await api.createQuoteInvoice('customer', 'customer~a')).id, invoice.id);
});

test('a Melbourne payment time can be corrected without changing the amount, invoice receipt, or lead dates', async () => {
  const api = setup();
  const invoice = await api.createQuoteInvoice('customer', 'customer~a');
  const { recordInvoicePayment, editInvoicePaymentTime } = loadTs('lib/invoicePayments.ts', { './customerInvoices': api, './mongodb': { getDb: async () => api.db } }, { Error });
  const input = { type: 'full', requestId: 'dated-payment-000001', expectedPaidCents: 0, receivedAtLocal: '2026-12-13T01:30' };
  const { item } = await recordInvoicePayment(invoice.id, input, 'finance');
  assert.equal(item.invoicePayments[0].receivedAt, '2026-12-12T14:30:00.000Z');
  assert.equal(item.paymentReceipt.receivedAt, item.invoicePayments[0].receivedAt);
  await editInvoicePaymentTime(invoice.id, input.requestId, '2026-12-14T15:00', 'manager');
  const edited = await api.getInvoiceSubmission(invoice.id);
  assert.equal(edited.invoicePayments[0].receivedAt, '2026-12-14T04:00:00.000Z');
  assert.equal(edited.invoicePayments[0].amountCents, item.invoicePayments[0].amountCents);
  assert.equal(edited.paymentReceipt.receivedAt, item.paymentReceipt.receivedAt);
  assert.equal(api.leads.get('customer').createdAt, '2026-01-01');
  assert.equal((await recordInvoicePayment(invoice.id, input, 'finance')).alreadyRecorded, true);
  await assert.rejects(editInvoicePaymentTime(invoice.id, input.requestId, '2026-10-04T02:30', 'manager'), /valid Melbourne/);
  assert.equal(await api.deleteCustomerInvoiceDraft('customer', invoice.id, 'finance'), 'protected');
  assert.equal(await api.deleteCustomerInvoice('customer', invoice.id, 'finance'), 'protected');
});

test('Team Earnings keeps paid and issued unpaid invoices paired with the right payment dates', () => {
  const { earningsJob } = loadTs('lib/teamEarnings.ts');
  const { customerInvoicesForRegister, earningsRegisterDate } = loadTs('lib/teamEarningsRegister.ts');
  const job = earningsJob({ id: 'customer', status: 'Job Done', createdAt: '2026-12-11T00:00:00Z', jobAt: '2026-12-11T09:00',
    earningsInvoices: [
      { earningsKey: 'draft', invoiceNumber: 'DRAFT', invoiceAmount: 50, invoiceStatus: 'Unpaid' },
      { earningsKey: 'paid', invoiceNumber: 'PAID', invoiceAmount: 100, invoiceStatus: 'Paid', invoicePayments: [{ requestId: 'payment', amountCents: 10000, receivedAt: '2026-12-12T14:30:00.000Z' }] },
      { earningsKey: 'unpaid', invoiceNumber: 'UNPAID', invoiceAmount: 200, invoiceStatus: 'Unpaid', invoiceSentAt: '2026-12-12T00:00:00Z' },
    ],
  }, [], null);
  const visible = customerInvoicesForRegister(job);
  assert.deepEqual(Array.from(visible, ({ item, receipt }) => [item.key, receipt.status]), [['paid', 'paid'], ['unpaid', 'pending']]);
  assert.equal(visible[0].receipt.payments[0].requestId, 'payment');
  assert.equal(earningsRegisterDate(job), '2026-12-13');
  assert.equal(job.scheduledAt, '2026-12-11T09:00');
});

test('receipt, payment status, open tracking and QBO result belong to their invoice only', async () => {
  const api = setup();
  const a = await api.createQuoteInvoice('customer', 'customer~a');
  const b = await api.createQuoteInvoice('customer', 'customer~b');
  await api.updateInvoiceSubmission(a.id, { invoiceStatus: 'Paid', qboInvoiceId: 'qbo-a', invoiceOpenedAt: 'opened-a' });
  const saved = await api.getInvoiceSubmission(a.id);
  assert.equal(saved.paymentReceipt.invoiceNumber, a.invoiceNumber);
  assert.equal(saved.paymentReceipt.total, 275);
  assert.equal(saved.paymentReceipt.number, `RCT-${a.invoiceNumber}`);
  assert.equal((await api.getInvoiceSubmission(b.id)).invoiceStatus, 'Unpaid');
  assert.equal((await api.getInvoiceSubmission(b.id)).qboInvoiceId, undefined);
  assert.equal(api.leads.get('customer').qboInvoiceId, 'old-qbo');
  assert.equal(api.leads.get('customer').customerInvoiceOutstanding, 250);
  await assert.rejects(api.updateInvoiceSubmission(a.id, { invoiceStatus: 'Unpaid' }), /receipt/);
  await api.appendInvoiceActivity(a.id, { time: 'now', actor: 'finance', action: 'Synced' });
  assert.equal(api.activity[0].id, 'customer');
  await api.saveInvoiceCustomerId(a.id, 'shared-qbo-customer');
  assert.equal((await api.getInvoiceSubmission(b.id)).qboCustomerId, 'shared-qbo-customer');
});

test('sending one invoice leaves its sibling unsent instead of copying the parent pending state', async () => {
  const api = setup();
  const a = await api.createQuoteInvoice('customer', 'customer~a');
  const b = await api.createQuoteInvoice('customer', 'customer~b');
  await api.updateInvoiceSubmission(a.id, { invoiceSentAt: '2026-11-20T10:00:00.000Z' });
  const sent = await api.getInvoiceSubmission(a.id);
  const unsent = await api.getInvoiceSubmission(b.id);
  assert.equal(sent.status, 'Payment Pending');
  assert.equal(unsent.status, 'Job Done');
  assert.equal(sent.invoiceSentAt, '2026-11-20T10:00:00.000Z');
  assert.equal(unsent.invoiceSentAt, undefined);
  assert.equal(api.leads.get('customer').status, 'Payment Pending');
});

test('quote snapshots and amounts are preserved after a source quote changes; legacy invoice is reused', async () => {
  const api = setup();
  const a = await api.createQuoteInvoice('customer', 'customer~a');
  api.quotes[0].values.quoteItems[0].price = 999;
  const again = await api.createQuoteInvoice('customer', 'customer~a');
  assert.equal(again.invoiceAmount, a.invoiceAmount);
  assert.equal(api.docs.get(a.id).sourceQuoteSnapshot.quoteItems[0].price, 100);
  api.leads.get('customer').quoteReference = 'customer~b';
  assert.equal((await api.createQuoteInvoice('customer', 'customer~b')).invoiceNumber, 'INV-1111');
});

test('quote-linked commercial fields cannot be changed, while payment and bank details can', async () => {
  const api = setup(); const a = await api.createQuoteInvoice('customer', 'customer~a');
  const { invoiceChanges } = loadTs('lib/invoiceDraft.ts', {}, { Error });
  assert.throws(() => invoiceChanges(a, { price: 999, gst: 10 }), /locked/);
  assert.throws(() => invoiceChanges(a, { price: 275, gst: 0 }), /locked/);
  const change = invoiceChanges(a, { price: 275, gst: 10, status: 'Paid', bankName: 'ANZ' });
  assert.equal(change.invoiceStatus, 'Paid');
  assert.equal(change.invoiceDraft.lines.length, 2);
});

test('many small quoted lines allocate rounding without negative amounts or drifting totals', async () => {
  const api = setup();
  api.quotes[0].values.quoteTaxMode = 'inclusive';
  api.quotes[0].values.quoteItems = Array.from({ length: 200 }, () => ({ price: 0.005, qty: 1 }));
  const invoice = await api.createQuoteInvoice('customer', 'customer~a');
  assert.equal(invoice.invoiceAmount, 1);
  assert.ok(invoice.invoiceDraft.lines.every(line => line.amount >= 0));
  assert.equal(invoice.invoiceDraft.lines.reduce((sum, line) => sum + Math.round(line.amount * 100), 0), 100);
});

test('PDF, email, QuickBooks and receipt endpoints operate on the selected invoice reference', async () => {
  const api = setup();
  const a = await api.createQuoteInvoice('customer', 'customer~a');
  const b = await api.createQuoteInvoice('customer', 'customer~b');
  const pdfs = [], emails = [], pushes = [];
  const overrides = {
    '@/lib/customerInvoices': api,
    '@/lib/adminAuth': { verifyRequestSession: async () => ({ role: 'manager', username: 'manager' }) },
    '@/lib/quotePdf': { buildQuotePdfBase64: async input => { pdfs.push(input); return Buffer.from('pdf').toString('base64'); } },
    '@/lib/email': { isEmailConfigured: () => true, sendEmail: async input => emails.push(input), getEmailLogoUrl: async () => '', wrapEmailHtml: html => html },
    '@/lib/automations': { invoiceTrackingPixel: id => `tracking:${id}` },
    '@/lib/quickbooks': { isQboConfigured: () => false },
  };
  const pdfRoute = loadTs('app/api/admin/invoice/pdf/[id]/route.ts', overrides);
  const sendRoute = loadTs('app/api/admin/invoice/send/route.ts', overrides);
  for (const invoice of [a, b]) {
    assert.equal((await pdfRoute.GET({ nextUrl: new URL('https://example.com/pdf') }, { params: Promise.resolve({ id: invoice.id }) })).status, 200);
    const response = await sendRoute.POST({ json: async () => ({ id: invoice.id, price: invoice.invoiceAmount, gst: invoice.invoiceDraft.gst, status: 'Unpaid' }) });
    assert.equal(response.status, 200);
    const sent = await response.json();
    assert.equal(sent.item.status, 'Payment Pending');
    assert.equal(sent.customer.id, 'customer');
    assert.equal(sent.customer.status, 'Payment Pending');
  }
  assert.equal(pdfs[0].quoteNumber, a.invoiceNumber);
  assert.equal(pdfs[2].quoteNumber, b.invoiceNumber);
  assert.equal(pdfs[0].total, 275); assert.equal(pdfs[2].total, 250);
  assert.equal(pdfs[0].items.length, 1);
  assert.equal(pdfs[0].items[0].description, '');
  assert.equal(pdfs[0].items[0].price, 275);
  assert.doesNotMatch(emails[0].html, /Scope a|Quantity:|Source quote:|quote Q-a/);
  assert.match(emails[0].html, new RegExp(`tracking:${a.id}`));
  assert.match(emails[1].html, new RegExp(`tracking:${b.id}`));
  const sync = loadTs('lib/quickbooksInvoiceSync.ts', {
    './customerInvoices': api,
    './quickbooks': { isQboConfigured: () => true, pushInvoiceToQbo: async input => { pushes.push(input); await input.onCustomerResolved('shared-customer'); return `qbo-${input.documentReference}`; } },
  }, { Error });
  await sync.syncInvoiceToQuickbooks(await api.getInvoiceSubmission(a.id), 'manager');
  await sync.syncInvoiceToQuickbooks(await api.getInvoiceSubmission(b.id), 'manager');
  assert.equal(pushes[0].documentReference, a.id);
  assert.equal(pushes[1].documentReference, b.id);
  assert.equal(pushes[1].customerId, 'shared-customer');
  assert.equal(pushes[0].items.length, 1);
  assert.equal(pushes[0].items[0].amount, 275);
  assert.doesNotMatch(pushes[0].items[0].description, /Scope a|Quantity:/);
  assert.notEqual((await api.getInvoiceSubmission(a.id)).qboInvoiceId, (await api.getInvoiceSubmission(b.id)).qboInvoiceId);
  const saveRoute = loadTs('app/api/admin/invoice/save/route.ts', overrides);
  const paid = await saveRoute.POST({ json: async () => ({ id: a.id, price: 275, gst: 10, status: 'Paid' }) });
  assert.equal(paid.status, 200);
  assert.equal((await paid.json()).customer.status, 'Payment Pending', 'other invoices remain unpaid');
  const receiptRoute = loadTs('app/api/admin/invoice/receipt/route.ts', overrides);
  const response = await receiptRoute.GET({ nextUrl: new URL(`https://example.com/receipt?id=${encodeURIComponent(a.id)}`) });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).receipt.invoiceNumber, a.invoiceNumber);
  assert.equal((await api.getInvoiceSubmission(b.id)).invoiceStatus, 'Unpaid');
  assert.equal(api.leads.get('customer').invoiceNumber, 'OLD-1');
});

test('invoice creation endpoint requires finance access and rejects an unaccepted quote', async () => {
  const api = setup(); let role = null;
  const route = loadTs('app/api/admin/invoice/customer/[id]/route.ts', {
    '@/lib/customerInvoices': api,
    '@/lib/customerQuotes': { listCustomerQuotes: async () => api.quotes },
    '@/lib/adminAuth': { verifyRequestSession: async () => role ? { role } : null },
  }, { Error });
  const ctx = { params: Promise.resolve({ id: 'customer' }) };
  const req = quoteId => ({ json: async () => ({ quoteId }) });
  assert.equal((await route.POST(req('customer~a'), ctx)).status, 401);
  role = 'technician'; assert.equal((await route.POST(req('customer~a'), ctx)).status, 403);
  role = 'finance'; assert.equal((await route.POST(req('customer~draft'), ctx)).status, 400);
  assert.equal((await route.POST(req('customer~a'), ctx)).status, 200);
  assert.equal(api.docs.size, 1);
});

test('legacy job automation does not send an extra unlinked invoice for multiple quotes', async () => {
  let sends = 0, writes = 0; const activities = [];
  const { autoSendInvoice } = loadTs('lib/automations.ts', {
    '@/lib/submissions': { getSubmission: async () => ({ hasCustomerQuotes: true, quoteAmount: 100, email: 'sam@example.com' }), updateSubmission: async () => writes++, appendActivity: async (_id, entry) => activities.push(entry) },
    '@/lib/email': { sendEmail: async () => sends++, isEmailConfigured: () => true },
    '@/lib/sms': { sendSms: async () => sends++ },
    '@/lib/quotePdf': {},
  });
  await autoSendInvoice('customer');
  assert.equal(sends, 0); assert.equal(writes, 0);
  assert.equal(activities[0].action, 'Invoice requires quote selection');
});


test('existing verbose invoice descriptions are displayed minimally without changing source details or money', async () => {
  const api = setup();
  const invoice = await api.createQuoteInvoice('customer', 'customer~a');
  const stored = api.docs.get(invoice.id);
  stored.values.invoiceDraft.description = 'Source quote: Q-a\nFull bathroom scope\nQuantity: 2 — $220.00';
  const reopened = await api.getInvoiceSubmission(invoice.id);
  assert.equal(reopened.invoiceDraft.description, '');
  assert.equal(reopened.invoiceAmount, 275);
  assert.equal(reopened.invoiceNumber, invoice.invoiceNumber);
  assert.equal(stored.sourceQuoteSnapshot.quoteItems.length, 2);
  assert.equal(reopened.invoiceDraft.lines.length, 2);
  assert.match(stored.values.invoiceDraft.description, /Full bathroom scope/);
});

test('delivery endpoint returns per-invoice timestamps without loading quotes or leaking commercial data', async () => {
  const api = setup();
  const a = await api.createQuoteInvoice('customer', 'customer~a');
  const b = await api.createQuoteInvoice('customer', 'customer~b');
  await api.updateInvoiceSubmission(a.id, { invoiceSentAt: 'sent-a', invoiceOpenedAt: 'opened-a' });
  await api.updateInvoiceSubmission(b.id, { invoiceSentAt: 'sent-b' });
  const route = loadTs('app/api/admin/invoice/customer/[id]/route.ts', {
    '@/lib/customerInvoices': api,
    '@/lib/customerQuotes': { listCustomerQuotes: async () => { throw new Error('Delivery status must not load or create quotes'); } },
    '@/lib/adminAuth': { verifyRequestSession: async () => ({ role: 'finance' }) },
  });
  const response = await route.GET({ nextUrl: new URL('https://example.com/customer?delivery=1') }, { params: Promise.resolve({ id: 'customer' }) });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.invoices.find(invoice => invoice.id === a.id).invoiceOpenedAt, 'opened-a');
  assert.equal(body.invoices.find(invoice => invoice.id === b.id).invoiceOpenedAt, undefined);
  assert.equal(body.invoices.find(invoice => invoice.id === b.id).invoiceSentAt, 'sent-b');
  assert.equal(body.invoices[0].invoiceAmount, undefined);
  assert.equal(body.quotes, undefined);
});

test('email-open tracking writes the selected invoice, leaving other invoices unopened', async () => {
  const api = setup();
  const a = await api.createQuoteInvoice('customer', 'customer~a');
  const b = await api.createQuoteInvoice('customer', 'customer~b');
  await api.updateInvoiceSubmission(a.id, { invoiceSentAt: 'original-send' });
  const alerts = [];
  const route = loadTs('app/api/track/invoice/[id]/route.ts', {
    '@/lib/customerInvoices': api,
    '@/lib/email': { sendInternalAlert: async input => alerts.push(input) },
  });
  assert.equal((await route.GET({}, { params: Promise.resolve({ id: a.id }) })).status, 200);
  assert.equal((await api.getInvoiceSubmission(a.id)).invoiceSentAt, 'original-send');
  assert.ok((await api.getInvoiceSubmission(a.id)).invoiceOpenedAt);
  assert.equal((await api.getInvoiceSubmission(b.id)).invoiceOpenedAt, undefined);
  assert.equal(api.leads.get('customer').invoiceOpenedAt, 'old-open');
  await route.GET({}, { params: Promise.resolve({ id: a.id }) });
  assert.equal(alerts.length, 1); assert.equal(alerts[0].leadId, 'customer');
});

test('full and partial invoice payments accumulate once, preserve other invoices, and settle the customer only when all are paid', async () => {
  const api = setup();
  const a = await api.createQuoteInvoice('customer', 'customer~a'), b = await api.createQuoteInvoice('customer', 'customer~b');
  const { recordInvoicePayment } = loadTs('lib/invoicePayments.ts', { './customerInvoices': api, './mongodb': { getDb: async () => api.db } }, { Error });
  const partial = { type: 'partial', amount: 100, expectedPaidCents: 0, requestId: 'partial-request-00001' };
  await recordInvoicePayment(a.id, partial, 'finance');
  assert.equal((await api.getInvoiceSubmission(a.id)).amountPaid, 100);
  assert.equal((await api.getInvoiceSubmission(a.id)).invoiceStatus, 'Partially Paid');
  assert.equal(api.leads.get('customer').customerInvoiceOutstanding, 425);
  await recordInvoicePayment(a.id, partial, 'finance');
  assert.equal((await api.getInvoiceSubmission(a.id)).amountPaid, 100, 'retry cannot receive the payment twice');
  assert.equal((await api.getInvoiceSubmission(a.id)).invoicePayments.length, 1);
  await assert.rejects(recordInvoicePayment(a.id, { ...partial, amount: 50 }, 'finance'), /different details/);
  await assert.rejects(recordInvoicePayment(a.id, { ...partial, requestId: 'partial-request-00002', expectedPaidCents: 10000, amount: 200 }, 'finance'), /outstanding balance/);
  await assert.rejects(recordInvoicePayment(a.id, { ...partial, requestId: 'partial-request-00002', expectedPaidCents: 10000, amount: 1.234 }, 'finance'), /two decimal/);
  await recordInvoicePayment(a.id, { type: 'full', expectedPaidCents: 10000, requestId: 'full-request-0000001' }, 'finance');
  const paid = await api.getInvoiceSubmission(a.id);
  assert.equal(paid.amountPaid, 275); assert.equal(paid.paymentReceipt.total, 275);
  assert.equal(paid.invoicePayments[1].amountCents, 17500, 'full records only the unpaid remainder');
  assert.equal((await api.getInvoiceSubmission(b.id)).amountPaid, undefined);
  assert.equal(api.leads.get('customer').status, 'Payment Pending');
  await recordInvoicePayment(b.id, { type: 'partial', amount: 250, expectedPaidCents: 0, requestId: 'partial-settle-000001' }, 'finance');
  assert.equal(api.leads.get('customer').customerInvoiceOutstanding, 0);
  assert.equal(api.leads.get('customer').status, 'Payment Received');
});

test('concurrent invoice payment submissions cannot overpay or overwrite one another', async () => {
  const api = setup(); const a = await api.createQuoteInvoice('customer', 'customer~a');
  const { recordInvoicePayment } = loadTs('lib/invoicePayments.ts', { './customerInvoices': api, './mongodb': { getDb: async () => api.db } }, { Error });
  const results = await Promise.allSettled([1, 2].map(i => recordInvoicePayment(a.id, { type: 'partial', amount: 200, expectedPaidCents: 0, requestId: `concurrent-request-00${i}` }, 'finance')));
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
  assert.equal((await api.getInvoiceSubmission(a.id)).amountPaid, 200);
  assert.equal((await api.getInvoiceSubmission(a.id)).invoicePayments.length, 1);
});

test('multiple-invoice extra work saves, reopens and emails once without altering the source quote or another invoice', async () => {
  const api = setup(); const a = await api.createQuoteInvoice('customer', 'customer~a'), b = await api.createQuoteInvoice('customer', 'customer~b');
  const pdfs = [], emails = [];
  const overrides = {
    '@/lib/customerInvoices': api,
    '@/lib/adminAuth': { verifyRequestSession: async () => ({ role: 'finance', username: 'finance' }) },
    '@/lib/quotePdf': { buildQuotePdfBase64: async input => { pdfs.push(input); return Buffer.from('pdf').toString('base64'); } },
    '@/lib/email': { isEmailConfigured: () => true, sendEmail: async input => emails.push(input), getEmailLogoUrl: async () => '', wrapEmailHtml: html => html },
    '@/lib/automations': { invoiceTrackingPixel: id => `tracking:${id}` }, '@/lib/quickbooks': { isQboConfigured: () => false },
  };
  const input = { id: a.id, price: 375, extraCharge: 100, extraWork: 'Additional silicone work', gst: 10, status: 'Unpaid' };
  const save = loadTs('app/api/admin/invoice/save/route.ts', overrides);
  assert.equal((await save.POST({ json: async () => input })).status, 200);
  const reopened = await api.getInvoiceSubmission(a.id);
  assert.equal(reopened.invoiceDraft.basePrice, 275); assert.equal(reopened.invoiceDraft.extraCharge, 100); assert.equal(reopened.invoiceAmount, 375);
  assert.equal((await api.createQuoteInvoice('customer', 'customer~a')).invoiceNumber, a.invoiceNumber);
  const send = loadTs('app/api/admin/invoice/send/route.ts', overrides);
  assert.equal((await send.POST({ json: async () => input })).status, 200);
  assert.equal(pdfs[0].total, 375); assert.equal(pdfs[0].items[0].price, 275); assert.equal(pdfs[0].items[1].price, 100);
  assert.match(emails[0].html, /Additional silicone work/);
  assert.equal((await api.getInvoiceSubmission(b.id)).invoiceAmount, 250);
  assert.equal(api.docs.get(a.id).sourceQuoteSnapshot.quoteItems[0].price, 100);
  assert.equal((await api.getInvoiceSubmission(a.id)).invoiceAmount, 375);
  const revised = { ...input, price: 475, extraCharge: 200, extraWork: 'Revised extra work' };
  assert.equal((await save.POST({ json: async () => revised })).status, 200);
  assert.equal((await send.POST({ json: async () => revised })).status, 200);
  assert.equal(pdfs[1].total, 475);
  assert.equal(pdfs[1].items[1].price, 200);
  assert.match(emails[1].html, /Revised extra work/);
  assert.equal((await api.getInvoiceSubmission(a.id)).invoiceDraft.basePrice, 275);
  assert.equal((await api.getInvoiceSubmission(b.id)).invoiceAmount, 250);
  assert.equal(api.leads.get('customer').status, 'Payment Pending');
});

test('receiving an outstanding invoice payment does not reopen a cancelled customer', async () => {
  const api = setup(); const invoice = await api.createQuoteInvoice('customer', 'customer~a');
  api.leads.get('customer').status = 'Cancelled';
  const { recordInvoicePayment } = loadTs('lib/invoicePayments.ts', { './customerInvoices': api, './mongodb': { getDb: async () => api.db } }, { Error });
  await recordInvoicePayment(invoice.id, { type: 'full', expectedPaidCents: 0, requestId: 'cancelled-pay-00000001' }, 'finance');
  assert.equal((await api.getInvoiceSubmission(invoice.id)).invoiceStatus, 'Paid');
  assert.equal(api.leads.get('customer').status, 'Cancelled');
});

test('invoice delivery advances the customer, resends preserve payment progress, and all settled invoices advance to received', async () => {
  const api = setup();
  const a = await api.createQuoteInvoice('customer', 'customer~a');
  const b = await api.createQuoteInvoice('customer', 'customer~b');
  assert.equal((await api.getInvoiceSubmission(a.id)).status, 'Job Done', 'unsent invoices are drafts');
  await api.updateInvoiceSubmission(a.id, { invoiceSentAt: 'sent' });
  assert.equal(api.leads.get('customer').status, 'Payment Pending');
  await api.updateInvoiceSubmission(a.id, { invoiceStatus: 'Paid' });
  assert.equal(api.leads.get('customer').status, 'Payment Pending');
  await api.updateInvoiceSubmission(b.id, { invoiceSentAt: 'sent-b' });
  assert.equal(api.leads.get('customer').status, 'Payment Pending');
  await api.updateInvoiceSubmission(b.id, { invoiceStatus: 'Paid' });
  assert.equal(api.leads.get('customer').status, 'Payment Received');
  await api.updateInvoiceSubmission(a.id, { invoiceSentAt: 'resent' });
  assert.equal(api.leads.get('customer').status, 'Payment Received');
  for (const status of ['Warranty Sent', 'Completed', 'Cancelled', 'Lost']) {
    api.leads.get('customer').status = status;
    await api.updateInvoiceSubmission(a.id, { invoiceSentAt: 'resent-again' });
    assert.equal(api.leads.get('customer').status, status);
  }
});

test('legacy invoice delivery advances the same customer pipeline without changing paid or closed stages', async () => {
  const api = setup();
  const lead = api.leads.get('customer');
  delete lead.paymentReceipt; delete lead.paymentType; delete lead.amountPaid;
  lead.invoiceStatus = 'Unpaid';
  await api.updateInvoiceSubmission('customer', { invoiceSentAt: 'sent' });
  assert.equal(lead.status, 'Payment Pending');
  await api.updateInvoiceSubmission('customer', { invoiceStatus: 'Paid' });
  assert.equal(lead.status, 'Payment Received');
  lead.status = 'Completed';
  await api.updateInvoiceSubmission('customer', { invoiceSentAt: 'resent' });
  assert.equal(lead.status, 'Completed');
});

test('existing GX invoices resolve to the job number in both list and selected-invoice views', async () => {
  const api = setup();
  const invoice = await api.createQuoteInvoice('customer', 'customer~a');
  api.docs.get(invoice.id).values.invoiceNumber = 'GX-I-26-0099';
  assert.equal((await api.getInvoiceSubmission(invoice.id)).invoiceNumber, 'INV-1111');
  assert.equal((await api.listCustomerInvoices('customer')).find(item => item.id === invoice.id).invoiceNumber, 'INV-1111');
});

test('paid quote invoice extra-work wording saves, reopens and resends with its original receipt and total', async () => {
  const api = setup();
  const invoice = await api.createQuoteInvoice('customer', 'customer~a');
  await api.updateInvoiceSubmission(invoice.id, { invoiceStatus: 'Paid', invoiceSentAt: 'sent', qboInvoiceId: 'synced-invoice' });
  const before = await api.getInvoiceSubmission(invoice.id);
  const emails = [], pdfs = [];
  const overrides = {
    '@/lib/customerInvoices': api,
    '@/lib/adminAuth': { verifyRequestSession: async () => ({ role: 'finance', username: 'finance' }) },
    '@/lib/quotePdf': { buildQuotePdfBase64: async input => { pdfs.push(input); return Buffer.from('pdf').toString('base64'); } },
    '@/lib/email': { isEmailConfigured: () => true, sendEmail: async input => emails.push(input), getEmailLogoUrl: async () => '', wrapEmailHtml: html => html },
    '@/lib/automations': { invoiceTrackingPixel: () => '' }, '@/lib/quickbooks': { isQboConfigured: () => false },
  };
  const input = { id: invoice.id, price: 275, status: 'Paid', extraWork: 'Extra silicone work completed at no charge' };
  const save = loadTs('app/api/admin/invoice/save/route.ts', overrides);
  assert.equal((await save.POST({ json: async () => input })).status, 200);
  const reopened = await api.getInvoiceSubmission(invoice.id);
  assert.equal(reopened.invoiceDraft.extraWork, input.extraWork);
  assert.equal(reopened.invoiceAmount, 275);
  assert.equal(reopened.invoiceStatus, 'Paid');
  assert.deepEqual(reopened.paymentReceipt, before.paymentReceipt);
  assert.deepEqual(reopened.invoiceDraft.lines, before.invoiceDraft.lines);
  const send = loadTs('app/api/admin/invoice/send/route.ts', overrides);
  assert.equal((await send.POST({ json: async () => input })).status, 200);
  assert.match(emails[0].html, /Extra silicone work completed at no charge/);
  assert.equal(pdfs[0].items[1].description, input.extraWork);
  assert.equal(pdfs[0].total, 275);
  assert.deepEqual((await api.getInvoiceSubmission(invoice.id)).paymentReceipt, before.paymentReceipt);
});

test('extra charges on a paid invoice create a collectible balance and preserve the original receipt', async () => {
  const api = setup();
  const a = await api.createQuoteInvoice('customer', 'customer~a');
  const b = await api.createQuoteInvoice('customer', 'customer~b');
  const { recordInvoicePayment } = loadTs('lib/invoicePayments.ts', { './customerInvoices': api, './mongodb': { getDb: async () => api.db } }, { Error });
  const { invoiceBalance } = loadTs('lib/invoiceBalance.ts');
  const { invoiceChanges } = loadTs('lib/invoiceDraft.ts');
  const settled = (await recordInvoicePayment(a.id, { type: 'full', expectedPaidCents: 0, requestId: 'original-full-000001' }, 'finance')).item;
  const receipt = structuredClone(settled.paymentReceipt);
  const save = loadTs('app/api/admin/invoice/save/route.ts', {
    '@/lib/customerInvoices': api, '@/lib/adminAuth': { verifyRequestSession: async () => ({ role: 'finance' }) },
  });
  const input = { id: a.id, price: 375, extraCharge: 100, extraWork: 'Additional silicone work', status: 'Paid' };
  assert.equal((await save.POST({ json: async () => input })).status, 200);
  let invoice = await api.getInvoiceSubmission(a.id);
  assert.equal(invoice.invoiceAmount, 375);
  assert.equal(invoice.amountPaid, 275);
  assert.equal(invoice.invoiceStatus, 'Partially Paid');
  assert.equal(invoice.status, 'Payment Pending');
  assert.equal(invoice.paymentType, 'partial');
  assert.deepEqual(invoice.paymentReceipt, receipt);
  assert.equal(invoiceBalance(invoice).remainingCents, 10000);
  assert.equal(api.leads.get('customer').customerInvoiceOutstanding, 350);
  assert.equal(api.leads.get('customer').status, 'Payment Pending');
  assert.equal((await api.getInvoiceSubmission(b.id)).invoiceAmount, 250);
  assert.equal(api.docs.get(a.id).sourceQuoteSnapshot.quoteItems[0].price, 100);
  assert.equal((await save.POST({ json: async () => input })).status, 200, 'resaving must not reset the payment');
  assert.equal((await api.getInvoiceSubmission(a.id)).amountPaid, 275);
  assert.throws(() => invoiceChanges(invoice, { price: 250, extraCharge: 0 }), /locked|less than/);
  await recordInvoicePayment(a.id, { type: 'partial', amount: 40, expectedPaidCents: 27500, requestId: 'additional-part-00001' }, 'finance');
  invoice = await api.getInvoiceSubmission(a.id);
  assert.equal(invoiceBalance(invoice).remainingCents, 6000);
  assert.deepEqual(invoice.paymentReceipt, receipt);
  invoice = (await recordInvoicePayment(a.id, { type: 'full', expectedPaidCents: 31500, requestId: 'additional-full-00001' }, 'finance')).item;
  assert.equal(invoice.amountPaid, 375);
  assert.equal(invoice.invoiceStatus, 'Paid');
  assert.equal(invoiceBalance(invoice).remainingCents, 0);
  assert.deepEqual(invoice.paymentReceipt, receipt);
});
