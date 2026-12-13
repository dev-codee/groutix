import { getLeadBrand, brandCustomerCopy } from "@/lib/leadBrand";
import { randomUUID } from "node:crypto";
import { conversationRecipient } from "@/lib/conversationRecipient";
import { NextRequest, NextResponse } from "next/server";
import { getSubmission, appendActivity } from "@/lib/submissions";
import { sendEmail, cleanEmailText, wrapEmailHtml, getEmailLogoUrl } from "@/lib/email";
import { formatEmailReplyToHtml } from "@/lib/emailReplyFormatting";
import { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import type { CustomerMessage, SubmissionDoc } from "@/lib/submissions";

export const runtime = "nodejs";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) return NextResponse.json({ error: "Missing ID" }, { status: 400 });

  const lead = await getSubmission(id);
  if (!lead) {
    return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { subject, text, html, attachments } = body;
  let toEmail: string;
  try { toEmail = conversationRecipient(body.toEmail, lead.email); }
  catch (error) { return NextResponse.json({ error: (error as Error).message }, { status: 400 }); }
  const emailMessageId = `<${randomUUID()}@${getLeadBrand(lead.leadBrand).domain}>`;


  // Normalise incoming attachments: each needs a name and base64 content to be
  // forwarded to the mailer. Anything malformed is dropped defensively.
  const validAttachments: { name: string; content: string; contentType?: string; size?: number }[] =
    Array.isArray(attachments)
      ? attachments
          .filter((a: any) => a && typeof a.name === "string" && typeof a.content === "string")
          .map((a: any) => ({
            name: a.name,
            content: a.content,
            contentType: typeof a.contentType === "string" ? a.contentType : undefined,
            size: typeof a.size === "number" ? a.size : undefined,
          }))
      : [];

  if (!text && validAttachments.length === 0) {
    return NextResponse.json({ error: "Email body or an attachment is required." }, { status: 400 });
  }

  const bodyText = brandCustomerCopy(cleanEmailText(typeof text === "string" ? text : ""), lead.leadBrand);
  const cleanSubject = brandCustomerCopy(cleanEmailText(subject || "Re: Your Groutix Enquiry"), lead.leadBrand);

  const logoUrl = await getEmailLogoUrl(lead.leadBrand);
  const rawHtml = html ? cleanEmailText(html) : formatEmailReplyToHtml(bodyText);
  const finalHtml = wrapEmailHtml(rawHtml || "<p>(See attached files.)</p>", cleanSubject, logoUrl);

  try {
    // 1. Send the email via Nodemailer with Groutix logo header & footer
    await sendEmail({ leadBrand: lead.leadBrand,
      toEmail,
      messageId: emailMessageId,
      subject: cleanSubject,
      html: finalHtml,
      attachments: validAttachments.map((a) => ({
        name: a.name,
        content: a.content,
        contentType: a.contentType,
      })),
    });

    // 2. Log the outgoing message in the CRM (attachment metadata only — we do
    //    not persist the raw file bytes in the record).
    const crmMessage: CustomerMessage = {
      id: `out_${Date.now()}`,
      from: "groutix",
      channel: "email",
      toEmail,
      emailMessageId,
      subject: cleanSubject,
      text: bodyText,
      time: new Date().toISOString(),
      ...(validAttachments.length > 0 && {
        attachments: validAttachments.map((a) => ({
          name: a.name,
          contentType: a.contentType,
          size: a.size,
        })),
      }),
    };

    const db = await getDb();
    const col = db.collection<SubmissionDoc>("submissions");
    await col.updateOne(
      { _id: new ObjectId(id) },
      { $push: { messages: crmMessage } }
    );

    // 3. Log the activity
    await appendActivity(id, {
      time: new Date().toISOString(),
      actor: "admin",
      action: "Sent Email Reply",
      detail:
        `${cleanSubject} → ${toEmail}` +
        (validAttachments.length > 0 ? ` • ${validAttachments.length} attachment(s)` : ""),
    });

    return NextResponse.json({ ok: true, message: crmMessage });
  } catch (error) {
    console.error("Failed to send CRM reply:", error);
    return NextResponse.json({ error: "Failed to send email." }, { status: 500 });
  }
}
