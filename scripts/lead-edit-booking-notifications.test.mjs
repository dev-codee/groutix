import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { loadTs } from "./test-ts-loader.mjs";

const { leadEditChanges } = loadTs("lib/leadEdit.ts");
const { inspectionStatusChange, inspectionCompletedLabel } = loadTs("lib/inspectionCompletion.ts");
const source = fs.readFileSync("app/admin/page.tsx", "utf8");
const tree = ts.createSourceFile("page.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let handler;
function visit(node) {
  if (ts.isFunctionDeclaration(node) && node.name?.text === "handleSaveLead") handler = node.getText(tree);
  ts.forEachChild(node, visit);
}
visit(tree);
const compiled = ts.transpileModule(`${handler}\nmodule.exports = handleSaveLead;`, {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
}).outputText;

async function save(original, changes, response = {}) {
  const state = { leads: [original], closed: false, toast: null, request: null };
  const module = { exports: {} };
  vm.runInNewContext(compiled, {
    module, editingLead: { ...original, ...changes }, leadEditChanges,
    leadReadVersion: { current: 0 }, publishCrmChange() {}, role: "manager",
    setStatusFilter() {}, statusFilterAfterChange: value => value,
    statusAfterBooking: () => "Job Booked",
    fetch: async (_url, options) => {
      state.request = JSON.parse(options.body);
      return { ok: response.ok !== false, json: async () => response };
    },
    setLeads: update => { state.leads = update(state.leads); },
    setLeadModalOpen: open => { state.closed = !open; },
    setEtaToast: toast => { state.toast = toast; },
    setTimeout() {},
  });
  state.error = await module.exports({ preventDefault() {} }, original);
  return state;
}

const lead = { id: "lead-1", name: "Sam", status: "Won" };
test("Edit Lead saves the selected inspection method directly, including a method-only edit", async () => {
  const original = { ...lead, status: "Inspection Booked" };
  for (const method of ["onsite", "online"]) {
    const state = await save(original, inspectionStatusChange(inspectionCompletedLabel(method)));
    assert.equal(state.request.status, "Inspection Completed");
    assert.equal(state.request.inspectionCompletionMethod, method);
    assert.equal(state.leads[0].inspectionCompletionMethod, method);
  }
  const completed = { ...lead, status: "Inspection Completed", inspectionCompletionMethod: "onsite" };
  const changedMethod = await save(completed, inspectionStatusChange(inspectionCompletedLabel("online")));
  assert.equal(changedMethod.request.expectedStatus, "Inspection Completed");
  assert.equal(changedMethod.request.inspectionCompletionMethod, "online");
  const unchanged = await save(completed, { notes: "Updated notes" });
  assert.equal(unchanged.request.inspectionCompletionMethod, undefined);
});

test("Edit Lead uses the server's booked status instead of a stale local New status", async () => {
  const original = { id: "lead-1", name: "Sam", status: "Inspection Booked", inspectionAt: "2026-10-20T09:00" };
  const item = { ...original, inspectionAt: "2026-10-21T09:00" };
  const state = await save(original, { status: "New", inspectionAt: item.inspectionAt }, { item });
  assert.equal(state.leads[0].status, "Inspection Booked");
  assert.equal(state.leads[0].inspectionAt, item.inspectionAt);
});

test("dashboard status saves retain the current view, filter and page", async () => {
  let updateHandler;
  const find = node => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === "updateLeadField") updateHandler = node.getText(tree);
    ts.forEachChild(node, find);
  };
  find(tree);
  const compiled = ts.transpileModule(`${updateHandler}\nmodule.exports = updateLeadField;`, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  }).outputText;
  for (const [view, from, requested, saved] of [
    ["leads", "Inspection Booked", "New", "Inspection Booked"],
    ["leads", "Inspection Completed", "Waiting for Info", "Waiting for Info"],
    ["completed", "Inspection Completed", "Waiting for Info", "Waiting for Info"],
    ["jobs", "Job Booked", "Job In Progress", "Job In Progress"],
  ]) {
    const module = { exports: {} };
    const original = { id: "lead-1", name: "Sam", status: from, inspectionAt: "2026-10-20T09:00" };
    const item = { ...original, status: saved, inspectionAt: "2026-10-21T09:00" };
    let visible = [original];
    let filter = from;
    let currentView = view;
    let page = 2;
    vm.runInNewContext(compiled, {
      module, quoteModalOpen: false, leads: visible, role: "manager", statusFilter: filter, currentView, page,
      leadReadVersion: { current: 0 }, statusFilterAfterChange: value => value,
      saveLeadChanges: async () => ({ ok: true, item }),
      setLeads: update => { visible = update(visible); },
      matchesQuoteStatusFilter: (lead, value) => lead.status === value,
      findJobsGroupForStatus: (_role, status) => ({ statuses: [status] }),
      setStatusFilter: value => { filter = typeof value === "function" ? value(filter) : value; },
      navigateTo: value => { currentView = value; },
      setCurrentView: value => { currentView = value; },
      setPage: value => { page = value; },
    });
    assert.equal(await module.exports(original.id, { status: requested, inspectionAt: item.inspectionAt }), true);
    assert.equal(visible[0].status, saved);
    assert.equal(visible[0].inspectionAt, item.inspectionAt);
    assert.equal(filter, from, `${from} to ${saved} keeps the selected filter`);
    assert.equal(currentView, view);
    assert.equal(page, 2);
  }
});
test("Edit Lead opts in to confirmation when saving the first job date", async () => {
  const state = await save(lead, { jobAt: "2026-10-20T09:00" });
  assert.equal(state.request.bookingNotifications, true);
  assert.equal(state.request.jobAt, "2026-10-20T09:00");
  assert.equal(state.closed, true);
  assert.match(state.toast.msg, /confirmations sent/);
  assert.equal(state.leads[0].bookingNotifications, undefined);
});

test("notes, inspection dates, clearing and rescheduling do not request new job confirmations", async () => {
  for (const [original, changes] of [
    [lead, { notes: "Call first" }],
    [lead, { inspectionAt: "2026-10-20T09:00" }],
    [{ ...lead, jobAt: "2026-10-20T09:00" }, { jobAt: "" }],
    [{ ...lead, jobAt: "2026-10-20T09:00" }, { jobAt: "2026-10-21T10:00" }],
    [{ ...lead, jobAt: "2026-10-20T09:00" }, { notes: "Call first" }],
  ]) {
    const state = await save(original, changes);
    assert.equal(state.request.bookingNotifications, undefined);
    assert.equal(state.toast, null);
  }
});

test("a saved booking displays notification failures without asking staff to save again", async () => {
  const state = await save(lead, { jobAt: "2026-10-20T09:00" }, { notificationWarnings: ["Confirmation email failed."] });
  assert.equal(state.closed, true);
  assert.match(state.toast.msg, /Job booked.*email failed/);
});

test("a rejected booking keeps the form open and never claims confirmation was sent", async () => {
  const state = await save(lead, { jobAt: "2026-10-20T09:00" }, { ok: false, error: "Slot taken" });
  assert.equal(state.error, "Slot taken");
  assert.equal(state.closed, false);
  assert.equal(state.toast, null);
});


test("Edit Lead rescheduling does not generate an automatic status change", async () => {
  for (const type of ["inspection", "job"]) {
    const original = { id: "lead-1", name: "Sam", status: "Job In Progress", [`${type}At`]: "2026-10-20T09:00" };
    const state = await save(original, { [`${type}At`]: "2026-10-21T10:00" });
    assert.equal(Object.hasOwn(state.request, "status"), false);
    assert.equal(state.leads[0].status, original.status);
  }
});
