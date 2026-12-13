import { flexiGroutItem, flexiGroutQuoteError, flexiGroutText } from "@/lib/flexiGrout";
import { getLeadBrand } from "@/lib/leadBrand";
import { quoteNumberForJob } from "@/lib/documentNumbers";
import { quoteScopeValidationError } from "@/lib/quoteScope";
import { quoteUnitPriceExGst } from "@/lib/quotePricing";
import { getQuoteSubmission as getSubmission, updateQuoteSubmission as updateSubmission, appendQuoteActivity as appendActivity, quoteLeadId, listCustomerQuotes, reserveCustomerQuoteSend, releaseCustomerQuoteSend } from "@/lib/customerQuotes";
import { quoteTrackingPixel } from "@/lib/quoteOpenTracking";
import { NextRequest, NextResponse } from "next/server";
import { getSubmission as getCustomer } from "@/lib/submissions";
import { verifySession, SESSION_COOKIE } from "@/lib/adminAuth";
import { sendEmail, isEmailConfigured, wrapEmailHtml, getEmailLogoUrl, type EmailAttachment } from "@/lib/email";
import { sendSms } from "@/lib/sms";
import { buildQuotePdfBase64, computeQuoteTotals } from "@/lib/quotePdf";
import { buildQuoteResponseUrl, buildQuoteSignUrl, buildQuoteSmsUrl, siteBaseUrl, signQuoteToken } from "@/lib/quoteToken";
import { DEFAULT_QUOTE_CONDITIONS, GROUTIX_OFFICIAL_TERMS } from "@/lib/serviceTemplates";

export const runtime = "nodejs";
export const maxDuration = 60;

const FROM_EMAIL = process.env.SMTP_FROM || process.env.SMTP_USER || "info@groutix.com";
const FROM_NAME = "Groutix";
const REPLY_TO = "info@groutix.com";
// How long to wait before the first follow-up is due (days).
const FOLLOWUP_DAYS = Number(process.env.FOLLOWUP_DAYS || 2);

function esc(v: string) {
  return String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(req: NextRequest) {
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session?.username || "staff";

  let body: { id?: string; quoteId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: "Missing lead id." }, { status: 400 });

  const reference = body.quoteId || body.id;
  if (quoteLeadId(reference) !== body.id) return NextResponse.json({ error: "Quote does not belong to this customer." }, { status: 400 });
  if (!await listCustomerQuotes(body.id)) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
  if (!await reserveCustomerQuoteSend(reference)) return NextResponse.json({ error: "This quote is already being sent. Please try again shortly." }, { status: 409 });
  try {
  const lead = await getSubmission(reference, true);
  if (!lead || !lead.email) {
    await releaseCustomerQuoteSend(reference);
    return NextResponse.json({ error: lead ? "This lead has no email address." : "Lead not found." }, { status: 400 });
  }
  if (!isEmailConfigured(lead.leadBrand)) {
    await releaseCustomerQuoteSend(reference);
    return NextResponse.json({ error: "Email service is not configured for this lead’s brand." }, { status: 503 });
  }

  // The quote reference shares its job's number.
  const quoteNumber = quoteNumberForJob(lead);

  const savedItems = Array.isArray(lead.quoteItems) ? lead.quoteItems : [];
  const items = lead.leadBrand === "groutncaulk" ? savedItems.map(flexiGroutItem) : savedItems;
  const scopeError = (lead.leadBrand === "groutncaulk" ? flexiGroutQuoteError(items, lead.quoteScope) : null) || quoteScopeValidationError(items, lead.quoteScope);
  if (scopeError) {
    await releaseCustomerQuoteSend(reference);
    return NextResponse.json({ error: scopeError }, { status: 400 });
  }
  const { subtotal, gst, total } = computeQuoteTotals(
    items,
    lead.quoteTaxMode,
    lead.quoteTaxRate ?? 10,
    lead.quoteAmount
  );

  if (!Number.isFinite(total) || total <= 0) {
    await releaseCustomerQuoteSend(reference);
    return NextResponse.json({ error: "Add a quote amount greater than zero before sending." }, { status: 400 });
  }

  const savedDescription =
    lead.quoteScope ||
    lead.message ||
    lead.issue ||
    (items[0]?.scope || items[0]?.description || "");
  const jobDescription = lead.leadBrand === "groutncaulk" ? flexiGroutText(savedDescription) : savedDescription;

  const itemRows =
    items.length > 0
      ? items
          .map(
            (it) => `<tr>
              <td style="padding:10px 12px;border:1px solid #e2e8f0;color:#1e293b;">
                <div style="font-weight:600;">${esc(it.service || it.description || "Service")}</div>
                ${it.scope && it.scope !== it.service ? `<div style="font-size:12px;color:#64748b;margin-top:4px;">${esc(it.scope).replace(/\n/g, "<br/>")}</div>` : ""}
              </td>
              <td style="padding:10px 12px;border:1px solid #e2e8f0;color:#1e293b;text-align:center;">${it.qty || 1}</td>
              <td style="padding:10px 12px;border:1px solid #e2e8f0;color:#1e293b;text-align:right;">$${quoteUnitPriceExGst(it.price, lead.quoteTaxMode, lead.quoteTaxRate ?? 10).toFixed(2)}</td>
              <td style="padding:10px 12px;border:1px solid #e2e8f0;color:#1e293b;text-align:right;font-weight:600;">$${(quoteUnitPriceExGst(it.price, lead.quoteTaxMode, lead.quoteTaxRate ?? 10) * Number(it.qty || 1)).toFixed(2)}</td>
            </tr>`
          )
          .join("")
      : `<tr>
          <td style="padding:10px 12px;border:1px solid #e2e8f0;color:#1e293b;">${esc(lead.service || "Regrouting & waterproof resealing")}</td>
          <td style="padding:10px 12px;border:1px solid #e2e8f0;text-align:center;">1</td>
          <td style="padding:10px 12px;border:1px solid #e2e8f0;text-align:right;">$${subtotal.toFixed(2)}</td>
          <td style="padding:10px 12px;border:1px solid #e2e8f0;text-align:right;font-weight:600;">$${subtotal.toFixed(2)}</td>
        </tr>`;

  // Public, HMAC-signed link to review and digitally sign the quote online
  const signUrl = buildQuoteSignUrl(reference);
  const acceptUrl = buildQuoteResponseUrl(reference, "accept");

  const html = `
    <p style="margin:0 0 16px;font-size:15px;color:#334155;">Hi ${esc(lead.name?.split(" ")[0] || "there")},</p>

    <div style="margin:0 0 24px;padding:24px;background:#001f97;border-radius:12px;text-align:center;">
      <p style="margin:0;font-size:22px;font-weight:900;color:#ffffff;line-height:1.3;">Don&apos;t Let It Cost You More.<br/>Get It Sorted Now!</p>
    </div>

    <div style="margin:0 0 8px;padding:18px 20px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;text-align:center;">
      <a href="${signUrl}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:16px 30px;border-radius:10px;">Review &amp; Sign Quote</a>
      <p style="margin:12px 0 0;font-size:13px;color:#475569;">Tap the green button to review the details and approve your quote online.</p>
    </div>
    <p style="margin:0 0 24px;text-align:center;font-size:13px;color:#64748b;">Prefer a copy first? <a href="${siteBaseUrl()}/api/quote/pdf/${reference}?token=${signQuoteToken(reference)}" style="color:#001f97;font-weight:700;text-decoration:underline;">Download the quote PDF</a></p>

    <p style="margin:0 0 24px;font-size:15px;color:#334155;">Your Groutix quotation <strong>${esc(quoteNumber)}</strong> is also attached as a PDF for your reference.</p>

    <p style="margin:24px 0 0;font-size:14px;color:#64748b;">
      Questions about your quote? Call us on <a href="tel:+61370238094" style="color:#001f97;font-weight:700;text-decoration:none;">(03) 7023 8094</a>, visit <a href="https://groutix.com" target="_blank" style="color:#001f97;font-weight:700;text-decoration:underline;">groutix.com</a>, or simply reply to this email.
    </p>`;

  // Automatic step: generate a branded PDF quotation and attach it.
  const attachments: EmailAttachment[] = [];
  try {
    const pdfBase64 = await buildQuotePdfBase64({
      leadBrand: lead.leadBrand,
      quoteNumber,
      date: new Date().toLocaleDateString("en-AU", {
        timeZone: "Australia/Sydney",
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      customerName: lead.name,
      address: lead.address,
      phone: lead.phone,
      email: lead.email,
      jobDescription,
      items,
      subtotal,
      gst,
      total,
      taxMode: lead.quoteTaxMode,
      taxRate: lead.quoteTaxRate ?? 10,
      taxName: lead.quoteTaxMode === "none" ? "No Tax" : `GST (${lead.quoteTaxRate ?? 10}%)`,
      specialNotes:
        lead.quoteTerms && lead.quoteTerms.length < 500 && !/^Groutix terms/i.test(lead.quoteTerms)
          ? lead.quoteTerms
          : (lead.leadBrand === "groutncaulk" ? "Grout & Caulk terms and conditions apply." : DEFAULT_QUOTE_CONDITIONS),
      terms: GROUTIX_OFFICIAL_TERMS,
    });
    attachments.push({
      name: `${getLeadBrand(lead.leadBrand).filePrefix}_Quote_${quoteNumber}.pdf`,
      content: pdfBase64,
      contentType: "application/pdf",
    });
  } catch (err) {
    // A PDF failure must not block the quote email; send without it.
    console.error("quote PDF generation failed (sending without attachment):", err);
  }

  const logoUrl = await getEmailLogoUrl(lead.leadBrand);
  try {
    await sendEmail({ leadBrand: lead.leadBrand,
      toEmail: lead.email,
      fromName: FROM_NAME,
      fromEmail: FROM_EMAIL,
      replyTo: REPLY_TO,
      subject: `Your Groutix Quotation ${quoteNumber} — AUD $${total.toFixed(2)}`,
      html: wrapEmailHtml(html + quoteTrackingPixel(reference), `Your Groutix quotation ${quoteNumber} is ready.`, logoUrl),
      attachments: attachments.length ? attachments : undefined,
    });
  } catch (err) {
    console.error("quote send failed:", err);
    await releaseCustomerQuoteSend(reference);
    return NextResponse.json({ error: "Could not send the quote email." }, { status: 502 });
  }

  // Automatic steps: record the send, set status, and start the follow-up clock.
  const now = new Date();
  const followUpNext = new Date(now.getTime() + FOLLOWUP_DAYS * 86400000).toISOString();
  const recorded = await updateSubmission(reference, {
    status: "Quote Sent",
    quoteNumber,
    quoteAmount: total,
    quoteUpdated: now.toISOString(),
    quoteSentAt: now.toISOString(),
    followUpStage: 0,
    followUpNext,
  });
  if (!recorded) return NextResponse.json({ error: "The email was delivered, but the quotation changed before its delivery status could be saved. Review the quote before resending." }, { status: 409 });
  await appendActivity(reference, {
    time: now.toISOString(),
    actor,
    action: "Quote emailed",
    detail: `${quoteNumber} to ${lead.email}`,
  });

  // Text customer that their quote is ready, with the direct review & sign link
  // (identical to email) so they can open and accept the quote directly on their phone.
  if (lead.phone) {
    const firstName = (lead.name || "there").trim().split(/\s+/)[0];
    const quoteUrl = buildQuoteSignUrl(reference);
    await sendSms({ leadBrand: lead.leadBrand,
      to: lead.phone,
      body: `Groutix: Hi ${firstName}, your quote ${quoteNumber} ($${total.toFixed(2)}) is ready. View & accept your quote here: ${quoteUrl}`,
    });
  }

  return NextResponse.json({ ok: true, quoteNumber, total, item: await getCustomer(body.id) });
  } finally {
    await releaseCustomerQuoteSend(reference);
  }
}
