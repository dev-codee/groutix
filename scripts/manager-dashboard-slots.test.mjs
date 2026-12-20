import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadTs } from "./test-ts-loader.mjs";

const { DEFAULT_BOOKING_RULES } = loadTs("lib/bookingRules.ts");
const scheduling = loadTs("lib/scheduling.ts");

function renderDashboard(rules, expanded) {
  let stateCalls = 0;
  const { ManagerDashboard } = loadTs("components/admin/ManagerDashboard.tsx", {
    react: {
      ...React,
      useState(initial) {
        stateCalls++;
        return React.useState(stateCalls === 3 ? (expanded ?? initial) : initial);
      },
    },
    "@/components/admin/AdminPageContext": {
      useAdminPageCtx: () => ({
        role: "manager",
        globalSearch: "",
        assignableTechnicians: [{ id: "tech", name: "Alex", active: true }],
        scopedLeads: [{
          id: "lead", name: "Booked customer", status: "Job Booked", technicianId: "tech",
          jobAt: "2026-12-20T10:00", jobEndAt: "2026-12-20T11:00",
        }],
      }),
    },
    "@/components/admin/ManagerNotesCard": { ManagerNotesCard: () => null },
    "@/components/admin/views/LeadsView": { LeadsView: () => null },
    "@/lib/useBookingRules": { useBookingRules: () => rules },
    "@/lib/scheduling": { ...scheduling, melbourneYmd: () => "2026-12-20" },
  });
  return renderToStaticMarkup(React.createElement(ManagerDashboard));
}

test("the manager dashboard starts with the availability grid collapsed", () => {
  const html = renderDashboard(DEFAULT_BOOKING_RULES);
  assert.match(html, /aria-expanded="false"[^>]*>Show Available Slots/);
  assert.doesNotMatch(html, /<table/);
});

test("open roster keeps its dates, available slots and booked slots after both customer schedules close", () => {
  const closedRules = structuredClone(DEFAULT_BOOKING_RULES);
  for (const type of ["inspection", "job"]) {
    closedRules[type].days.forEach(day => { day.open = false; });
    closedRules[type].changeovers = [];
  }

  for (const rules of [DEFAULT_BOOKING_RULES, closedRules]) {
    const html = renderDashboard(rules, true);
    assert.match(html, /aria-expanded="true"[^>]*>Hide Available Slots/);
    const grid = html.slice(html.indexOf("<table"));
    assert.match(grid, /Sun<\/div>.*20 Dec/);
    assert.match(grid, /bg-\[#4ade80\][^>]*title="Alex[^"]*Available/);
    assert.match(grid, /bg-\[#fb7185\][^>]*title="Alex[^"]*Booked customer/);
  }
});
