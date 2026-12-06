import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadTs } from "./test-ts-loader.mjs";

const { getInboxThreads, getLeadConversation } = loadTs("lib/customerInbox.ts");
const lead = {
  id: "lead-1", status: "New", createdAt: "2026-10-01T10:00:00Z", name: "Test Customer",
  messages: [
    { id: "new", from: "customer", channel: "email", text: "Please check the balcony", subject: "Repair enquiry", time: "2026-10-10T12:00:00Z", read: false },
    { id: "old", from: "groutix", channel: "email", text: "Inspection confirmed", time: "2026-10-09T12:00:00Z" },
    { id: "sms", from: "customer", channel: "sms", text: "SMS only", time: "2026-10-10T13:00:00Z", read: false },
  ],
};

test("opening and reading a conversation keeps it in Inbox and All Mail", () => {
  const readLead = { ...lead, messages: lead.messages.map(message => ({ ...message, read: true })) };
  assert.equal(getInboxThreads([readLead], "inbox", "email").length, 1);
  assert.equal(getInboxThreads([readLead], "all", "email").length, 1);
  assert.equal(getInboxThreads([readLead], "unread", "email").length, 0);
  assert.equal(getInboxThreads([readLead], "sent", "email").length, 1);
});

test("emails and SMS can be viewed independently with channel-specific unread counts", () => {
  const email = getInboxThreads([lead], "inbox", "email")[0];
  assert.equal(email.latest.id, "new");
  assert.equal(email.unreadCount, 1);
  assert.equal(email.messageCount, 1);
  assert.equal(getInboxThreads([lead], "inbox", "sms")[0].latest.id, "sms");
});

test("deleted-lead messages are excluded from every Conversation Inbox folder", () => {
  const deleted = { ...lead, deletedAt: "2026-10-09T10:00:00Z" };
  for (const folder of ["inbox", "unread", "sent", "all"]) {
    assert.equal(getInboxThreads([deleted], folder, "all").length, 0);
  }
  const { deletedAt, ...restored } = deleted;
  assert.equal(getInboxThreads([restored], "inbox", "email").length, 1);
});

test("deleted-lead read markers only update the recycle bin with manager access", async () => {
  const collections = [];
  let role = "intake";
  const { PATCH } = loadTs("app/api/admin/lead/[id]/messages/route.ts", {
    "@/lib/adminAuth": { verifyRequestSession: async () => ({ role }) },
    "@/lib/mongodb": { getDb: async () => ({ collection: name => {
      collections.push(name);
      return { findOne: async () => ({}), updateOne: async (_query, change) => {
        assert.equal(change.$set["messages.$[message].read"], true);
      } };
    } }) },
  });
  const request = { json: async () => ({ readIds: ["new"], deletedLead: true }) };
  const context = { params: Promise.resolve({ id: "507f1f77bcf86cd799439011" }) };
  assert.equal((await PATCH(request, context)).status, 403);
  assert.equal(collections.length, 0);
  role = "manager";
  assert.equal((await PATCH(request, context)).status, 200);
  assert.deepEqual(collections, ["recycle_bin"]);
});

test("Recycle Bin can locate a notified lead and returns unread IDs without conversation bodies", async () => {
  const id = "507f1f77bcf86cd799439011";
  const { ObjectId } = await import("mongodb");
  const queries = [];
  const cursor = {
    sort() { return this; }, skip() { return this; }, limit() { return this; },
    async toArray() {
      return [{ _id: new ObjectId(id), createdAt: new Date(lead.createdAt), status: "New", deletedAt: new Date(lead.createdAt),
        messages: [...lead.messages, { ...lead.messages[0], id: "initial", initial: true }, { ...lead.messages[0], id: "removed", deletedAt: lead.createdAt }] }];
    },
  };
  const { listRecycleBin, getDeletedLeadUnreadCount } = loadTs("lib/submissions.ts", {
    "@/lib/mongodb": { getDb: async () => ({ collection: name => {
      assert.equal(name, "recycle_bin");
      return { find(filter, options) { queries.push([filter, options]); return cursor; }, countDocuments: async () => 1 };
    } }) },
  });
  const { items } = await listRecycleBin({ id, unread: true });
  assert.equal(queries[0][0]._id.toString(), id);
  assert.equal(queries[0][0].messages.$elemMatch.read, false);
  assert.equal(queries[0][1].projection["messages.text"], undefined);
  assert.deepEqual(Array.from(items[0].unreadReplyIds), ["new", "sms"]);
  assert.equal(items[0].messages, undefined);
  assert.equal(await getDeletedLeadUnreadCount(), 1);
});

test("sent email can be copied in full or as displayed body text, with a manual fallback", async () => {
  const written = [];
  let blocked = false;
  let hookIndex;
  const hooks = [];
  const { MailMessageActions } = loadTs("components/admin/MailMessageActions.tsx", {
    react: {
      useState(initial) {
        const slot = hookIndex++;
        if (!(slot in hooks)) hooks[slot] = initial;
        return [hooks[slot], value => { hooks[slot] = value; }];
      },
    },
  }, {
    document: { getElementById: id => id === "sent-body" ? { innerText: "First line\nSecond line" } : null },
    navigator: { clipboard: { async writeText(value) {
      if (blocked) throw new Error("Clipboard blocked");
      written.push(value);
    } } },
  });
  const message = { ...lead.messages[1], subject: "Inspection confirmed", text: "**First line**\nSecond line" };
  const render = (value = message, bodyId = "sent-body") => {
    hookIndex = 0;
    return MailMessageActions({ leadId: lead.id, message: value, bodyId, onUpdated() {} });
  };
  const children = tree => tree.props.children.filter(Boolean);
  const copy = children(render()).find(child => child.props.children === "Copy email");
  assert.ok(copy);
  await copy.props.onClick();
  assert.deepEqual(written, ["Subject: Inspection confirmed\n\n**First line**\nSecond line"]);
  assert.ok(children(render()).some(child => child.props.children === "Email copied"));

  const copyText = children(render()).find(child => child.props.children === "Copy text");
  assert.ok(copyText);
  await copyText.props.onClick();
  assert.equal(written[1], "First line\nSecond line");
  assert.ok(children(render()).some(child => child.props.children === "Text copied"));

  blocked = true;
  await copyText.props.onClick();
  const fallback = children(render()).find(child => child.type === "label");
  assert.equal(children(fallback).find(child => child.type === "textarea").props.value, written[1]);
  assert.ok(!children(render(lead.messages[0])).some(child => ["Copy email", "Copy text"].includes(child.props.children)));
  assert.ok(!children(render(message, "")).some(child => child.props.children === "Copy text"));
});

test("messages display oldest first and new replies append at the bottom without mutating stored order", () => {
  assert.equal(getLeadConversation(lead).map(message => message.id).join(","), "old,new,sms");
  assert.equal(lead.messages[0].id, "new");
});

test("mailbox searches message subjects and bodies and orders newest conversations first", () => {
  assert.equal(getInboxThreads([lead], "inbox", "email", "balcony").length, 1);
  assert.equal(getInboxThreads([lead], "inbox", "email", "repair enquiry").length, 1);
  assert.equal(getInboxThreads([lead], "inbox", "email", "no match").length, 0);
  const earlier = { ...lead, id: "earlier", messages: [lead.messages[1]] };
  assert.equal(getInboxThreads([earlier, lead], "all", "email")[0].lead.id, "lead-1");
});

test("internal notes are excluded from customer mailbox folders", () => {
  const internal = { ...lead, messages: [{ ...lead.messages[0], channel: "internal" }] };
  assert.equal(getInboxThreads([internal], "all", "all").length, 0);
});

test("generated lead enquiries and website submissions are not received emails", () => {
  const enquiry = { ...lead, messages: [], service: "Shower Regrouting", notes: "Please call me", source: "Website" };
  const sentOnly = { ...enquiry, id: "sent-only", messages: [lead.messages[1]] };
  for (const folder of ["inbox", "unread", "sent", "all"]) {
    assert.equal(getInboxThreads([enquiry], folder, "email").length, 0);
  }
  assert.equal(getInboxThreads([sentOnly], "inbox", "email").length, 0);
  assert.equal(getInboxThreads([sentOnly], "all", "email").length, 1);
  assert.equal(getInboxThreads([sentOnly], "sent", "email")[0].latest.id, "old");
  assert.equal(getLeadConversation(enquiry)[0].initial, true);
});

test("folder previews, counts, search and sorting use messages from that folder", () => {
  const outgoing = { ...lead.messages[1], id: "outgoing", subject: "Outgoing-only subject", time: "2026-10-12T12:00:00Z" };
  const mixed = { ...lead, messages: [...lead.messages, outgoing] };
  const inbox = getInboxThreads([mixed], "inbox", "email")[0];
  assert.equal(inbox.latest.id, "new");
  assert.equal(inbox.messageCount, 1);
  const sent = getInboxThreads([mixed], "sent", "email")[0];
  assert.equal(sent.latest.id, "outgoing");
  assert.equal(sent.messageCount, 2);
  assert.equal(sent.unreadCount, 0);
  assert.equal(getInboxThreads([mixed], "all", "email")[0].messageCount, 3);
  assert.equal(getInboxThreads([mixed], "inbox", "email", "Outgoing-only subject").length, 0);
  assert.equal(getInboxThreads([mixed], "sent", "email", "Outgoing-only subject").length, 1);
  const newerReceived = { ...lead, id: "newer-received", messages: [{ ...lead.messages[0], time: "2026-10-11T12:00:00Z" }] };
  assert.equal(getInboxThreads([mixed, newerReceived], "inbox", "email")[0].lead.id, "newer-received");
});

test("legacy emails remain visible while saved initial enquiries and SMS stay out of Email", () => {
  const legacy = { ...lead.messages[0], id: "legacy", channel: undefined };
  const initial = { ...lead.messages[0], id: "initial", channel: undefined, initial: true };
  const storedEnquiry = { ...lead.messages[0], id: "lead-message", channel: "lead" };
  const example = { ...lead, messages: [legacy, initial, storedEnquiry, lead.messages[2]] };
  assert.equal(getInboxThreads([example], "inbox", "email")[0].messageCount, 1);
  assert.equal(getInboxThreads([example], "all", "email")[0].latest.id, "legacy");
  assert.equal(getInboxThreads([example], "all", "all")[0].messageCount, 2);
});

test("Intake and Manager inboxes show the same assigned and unassigned conversations", () => {
  const scopedLeads = [
    { ...lead, id: "assigned", name: "Assigned customer", assigned: "Another Staff Member" },
    { ...lead, id: "unassigned", name: "Unassigned customer", assigned: "Unassigned" },
    { ...lead, id: "blank", name: "Customer awaiting assignment", assigned: "" },
  ];
  function render(role) {
    const { InboxView } = loadTs("components/admin/views/InboxView.tsx", {
      "@/components/admin/AdminPageContext": {
        useAdminPageCtx: () => ({ role, username: "current.user", scopedLeads, globalSearch: "" }),
      },
      "@/components/admin/MailMessageActions": { MailMessageActions: () => null },
    });
    return renderToStaticMarkup(createElement(InboxView));
  }
  const intake = render("intake");
  for (const { name } of scopedLeads) assert.ok(intake.includes(name), name);
  assert.equal(intake, render("manager"));
});

test("deleted emails disappear from conversation, folders, search and unread counts", () => {
  const deleted = { ...lead, messages: lead.messages.map(message => message.channel === "email" ? { ...message, deletedAt: "2026-11-17T10:00:00Z" } : message) };
  assert.equal(getLeadConversation(deleted).length, 1);
  for (const folder of ["inbox", "unread", "sent", "all"]) assert.equal(getInboxThreads([deleted], folder, "email").length, 0);
  assert.equal(getInboxThreads([deleted], "all", "sms").length, 1);
});
