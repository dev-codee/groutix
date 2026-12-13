import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { getDb } from "@/lib/mongodb";
import { type CustomerMessage, type SubmissionDoc } from "@/lib/submissions";
import { sendReplyNotification, getNotifyRecipients } from "@/lib/email";
import { uploadBufferToCloudinary, isCloudinaryConfigured } from "@/lib/cloudinary";
import { stripQuotedReply } from "@/lib/emailClean";
import { needsPdfRecovery } from "@/lib/pdfAttachment";
import { getLeadBrand, type LeadBrand } from "@/lib/leadBrand";
import type { Filter } from "mongodb";

type SyncState = { key: string; uidValidity: string; lastUid: number };
export type EmailSyncResult = { error?: string; syncedCount: number; hasMore?: boolean; step?: string };
let activeSync: Promise<EmailSyncResult> | null = null;

// Reading a reply on a phone must not prevent it from reaching the dashboard.
// Retain the existing entry point, but use a durable UID cursor, not Seen flags.
export function syncUnreadEmails(): Promise<EmailSyncResult> {
  if (activeSync) return activeSync;
  const mailboxes: LeadBrand[] = [];
  if (process.env.SMTP_USER && process.env.SMTP_PASS) mailboxes.push("groutix");
  if (process.env.GROUTNCAULK_SMTP_USER && process.env.GROUTNCAULK_SMTP_PASS) mailboxes.push("groutncaulk");
  if (!mailboxes.length) return Promise.resolve({ error: "not_configured", syncedCount: 0 });
  activeSync = Promise.all(mailboxes.map(syncEmails)).then(results => {
    const failure = results.find(result => result.error);
    return {
      syncedCount: results.reduce((total, result) => total + result.syncedCount, 0),
      hasMore: results.some(result => result.hasMore),
      ...(failure ? { error: failure.error, step: failure.step } : {}),
    };
  }).finally(() => { activeSync = null; });
  return activeSync;
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function bounded<T>(operation: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([operation, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Email sync operation timed out")), Math.max(1, timeoutMs));
    })]);
  } finally { if (timer) clearTimeout(timer); }
}

async function syncEmails(brand: LeadBrand): Promise<EmailSyncResult> {
  const groutCaulk = brand === "groutncaulk";
  const user = (groutCaulk ? process.env.GROUTNCAULK_SMTP_USER : process.env.SMTP_USER) || "";
  const pass = (groutCaulk ? process.env.GROUTNCAULK_SMTP_PASS : process.env.SMTP_PASS) || "";
  if (!user || !pass) return { error: "not_configured", syncedCount: 0 };

  const client = new ImapFlow({
    host: groutCaulk ? process.env.GROUTNCAULK_IMAP_HOST || "mail.spacemail.com" : process.env.IMAP_HOST || "imap.gmail.com",
    port: 993, secure: true,
    auth: { user, pass }, logger: false, connectionTimeout: 10000, socketTimeout: 15000,
  });
  let step = "connecting";
  let syncedCount = 0;
  let timedOut = false;
  const deadline = Date.now() + 45000;
  // Cancel pending IMAP work instead of leaving a timed-out Promise.race writing
  // messages in the background after the request has returned.
  const timer = setTimeout(() => { timedOut = true; client.close(); }, 50000);

  try {
    await client.connect();
    step = "selecting_mailbox";
    const mailboxes = await client.list();
    const mailbox = mailboxes.find(box => box.specialUse === "\\All")?.path || "INBOX";
    const lock = await client.getMailboxLock(mailbox, { readOnly: true });
    try {
      const db = await getDb();
      const col = db.collection<SubmissionDoc>("submissions");
      const bin = db.collection<SubmissionDoc>("recycle_bin");
      const states = db.collection<SyncState>("email_sync_state");
      // Recheck recent mail once to pick up replies skipped for deleted leads.
      const key = `${user.toLowerCase()}:${mailbox}`;
      const cursorKey = `${key}:deleted-leads-v1`;
      const uidValidity = client.mailbox ? String(client.mailbox.uidValidity) : "";
      const state = await states.findOne({ key: cursorKey, uidValidity });
      const lastUid = state?.lastUid || 0;
      const since = new Date(Date.now() - 30 * 86400000);
      step = "searching";
      const found = await client.search(lastUid ? { uid: `${lastUid + 1}:*` } : { since }, { uid: true });
      // UID n:* can include the last UID even when n is higher than it.
      // Oldest first ensures a busy inbox cannot starve older replies.
      const uids = (Array.isArray(found) ? found : []).filter(uid => uid > lastUid).sort((a, b) => a - b);
      const batch = uids.slice(0, 100);
      const staffEmails = new Set([user, getLeadBrand(brand).email, (groutCaulk ? process.env.GROUTNCAULK_SMTP_FROM : process.env.SMTP_FROM) || "", ...getNotifyRecipients()]
        .map(value => (value.match(/<([^>]+)>/)?.[1] || value).trim().toLowerCase()).filter(Boolean));
      let processed = 0;

      for (const uid of batch) {
        if (Date.now() >= deadline || timedOut) break;
        step = `envelope_${uid}`;
        const envelope = await client.fetchOne(String(uid), { envelope: true }, { uid: true });
        const fromEmail = envelope && envelope.envelope?.from?.[0]?.address?.trim().toLowerCase();
        if (fromEmail && !staffEmails.has(fromEmail)) {
          const emailMatch = { $regex: `^${escapeRegex(fromEmail)}$`, $options: "i" };
          const filter: Filter<SubmissionDoc> = {
            leadBrand: groutCaulk ? "groutncaulk" : { $ne: "groutncaulk" },
            $or: [{ email: emailMatch }, { "tenants.email": emailMatch }, { "messages.toEmail": emailMatch }],
          };
          const [activeLeads, deletedLeads] = await Promise.all([
            col.find(filter).sort({ createdAt: -1 }).toArray(),
            bin.find(filter).sort({ createdAt: -1 }).toArray(),
          ]);
          const leads = [...activeLeads, ...deletedLeads];
          const subject = envelope && envelope.envelope?.subject || "";
          const inReplyTo = envelope && envelope.envelope?.inReplyTo;
          const threadLead = inReplyTo ? leads.find(item => item.messages?.some(m => m.emailMessageId === inReplyTo || m.id === inReplyTo)) : undefined;
          const referencedLead = leads.find(item => [item.quoteNumber, item.jobNo, item.jobNo?.replace(/^(?:JOBNO|Job No)-/i, "QT-")]
            .some(ref => ref && new RegExp(`(?:^|[^a-z0-9])${escapeRegex(ref)}(?:$|[^a-z0-9])`, "i").test(subject)));
          // A manager may handle several properties. Never attach an ambiguous,
          // unthreaded external reply to an arbitrary customer's conversation.
          const candidates = activeLeads.length ? activeLeads : deletedLeads;
          const lead = threadLead || referencedLead || candidates.find(item => item.email?.toLowerCase() === fromEmail
            || item.tenants?.some(tenant => tenant.email?.toLowerCase() === fromEmail)) || (candidates.length === 1 ? candidates[0] : undefined);
          if (lead) {
            const deletedLead = deletedLeads.includes(lead);
            const destination = deletedLead ? bin : col;
            step = `source_${uid}`;
            // No size filter: customer replies with photos still need importing.
            // Fetch bodies only for known customers, skipping unrelated mail.
            const message = await client.fetchOne(String(uid), { source: true }, { uid: true });
            if (!message || !message.source) throw new Error(`Missing source for UID ${uid}`);
            const parsed = await simpleParser(message.source, { skipImageLinks: true });
            const messageId = parsed.messageId || `imap:${key}:${uidValidity}:${uid}`;
            const existing = await col.findOne({ "messages.id": messageId }) || await bin.findOne({ "messages.id": messageId });
            const existingMessage = existing?.messages?.find(item => item.id === messageId);
            if (!existing || (existing._id.toString() === lead._id.toString() && parsed.attachments?.length)) {
              step = `attachments_${uid}`;
              const attachments: NonNullable<CustomerMessage["attachments"]> = [...(existingMessage?.attachments || [])];
              for (const att of parsed.attachments || []) {
                // Related images are photos embedded in the email body.
                if (att.related && !att.contentType?.startsWith("image/")) continue;
                const name = att.filename || (att.contentType?.startsWith("image/") ? `image-${attachments.length + 1}.${att.contentType.split("/")[1] === "jpeg" ? "jpg" : att.contentType.split("/")[1]}` : "attachment");
                const contentId = att.contentId?.replace(/^<|>$/g, "");
                const previousIndex = attachments.findIndex(item => (contentId && item.contentId === contentId) || (!item.contentId && item.name === name));
                if (previousIndex >= 0 && (attachments[previousIndex].url || attachments[previousIndex].secureUrl) && !needsPdfRecovery(attachments[previousIndex])) {
                  if (contentId) attachments[previousIndex] = { ...attachments[previousIndex], contentId };
                  continue;
                }
                const metadata = { name, contentType: att.contentType, size: att.size, ...(contentId ? { contentId } : {}) };
                let imported: (typeof attachments)[number] = previousIndex >= 0 ? { ...attachments[previousIndex], ...metadata } : metadata;
                if (isCloudinaryConfigured() && att.content && Date.now() < deadline) {
                  try {
                    const up = await bounded(uploadBufferToCloudinary(att.content, { folder: "groutix/inbound", filename: name, tags: ["inbound-email"] }), Math.min(10000, deadline - Date.now()));
                    imported = { ...metadata, url: up.secureUrl, secureUrl: up.secureUrl, publicId: up.publicId };
                  } catch (error) { console.error("[IMAP] attachment upload failed:", error); }
                }
                if (previousIndex >= 0) attachments[previousIndex] = imported;
                else attachments.push(imported);
              }
              if (existing) {
                const updated = await destination.updateOne({ _id: lead._id, "messages.id": messageId }, {
                  $set: { "messages.$.attachments": attachments },
                });
                if (!updated.matchedCount) throw new Error("Lead moved during email sync");
              } else {
                const body = parsed.text || (typeof parsed.html === "string" ? parsed.html.replace(/<br\s*\/?\s*>|<\/p>/gi, "\n").replace(/<[^>]*>/g, " ") : "");
                const text = stripQuotedReply(body) || body || "No text content.";
                const crmMessage: CustomerMessage = {
                  id: messageId, from: "customer", channel: "email", subject: parsed.subject,
                  fromEmail, emailMessageId: messageId,
                  text, time: (parsed.date || new Date()).toISOString(), read: false,
                  ...(attachments.length ? { attachments } : {}),
                };
                step = `saving_${uid}`;
                if (!lead.messages || !lead.activity) {
                  // Legacy documents can have null conversation/activity fields.
                  // Normalize against the current DB value, preserving messages
                  // another sync may have appended since this lead was fetched.
                  await destination.updateOne({ _id: lead._id }, [{ $set: {
                    messages: { $ifNull: ["$messages", []] }, activity: { $ifNull: ["$activity", []] },
                  } }]);
                }
                // Atomic conditional push also prevents duplicate activity when
                // cron and the dashboard import the same message concurrently.
                const saved = await destination.updateOne({ _id: lead._id, "messages.id": { $ne: messageId } }, {
                  $push: { messages: crmMessage, activity: {
                    time: new Date().toISOString(), actor: "system", action: "Customer replied via Email", detail: parsed.subject,
                  } },
                });
                if (!saved.matchedCount && !await destination.findOne({ _id: lead._id, "messages.id": messageId })) {
                  throw new Error("Lead moved during email sync");
                }
                if (saved.modifiedCount) {
                  syncedCount++;
                  // A reply is conversation activity, not a job-start action.
                  // "In Progress" is a legacy alias for "Job In Progress".
                  // Preserve the workflow until an explicit workflow action.
                  // Alerts are best effort; a failure cannot block later replies.
                  try {
                    if (Date.now() < deadline) await bounded(sendReplyNotification({ leadName: lead.name, leadEmail: fromEmail, subject: parsed.subject, snippet: text, leadId: lead._id.toString(), deletedLead }), Math.min(5000, deadline - Date.now()));
                  } catch (error) { console.error("[IMAP] reply notification failed:", error); }
                }
              }
            }
          }
        }
        // Advance only after persistence succeeds; failures retry next run.
        // Dashboard syncing never changes Gmail's Seen flags.
        await states.updateOne({ key: cursorKey, uidValidity }, { $max: { lastUid: uid }, $set: { key: cursorKey, uidValidity } }, { upsert: true });
        processed++;
      }
      return { syncedCount, hasMore: processed < uids.length, ...(timedOut ? { error: "timeout", step } : {}) };
    } finally { lock.release(); }
  } catch (error) {
    console.error("[IMAP Sync Error]", step, error);
    return { error: timedOut ? "timeout" : "sync_failed", syncedCount, step };
  } finally {
    clearTimeout(timer);
    client.close();
  }
}
