// Checklist email delivery and form progress tracking.

import { getSubmission, updateSubmission, appendActivity } from "./submissions";
import type { ChecklistAnswers } from "./checklist";
import { sendEmail, wrapEmailHtml, getEmailLogoUrl } from "./email";
import { emailActionButton } from "./emailPresentation";
import { buildJobChecklistUrl } from "./quoteChecklistLink";
import { hasSubmittedQuoteChecklist } from "./quoteJobChecklist";

const FROM_EMAIL = process.env.SMTP_FROM || process.env.SMTP_USER || "info@groutix.com";

/** Record a successful email containing the checklist invitation. */
export async function recordChecklistEmailSent(id: string, toEmail: string): Promise<void> {
  const now = new Date().toISOString();
  await updateSubmission(id, { checklistSentAt: now });
  await appendActivity(id, {
    time: now,
    actor: "system",
    action: "Checklist emailed",
    detail: toEmail,
  });
}

/** Email the checklist link and record that it was sent. Never throws. */
export async function sendChecklistEmail(
  id: string,
  options: { toEmail?: string; name?: string } = {}
): Promise<boolean> {
  try {
    const lead = await getSubmission(id);
    if (!lead || hasSubmittedQuoteChecklist(lead)) return false;
    const toEmail = options.toEmail || lead.email;
    if (!toEmail) return false;
    const name = options.name || lead.name;
    const firstName = (name || "").trim().split(/\s+/)[0].replace(/[&<>"']/g, "") || "there";
    const logoUrl = await getEmailLogoUrl(lead.leadBrand);
    await sendEmail({ leadBrand: lead.leadBrand,
      toEmail,
      fromName: "Groutix",
      fromEmail: FROM_EMAIL,
      subject: "Complete your Groutix Smart Quote Request",
      html: wrapEmailHtml(
        `${emailActionButton(buildJobChecklistUrl(id, lead.quoteChecklistRevision), "Complete My Quote Form")}
         <p style="margin:12px 0 6px;">Hi ${firstName}, add your details and photos so we can prepare your quote.</p>
         <p style="margin:0;font-size:13px;color:#64748b;">Remote quotes may require verification.</p>`,
        "Add your details and photos for your quote.",
        logoUrl,
        { compact: true }
      ),
    });
    await recordChecklistEmailSent(id, toEmail);
    return true;
  } catch (err) {
    console.error("sendChecklistEmail failed (non-fatal):", err);
    return false;
  }
}

/** Record the first time the customer starts filling the checklist. */
export async function recordChecklistFilled(id: string): Promise<void> {
  try {
    const lead = await getSubmission(id);
    if (!lead || lead.checklistFilledAt) return;
    const now = new Date().toISOString();
    await updateSubmission(id, { checklistFilledAt: now });
    await appendActivity(id, {
      time: now,
      actor: "customer",
      action: "Checklist started",
      detail: lead.jobNo,
    });
  } catch (err) {
    console.error("recordChecklistFilled failed (non-fatal):", err);
  }
}

/** Persist submitted checklist answers and stamp the submission time. */
export async function recordChecklistSubmission(
  id: string,
  answers: ChecklistAnswers,
  extras: {
    services: string[];
    requestText: string;
    quoteItems?: { templateNo?: string; code?: string; service?: string; scope?: string; price?: number; qty?: number; matchedFrom?: string }[];
  }
): Promise<void> {
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = {
    checklist: { answers, services: extras.services, submittedAt: now, savedAt: now },
    checklistSubmittedAt: now,
  };
  if (extras.requestText) patch.enquiry = extras.requestText;
  if (extras.services.length) patch.service = extras.services.join(", ");
  if (extras.quoteItems) {
    patch.quoteItems = extras.quoteItems;
    patch.quoteUpdated = now;
  }
  await updateSubmission(id, patch);
  const lead = await getSubmission(id);
  if (lead && !lead.checklistFilledAt) {
    await updateSubmission(id, { checklistFilledAt: now });
  }
  await appendActivity(id, {
    time: now,
    actor: "customer",
    action: "Checklist submitted",
    detail: `${answers?.pages?.length || 0} page(s) received`,
  });
}
