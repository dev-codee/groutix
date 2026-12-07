import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { loadTs } from "./test-ts-loader.mjs";

const require = createRequire(import.meta.url);
let mapProps;
const load = (relativePath, overrides = {}, globals = {}) => {
  const source = readFileSync(new URL(relativePath, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const moduleRecord = { exports: {} };
  vm.runInNewContext(compiled, {
    ...globals,
    module: moduleRecord,
    exports: moduleRecord.exports,
    require: (name) => overrides[name] || (name.startsWith("@/") ? loadTs(`${name.slice(2)}.${name.startsWith("@/lib/") ? "ts" : "tsx"}`) : require(name)),
  });
  return moduleRecord.exports;
};
const scheduling = load("../lib/unassignedLeads.ts");
const calendarDependencies = {
  "@/components/admin/BookingMapPlanner": { BookingMapPlanner: function BookingMapPlanner() { return null; } },
  "@/components/admin/AutoPlanRouteButton": loadTs("components/admin/AutoPlanRouteButton.tsx"),
  "@/components/admin/BookingTimingEditor": loadTs("components/admin/BookingTimingEditor.tsx"),
  "@/lib/bookingSpan": loadTs("lib/bookingSpan.ts"),
  "@/components/admin/modals/DispatchBookingModal": { DispatchBookingModal: function DispatchBookingModal() { return null; } },
  "@/lib/leadBookings": loadTs("lib/leadBookings.ts"),
  "@/lib/staffBookingRules": loadTs("lib/staffBookingRules.ts"),
  "@/components/admin/modals/EditBookingModal": { EditBookingModal: function EditBookingModal() { return null; } },
  "@/lib/useTechnicians": { useTechnicians: () => ({ technicians: [{ id: "tech", name: "Technician", active: true }] }) },
  "@/lib/bookingCapacity": loadTs("lib/bookingCapacity.ts"),
  "@/lib/bookingDuration": loadTs("lib/bookingDuration.ts"),
  "@/lib/scheduling": loadTs("lib/scheduling.ts"),
  "@/lib/unassignedLeads": scheduling,
  "@/lib/scheduleDays": load("../lib/scheduleDays.ts"),
  "@/lib/scheduleRoutes": loadTs("lib/scheduleRoutes.ts"),
  "@/lib/scheduleDrag": loadTs("lib/scheduleDrag.ts"),
  "@/lib/bookingRules": loadTs("lib/bookingRules.ts"),
  "@/lib/useBookingRules": { useBookingRules: () => loadTs("lib/bookingRules.ts").DEFAULT_BOOKING_RULES },
  "@/components/admin/DispatchMap": {
    DispatchMap: (props) => { mapProps = props; return React.createElement("div", { "data-testid": "planning-map" }); },
  },
};
const { ScheduleCalendarView } = load("../components/admin/ScheduleCalendarView.tsx", calendarDependencies);
const unassignedLeads = [
  { lead: { id: "other", name: "Other Customer", status: "New", address: "10 Main Street", createdAt: "2026-10-07" }, type: "inspection" },
  { lead: { id: "chosen", name: "Chosen Customer", status: "Quote Sent", address: "20 Main Street", createdAt: "2026-10-07" }, type: "job" },
  { lead: { id: "no-address", name: "Address Needed", status: "Contacted", createdAt: "2026-10-07" }, type: "inspection" },
];
const render = (initialBooking) => renderToStaticMarkup(React.createElement(ScheduleCalendarView, {
  initialBooking, unassignedLeads, leads: unassignedLeads.map(({ lead }) => lead), onOpenLead: () => {},
}));

test("opening an unassigned lead highlights it and displays the planning map without a booking dialog", () => {
  const html = render({ leadId: "chosen", type: "job", date: "2026-10-08" });
  assert.doesNotMatch(html, /role="dialog"/);
  assert.match(html, /Selected for planning/);
  assert.match(html, /Selected for job/);
  assert.match(html, /Book this lead/);
  assert.match(html, /Other Customer/);
  assert.match(html, /Address Needed/);
  assert.equal(mapProps.selectedLeadId, "chosen");
  assert.deepEqual(Array.from(mapProps.items, (item) => item.lead.id), ["other", "chosen"]);
  assert.ok(mapProps.items.every((item) => item.unassigned));
});

test("opening the calendar normally lists unassigned leads without selecting one or opening a form", () => {
  const html = render();
  assert.doesNotMatch(html, /role="dialog"|Selected for planning|Book this lead/);
  assert.match(html, /Unassigned leads/);
  assert.equal(mapProps.selectedLeadId, null);
  assert.equal(mapProps.items.length, 2);
  assert.match(html, /Add next day/);
  assert.doesNotMatch(html, />Bookings<\/p>/);
  assert.match(html, /data-testid="schedule-day-stack"/);
  assert.doesNotMatch(html, /aria-label="Calendar view"|grid-auto-flow:column/);
});

// Drive the actual component's event handlers with deterministic hook state and
// mocked network boundaries, including the confirmation/cancellation lifecycle.
function interactiveCalendar(appointmentsOverride, extraProps = {}) {
  const scopes = new Map();
  let scope = "calendar";
  let cursor = 0;
  const cell = (initial) => {
    const values = scopes.get(scope) || [];
    scopes.set(scope, values);
    const index = cursor++;
    if (!(index in values)) values[index] = typeof initial === "function" ? initial() : initial;
    return [values[index], (next) => { values[index] = typeof next === "function" ? next(values[index]) : next; }];
  };
  const hooks = { ...React, useState: cell, useRef: (value) => cell({ current: value })[0], useMemo: (fn) => fn(), useCallback: (fn) => fn, useEffect: () => {} };
  const requests = [];
  const appointments = appointmentsOverride || [
    { leadId: "a", type: "inspection", date: "2099-10-08", time: "09:00", name: "Booked A", address: "10 Main Street" },
    { leadId: "b", type: "inspection", date: "2099-10-08", time: "10:00", name: "Booked B", address: "20 Main Street" },
  ];
  const { ScheduleCalendarView: Component } = load("../components/admin/ScheduleCalendarView.tsx", { ...calendarDependencies, react: hooks }, {
    window: { confirm: () => true },
    fetch: async (url, options) => {
      requests.push({ url, ...options });
      return { ok: true, json: async () => ({ appointments, routeOrders: {}, technicians: [{ id: "tech", name: "Technician", active: true }] }) };
    },
  });
  const props = { initialBooking: { leadId: "chosen", type: "job", date: "2099-10-08" }, unassignedLeads, leads: unassignedLeads.map(({ lead }) => lead), onOpenLead: () => {}, ...extraProps };
  const render = (element) => {
    scope = element ? element.type.name : "calendar";
    cursor = 0;
    return element ? element.type(element.props) : Component(props);
  };
  const all = (element) => {
    if (!element || typeof element !== "object") return [];
    return [element, ...React.Children.toArray(element.props?.children).flatMap(all)];
  };
  const find = (root, predicate) => all(root).find(predicate);
  const event = () => ({ preventDefault() {}, stopPropagation() {}, dataTransfer: { setData() {} } });
  const initialize = async () => {
    find(render(), (el) => el.props?.title === "Refresh").props.onClick();
    await new Promise(setImmediate);
    return render();
  };
  return { render, find, event, initialize, requests };
}

test("Route map lead buttons show each early stage or all three without changing scheduled stops", async () => {
  const opened = [];
  const ui = interactiveCalendar([
    { leadId: "visit-i", type: "inspection", date: "2099-10-08", time: "09:00", address: "1 Main Street" },
    { leadId: "visit-j", type: "job", date: "2099-10-08", time: "10:00", address: "2 Main Street" },
  ], {
    routeLeads: [
      { id: "new", status: "New Lead", address: "3 Main Street" },
      { id: "waiting", status: "Waiting for Info", city: "Coburg" },
      { id: "contacted", status: "Contacted", address: "4 Main Street", inspectorId: "assigned" },
      { id: "quote", status: "Quote Pending", address: "5 Main Street" },
      { id: "no-location", status: "Contacted", address: " " },
    ],
    onOpenLead: id => opened.push(id),
  });
  await ui.initialize();
  const panel = root => ui.find(root, el => el.type?.name === "RouteMapPanel");
  const timeline = root => ui.find(root, el => el.type?.name === "RouteTimeline").props.entries;
  const initialTimeline = Array.from(timeline(ui.render()), entry => entry.id);
  const choose = label => {
    const controls = ui.find(ui.render(panel(ui.render())), el => el.props?.filterControls).props.filterControls;
    ui.find(controls, el => el.type === "button" && el.props.children.includes(label)).props.onClick();
    return ui.render();
  };
  for (const [label, ids] of [
    ["New", ["new"]], ["Waiting for Info", ["waiting"]], ["Contacted", ["contacted"]],
    ["All leads", ["new", "waiting", "contacted"]],
    ["Inspections", ["visit-i", "other"]], ["Jobs", ["visit-j", "chosen"]],
    ["Both", ["visit-i", "visit-j", "other", "chosen"]],
  ]) {
    const root = choose(label);
    assert.deepEqual(Array.from(panel(root).props.mapItems, item => item.lead.id), ids, label);
    assert.deepEqual(Array.from(timeline(root), entry => entry.id), initialTimeline);
  }
  panel(choose("Contacted")).props.onSelectLead("contacted");
  assert.deepEqual(opened, ["contacted"]);
  assert.ok(ui.requests.every(request => !request.method || request.method === "GET"));
});

test("adding a day stacks the next date, and hiding unassigned removes their list and map pins", async () => {
  const ui = interactiveCalendar();
  let root = await ui.initialize();
  ui.find(root, (el) => el.type === "button" && el.props.children?.includes?.("Add next day")).props.onClick();
  root = ui.render();
  assert.ok(ui.find(root, (el) => el.props?.["data-schedule-date"] === "2099-10-09"));
  assert.ok(ui.find(root, (el) => el.props?.["data-testid"] === "schedule-day-stack"));
  ui.find(root, (el) => el.type === "button" && el.props.children?.includes?.(" unassigned leads (")).props.onClick();
  root = ui.render();
  assert.equal(ui.find(root, (el) => el.props?.selectedLeadId === "chosen"), undefined);
  const map = ui.find(root, (el) => el.type?.name === "RouteMapPanel");
  assert.ok(map.props.mapItems.every((item) => !item.unassigned));
});

test("an unassigned drop can be cancelled without a write, and saves only after confirmation", async () => {
  const ui = interactiveCalendar();
  let root = await ui.initialize();
  const lead = ui.find(root, (el) => el.type === "button" && el.props.draggable && el.props["aria-pressed"]);
  lead.props.onDragStart(ui.event());
  ui.find(root, (el) => el.props?.["data-schedule-date"]).props.onDrop(ui.event());
  let dialog = ui.find(ui.render(), (el) => el.type?.name === "AddBookingDialog");
  assert.equal(ui.requests.filter((req) => req.method === "PATCH").length, 0);
  dialog.props.onClose();
  assert.equal(ui.find(ui.render(), (el) => el.type?.name === "AddBookingDialog"), undefined);
  root = ui.render();
  ui.find(root, (el) => el.type === "button" && el.props.draggable && el.props["aria-pressed"]).props.onDragStart(ui.event());
  ui.find(root, (el) => el.props?.["data-schedule-date"]).props.onDrop(ui.event());
  dialog = ui.find(ui.render(), (el) => el.type?.name === "AddBookingDialog");
  const shared = ui.render(dialog);
  assert.equal(shared.type.name, "DispatchBookingModal");
  assert.equal(shared.props.initialLeadId, "chosen");
  assert.equal(shared.props.initialType, "job");
  shared.props.onBooked("2099-10-08");
  assert.equal(ui.find(ui.render(), el => el.type?.name === "AddBookingDialog"), undefined);
});

test("cross-day booking drops wait for confirmation and same-day reordering waits for confirmation", async () => {
  const ui = interactiveCalendar();
  let root = await ui.initialize();
  ui.find(root, (el) => el.type === "button" && el.props.children?.includes?.("Add next day")).props.onClick();
  root = ui.render();
  let list = ui.find(root, (el) => el.type?.name === "JobListPanel");
  const firstId = list.props.entries[0].id;
  const secondId = list.props.entries[1].id;
  list.props.onDragStart(ui.event(), { kind: "booking", id: firstId });
  ui.find(root, (el) => el.props?.["data-schedule-date"] === "2099-10-09").props.onDrop(ui.event());
  let dialog = ui.find(ui.render(), (el) => el.type?.name === "RescheduleDialog");
  assert.equal(dialog.props.modal.newDate, "2099-10-09");
  assert.equal(ui.requests.filter((req) => req.method === "PATCH").length, 0);
  dialog.props.onClose();
  root = ui.render();
  list = ui.find(root, (el) => el.type?.name === "JobListPanel");
  list.props.onDragStart(ui.event(), { kind: "booking", id: firstId });
  list.props.onDropBooking(ui.event(), "2099-10-08", secondId);
  root = ui.render();
  assert.equal(ui.find(root, (el) => el.type?.name === "JobListPanel").props.entries[0].id, firstId);
  ui.find(root, (el) => el.type === "button" && el.props.children === "Cancel").props.onClick();
  root = ui.render();
  list = ui.find(root, (el) => el.type?.name === "JobListPanel");
  list.props.onDragStart(ui.event(), { kind: "booking", id: firstId });
  list.props.onDropBooking(ui.event(), "2099-10-08", secondId);
  root = ui.render();
  ui.find(root, (el) => el.type === "button" && el.props.children === "Confirm order").props.onClick();
  root = ui.render();
  assert.equal(ui.find(root, (el) => el.type?.name === "JobListPanel").props.entries[0].id, secondId);
  assert.equal(ui.requests.filter((req) => req.method === "PATCH").length, 0);
  list = ui.find(root, (el) => el.type?.name === "JobListPanel");
  list.props.onDragStart(ui.event(), { kind: "booking", id: firstId });
  ui.find(root, (el) => el.props?.["data-schedule-date"] === "2099-10-09").props.onDrop(ui.event());
  dialog = ui.find(ui.render(), (el) => el.type?.name === "RescheduleDialog");
  dialog.props.onNotificationChange("notifyEmail", false);
  dialog = ui.find(ui.render(), (el) => el.type?.name === "RescheduleDialog");
  await dialog.props.onSave("2099-10-09", "11:00");
  const writes = ui.requests.filter((req) => req.method === "PATCH");
  assert.equal(writes.length, 1);
  const body = JSON.parse(writes[0].body);
  assert.equal(body.inspectionAt, "2099-10-09T11:00:00");
  assert.deepEqual(body.bookingNotifications, { email: false, sms: true });
});


test("the three-dot button opens the shared booking popup without saving", async () => {
  const ui = interactiveCalendar();
  let root = await ui.initialize();
  const list = ui.find(root, el => el.type?.name === "JobListPanel");
  const listRoot = ui.render(list);
  ui.find(listRoot, el => el.type === "button" && el.props?.["aria-label"] === "Edit booking for Booked A").props.onClick(ui.event());
  const editor = ui.find(ui.render(), el => el.type?.name === "EditBookingModal");
  assert.equal(editor.props.type, "inspection");
  assert.equal(editor.props.initialDate, "2099-10-08");
  assert.equal(ui.requests.filter(request => request.method === "PATCH").length, 0);
  editor.props.onClose();
  assert.ok(!ui.find(ui.render(), el => el.type?.name === "EditBookingModal"));
});


test("calendar day cards and selected booking retain completion badges from slots", async () => {
  const ui = interactiveCalendar([
    { bookingId: "done-inspection", leadId: "a", type: "inspection", date: "2099-10-08", time: "09:00", name: "Inspected Customer", status: "Inspection Completed" },
    { bookingId: "done-job", leadId: "b", type: "job", date: "2099-10-08", time: "10:00", name: "Repaired Customer", status: "Job Done" },
    { bookingId: "pending-job", leadId: "b", type: "job", date: "2099-10-08", time: "12:00", name: "Return Visit", status: "Job Booked" },
  ]);
  let root = await ui.initialize();
  const day = ui.find(root, el => el.type?.name === "JobListPanel");
  assert.ok(day);
  const html = renderToStaticMarkup(ui.render(day));
  assert.match(html, /Inspection completed/);
  assert.match(html, /Job completed/);
  assert.equal((html.match(/Job completed/g) || []).length, 1);
  const timeline = ui.find(root, el => el.type?.name === "RouteTimeline");
  assert.match(renderToStaticMarkup(ui.render(timeline)), /Job completed/);
  day.props.onSelect(day.props.entries[0].id);
  root = ui.render();
  const selected = ui.find(root, el => el.type?.name === "SelectedBookingSidebar");
  assert.ok(selected);
  assert.match(renderToStaticMarkup(ui.render(selected)), /Inspection completed/);
});

test("View Photos opens the selected booking's lead gallery from the calendar", async () => {
  const opened = [];
  const lead = { id: "b", name: "Booked B", status: "Inspection Booked", createdAt: "2099-10-01", photosCount: 3 };
  const ui = interactiveCalendar(undefined, { leads: [lead], onOpenPhotos: photoLead => opened.push(photoLead.id) });
  const initial = await ui.initialize();
  const day = ui.find(initial, el => el.type?.name === "JobListPanel");
  for (const entry of day.props.entries) {
    day.props.onSelect(entry.id);
    const selected = ui.find(ui.render(), el => el.type?.name === "SelectedBookingSidebar");
    const sidebar = ui.render(selected);
    assert.match(renderToStaticMarkup(sidebar), entry.leadId === lead.id ? /View Photos \(3\)/ : /View Photos/);
    ui.find(sidebar, el => el.type === "button" && el.props.onClick === selected.props.onViewPhotos).props.onClick();
  }
  assert.deepEqual(opened, ["a", "b"]);
});
