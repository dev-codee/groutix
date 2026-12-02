import assert from "node:assert/strict";
import test from "node:test";
import { loadTs } from "./test-ts-loader.mjs";

function harness(ok = true, beforeResponse = async () => {}) {
  const states = [], requests = [], saved = [], updated = [];
  let cursor = 0;
  const react = {
    useState: initial => { const i = cursor++; if (!(i in states)) states[i] = initial; return [states[i], value => { states[i] = value; }]; },
    useRef: initial => { const i = cursor++; if (!(i in states)) states[i] = { current: initial }; return states[i]; },
  };
  const { BookingStatusControl } = loadTs("components/admin/BookingStatusControl.tsx", {
    react, "@/components/admin/AdminPageContext": { useAdminPageCtx: () => ({ upsertLead: lead => updated.push(lead) }) },
  }, { fetch: async (url, options) => {
    requests.push({ url, ...options });
    await beforeResponse();
    return { ok, json: async () => ok ? { item: { id: "lead" } } : { error: "Booking has changed" } };
  } });
  function render() {
    cursor = 0; const nodes = [];
    const visit = node => {
      if (Array.isArray(node)) return node.forEach(visit);
      if (!node || typeof node !== "object") return;
      if (node.type?.name === "InspectionCompletionButtons") return visit(node.type(node.props));
      nodes.push(node);
      visit(node.props?.children);
    };
    visit(BookingStatusControl({ leadId: "lead", compact: true,
      booking: { bookingId: "selected-inspection", type: "inspection", date: "2026-10-21", time: "10:00", status: "Inspection Booked" },
      onSaved: status => saved.push(status) }));
    return nodes;
  }
  const button = (nodes, label) => nodes.find(node => node.type === "button" && node.props.children.join("") === `Complete ${label}`);
  return { render, button, requests, saved, updated };
}

test("compact status control confirms the selected visit before reporting completion to the route", async () => {
  const h = harness();
  const nodes = h.render();
  assert.equal(nodes.some(node => node.type === "dialog" || (node.type === "option" && node.props.value === "Inspection Completed")), false);
  h.button(nodes, "Online").props.onClick();
  await new Promise(setImmediate);
  assert.deepEqual(h.saved, ["Inspection Completed"]);
  assert.deepEqual(h.updated, [{ id: "lead" }]);
  assert.equal(h.requests.length, 1);
  assert.equal(h.requests[0].url, "/api/admin/submissions/lead/bookings");
  const body = JSON.parse(h.requests[0].body);
  assert.equal(body.bookingId, "selected-inspection");
  assert.equal(body.start, "2026-10-21T10:00");
  assert.equal(body.status, "Inspection Completed");
  assert.equal(body.inspectionCompletionMethod, "online");
  assert.equal(body.bookingNotifications, undefined);
});

test("onsite completion saves directly and the second button is disabled while saving", async () => {
  let finish;
  const h = harness(true, () => new Promise(resolve => { finish = resolve; }));
  const nodes = h.render();
  h.button(nodes, "Onsite").props.onClick();
  h.button(nodes, "Online").props.onClick();
  assert.equal(h.requests.length, 1);
  assert.equal(JSON.parse(h.requests[0].body).inspectionCompletionMethod, "onsite");
  assert.equal(h.button(h.render(), "Online").props.disabled, true);
  finish();
  await new Promise(setImmediate);
  assert.deepEqual(h.saved, ["Inspection Completed"]);
});

test("a rejected status change does not remove a visit or replace the customer's records", async () => {
  const h = harness(false);
  h.button(h.render(), "Online").props.onClick();
  await new Promise(setImmediate);
  assert.deepEqual(h.saved, []);
  assert.deepEqual(h.updated, []);
  assert.ok(h.render().some(node => node.props?.role === "alert"));
});
