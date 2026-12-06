import assert from "node:assert/strict";
import test from "node:test";
import { loadTs } from "./test-ts-loader.mjs";

function fixture(enabled, basePath) {
  const sent = [];
  const email = loadTs("lib/email.ts", {
    nodemailer: { createTransport: () => ({ sendMail: async message => sent.push(message) }) },
  }, { process: { env: {
    SMTP_USER: "info@example.test", SMTP_PASS: "fixture-only",
    ADMIN_BASE_PATH: basePath,
    ...(enabled === undefined ? {} : { CRM_EMAIL_ALERTS_ENABLED: enabled }),
  } } });
  return { email, sent };
}

test("internal alerts are disabled by default while customer emails still send", async () => {
  for (const enabled of [undefined, "false"]) {
    const { email, sent } = fixture(enabled);
    await email.sendReplyNotification({ leadName: "Customer", leadEmail: "customer@example.test" });
    await email.sendInternalAlert({ title: "Booking updated", lines: ["Updated in the CRM"] });
    assert.equal(sent.length, 0);
    await email.sendEmail({ toEmail: "customer@example.test", subject: "Your reply", html: "<p>Hello</p>" });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, "customer@example.test");
  }
});

test("internal alerts require explicit opt-in", async () => {
  const { email, sent } = fixture("true");
  await email.sendReplyNotification({ leadEmail: "customer@example.test" });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "info@example.test");
});

test("the same reply alert opens the matched deleted lead in the Recycle Bin", async () => {
  const { email, sent } = fixture("true", "/staff");
  await email.sendReplyNotification({ leadId: "deleted-job", deletedLead: true, channel: "sms", snippet: "Please call me" });
  assert.equal(sent.length, 1);
  assert.match(sent[0].html, /replied by SMS/);
  assert.match(sent[0].html, /staff\?view=recyclebin&amp;lead=deleted-job/);
  assert.match(sent[0].html, /Open lead in Recycle Bin/);
});

test("the deleted-lead notification keeps its target through sign-in", async () => {
  const { middleware } = loadTs("middleware.ts", {
    "next/server": { NextResponse: { redirect: url => url } },
    "@/lib/adminAuth": { getAdminBasePath: () => "/staff", verifySession: async () => null, SESSION_COOKIE: "admin" },
  });
  const target = new URL("https://example.test/staff?view=recyclebin&lead=deleted-job");
  const login = await middleware({ nextUrl: { pathname: target.pathname, search: target.search, clone: () => new URL(target) }, cookies: { get: () => undefined } });
  assert.equal(login.pathname, "/staff/login");
  assert.equal(login.searchParams.get("next"), "/staff?view=recyclebin&lead=deleted-job");
});
