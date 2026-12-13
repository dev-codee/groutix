import { getLeadBrand } from "@/lib/leadBrand";
import { quoteNumberForJob } from "@/lib/documentNumbers";
import { getQuoteSubmission as getSubmission, updateQuoteSubmission as updateSubmission, appendQuoteActivity as appendActivity, quoteLeadId } from "@/lib/customerQuotes";
import { recordQuoteOpen } from "@/lib/quoteOpenTracking";
import { NextRequest, NextResponse } from "next/server";

import { verifyQuoteToken } from "@/lib/quoteToken";
import { buildBookingUrl, buildBookingSmsUrl } from "@/lib/bookingToken";
import { buildQuotePdfBase64, computeQuoteTotals } from "@/lib/quotePdf";
import { DEFAULT_QUOTE_CONDITIONS, GROUTIX_OFFICIAL_TERMS } from "@/lib/serviceTemplates";
import { sendEmail, isInternalEmailAlertEnabled, wrapEmailHtml, getEmailLogoUrl, EmailAttachment } from "@/lib/email";
import { sendSms } from "@/lib/sms";
import { getBookingRules } from "@/lib/bookingRulesServer";

export const runtime = "nodejs";

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

// GET: Safely fetch quote details for the customer signing screen
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const id = searchParams.get("id") || "";
  const token = searchParams.get("token") || searchParams.get("t");

  if (!id || !verifyQuoteToken(id, token)) {
    return NextResponse.json({ error: "Invalid or expired link." }, { status: 401 });
  }

  const lead = await getSubmission(id);
  if (!lead) {
    return NextResponse.json({ error: "Quote not found." }, { status: 404 });
  }

  const quoteNumber = quoteNumberForJob(lead);
  const items = Array.isArray(lead.quoteItems) ? lead.quoteItems : [];
  const { subtotal, gst, total } = computeQuoteTotals(
    items,
    lead.quoteTaxMode,
    lead.quoteTaxRate ?? 10,
    lead.quoteAmount
  );

  const jobDescription =
    lead.quoteScope ||
    lead.message ||
    lead.issue ||
    (items[0]?.scope || items[0]?.description || "");

  await recordQuoteOpen(id).catch(error => console.error("Quote open tracking failed:", error));
  const bookingRules = await getBookingRules();
  const customerJobBookingEnabled = bookingRules.job.days.some(day => day.open) || (bookingRules.job.changeovers || []).some(period => period.days.some(day => day.open));
  const bookingUrl = customerJobBookingEnabled ? buildBookingUrl(quoteLeadId(id), "job") : "";

  return NextResponse.json({
    ok: true,
    quote: {
      leadBrand: lead.leadBrand,
      id: lead.id,
      quoteNumber,
      jobNo: lead.jobNo,
      name: lead.name || "",
      address: lead.address || "",
      phone: lead.phone || "",
      email: lead.email || "",
      service: lead.service || "Tile & Grout Restoration",
      jobDescription,
      specialNotes: lead.quoteTerms?.trim() && !/^Groutix terms/i.test(lead.quoteTerms.trim())
        ? lead.quoteTerms
        : (lead.leadBrand === "groutncaulk" ? "Grout & Caulk terms and conditions apply." : DEFAULT_QUOTE_CONDITIONS),
      issuedAt: lead.quoteSentAt,
      items,
      subtotal,
      gst,
      total,
      taxMode: lead.quoteTaxMode,
      taxRate: lead.quoteTaxRate ?? 10,
      status: lead.status,
      quoteAcceptedAt: lead.quoteAcceptedAt,
      quoteSignedAt: lead.quoteSignedAt,
      quoteSignature: lead.quoteSignature,
      quoteSignedName: lead.quoteSignedName,
      bookingUrl,
      customerJobBookingEnabled,
    },
  }, { headers: { "Cache-Control": "private, no-store" } });
}

// POST: Sign, confirm, generate signed PDF, email copies, and update CRM
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, signatureDataUrl, signerName } = body || {};
    const token = body?.token || body?.t;

    if (!id || !verifyQuoteToken(id, token)) {
      return NextResponse.json({ error: "Invalid or expired quote link." }, { status: 401 });
    }

    if (!signatureDataUrl || typeof signatureDataUrl !== "string") {
      return NextResponse.json({ error: "Signature is required to confirm the quote." }, { status: 400 });
    }

    const lead = await getSubmission(id);
    if (!lead) {
      return NextResponse.json({ error: "Quotation record not found." }, { status: 404 });
    }
    if (lead.quoteSignedAt) {
      const rules = await getBookingRules();
      const customerJobBookingEnabled = rules.job.days.some(day => day.open) || (rules.job.changeovers || []).some(period => period.days.some(day => day.open));
      return NextResponse.json({ ok: true, quoteNumber: quoteNumberForJob(lead), customerJobBookingEnabled, ...(customerJobBookingEnabled ? { bookingUrl: buildBookingUrl(quoteLeadId(id), "job") } : {}) });
    }
    if (lead.quoteDeclinedAt) return NextResponse.json({ error: "This quotation was declined. Please contact us for a new quote." }, { status: 409 });

    const quoteNumber = quoteNumberForJob(lead);
    const items = Array.isArray(lead.quoteItems) ? lead.quoteItems : [];
    const { subtotal, gst, total } = computeQuoteTotals(
      items,
      lead.quoteTaxMode,
      lead.quoteTaxRate ?? 10,
      lead.quoteAmount
    );

    const jobDescription =
      lead.quoteScope ||
      lead.message ||
      lead.issue ||
      (items[0]?.scope || items[0]?.description || "");

    const now = new Date().toISOString();
    const clientIp = getClientIp(req);
    const resolvedSignerName = (signerName || lead.name || "Customer").trim();

    // 1. Update Lead in MongoDB
    const accepted = await updateSubmission(id, {
      status: "Won",
      quoteAcceptedAt: now,
      quoteSignedAt: now,
      quoteSignature: signatureDataUrl,
      quoteSignedName: resolvedSignerName,
      quoteSignedIp: clientIp,
    });

    if (!accepted) return NextResponse.json({ error: "The quotation changed while signing. Refresh the page before trying again." }, { status: 409 });

    // 2. Log in CRM Activity Trail
    await appendActivity(id, {
      time: now,
      actor: "customer",
      action: "Quote digitally signed & accepted",
      detail: `Signed by ${resolvedSignerName} (${quoteNumber}) from IP ${clientIp}`,
    });

    // 3. Build Signed PDF with embedded signature image
    let signedPdfBase64: string | null = null;
    try {
      signedPdfBase64 = await buildQuotePdfBase64({
        leadBrand: lead.leadBrand,
        quoteNumber,
        date: new Date().toLocaleDateString("en-AU", {
          timeZone: "Australia/Sydney",
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        customerName: resolvedSignerName,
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
        customerSignatureImage: signatureDataUrl,
        customerSignedAt: new Date().toLocaleDateString("en-AU", {
          timeZone: "Australia/Sydney",
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
      });
    } catch (pdfErr) {
      console.error("Error generating signed quote PDF:", pdfErr);
    }

    // 4. Attachments for emails
    const attachments: EmailAttachment[] = [];
    if (signedPdfBase64) {
      attachments.push({
        name: `${getLeadBrand(lead.leadBrand).filePrefix}_Signed_Quote_${quoteNumber}.pdf`,
        content: signedPdfBase64,
        contentType: "application/pdf",
      });
    }

    const bookingRules = await getBookingRules();
    const customerJobBookingEnabled = bookingRules.job.days.some(day => day.open) || (bookingRules.job.changeovers || []).some(period => period.days.some(day => day.open));
    const bookingUrl = customerJobBookingEnabled ? buildBookingUrl(quoteLeadId(id), "job") : "";

    // 5. Send confirmation email to Customer
    if (lead.email) {
      const logoUrl = await getEmailLogoUrl(lead.leadBrand);
      const customerHtml = `
        <h2 style="color:#001f97;margin:0 0 12px;font-size:24px;">Thank You for Choosing Groutix!</h2>
        <p style="margin:0 0 16px;">Hi ${resolvedSignerName},</p>
        <p style="margin:0 0 16px;">We have received your signed acceptance for quotation <strong>${quoteNumber}</strong>. A copy of your signed agreement is attached to this email for your records.</p>
        
        <div style="margin:24px 0;padding:16px 20px;background:#f8fafc;border-left:4px solid #16a34a;border-radius:6px;border:1px solid #e2e8f0;">
          <div style="font-weight:700;color:#0f172a;margin-bottom:6px;font-size:15px;">Quote Summary:</div>
          <div style="margin-bottom:4px;"><strong>Job Ref:</strong> ${quoteNumber}</div>
          <div style="margin-bottom:4px;"><strong>Amount:</strong> $${total.toFixed(2)} AUD (incl. GST)</div>
          <div><strong>Signed on:</strong> ${new Date().toLocaleDateString("en-AU", { timeZone: "Australia/Sydney", day: "2-digit", month: "short", year: "numeric" })}</div>
        </div>

        ${customerJobBookingEnabled ? `
          <p style="font-weight:700;color:#0f172a;margin:24px 0 8px;">Next step: choose your preferred day and time.</p>
          <div style="margin:16px 0 24px;"><a href="${bookingUrl}" style="display:inline-block;background:#001f97;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 28px;border-radius:10px;">📅 Book My Job Day &amp; Time</a></div>
        ` : `
          <div style="margin:24px 0;padding:16px 20px;background:#eff6ff;border-left:4px solid #2563eb;border-radius:6px;border:1px solid #bfdbfe;">
            <p style="margin:0 0 6px;font-weight:700;color:#1e3a8a;">What happens next?</p>
            <p style="margin:0;color:#334155;">Your quote is accepted and your place is confirmed. Online job booking is currently closed, so there’s nothing else you need to book. Our team will contact you to arrange a suitable job date and time.</p>
          </div>
        `}

        <p style="font-size:14px;color:#64748b;margin-top:28px;">If you have any questions or need to speak with our team, call us on <a href="tel:+61370238094" style="color:#001f97;font-weight:700;text-decoration:none;">(03) 7023 8094</a>, visit <a href="https://groutix.com" target="_blank" style="color:#001f97;font-weight:700;text-decoration:underline;">groutix.com</a>, or simply reply to this email.</p>
      `;

      sendEmail({ leadBrand: lead.leadBrand,
        toEmail: lead.email,
        subject: `Confirmed: Signed Quotation ${quoteNumber} — Groutix`,
        html: wrapEmailHtml(customerHtml, `Confirmed: Signed Quotation ${quoteNumber}`, logoUrl),
        attachments,
      }).catch((e) => console.error("Customer sign email failed:", e));
    }

    // Send the job-booking link by SMS only while customer job booking is enabled.
    if (lead.phone) {
      const firstName = (resolvedSignerName || lead.name || "there").trim().split(/\s+/)[0];
      await sendSms({ leadBrand: lead.leadBrand,
        to: lead.phone,
        // Multipart SMS keeps the signed booking link and contact footer intact.
        body: customerJobBookingEnabled
          ? `Groutix: Thanks ${firstName}, quote ${quoteNumber} accepted. Book your job time: ${buildBookingSmsUrl(quoteLeadId(id), "job")}`
          : `Groutix: Thanks ${firstName}, quote ${quoteNumber} accepted. Online job booking is currently closed. Our team will contact you to arrange a suitable date and time. Call (03) 7023 8094 if you need help.`,
      }).catch((e) => console.error("Customer sign SMS failed:", e));
    }

    // 6. Send alert email to Groutix Staff (info@groutix.com)
    const adminEmail = process.env.SMTP_USER || "info@groutix.com";
    const adminHtml = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;max-width:600px;margin:0 auto;line-height:1.6;">
        <h2 style="color:#16a34a;margin-bottom:8px;">🎉 Quote Signed &amp; Accepted!</h2>
        <p>Customer <strong>${resolvedSignerName}</strong> has digitally signed and accepted Quote <strong>${quoteNumber}</strong> online.</p>
        
        <div style="margin:20px 0;padding:16px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;font-size:14px;">
          <div><strong>Customer:</strong> ${resolvedSignerName}</div>
          <div><strong>Job No:</strong> ${quoteNumber}</div>
          <div><strong>Phone:</strong> ${lead.phone || "—"}</div>
          <div><strong>Email:</strong> ${lead.email || "—"}</div>
          <div><strong>Address:</strong> ${lead.address || "—"}</div>
          <div><strong>Total Value:</strong> $${total.toFixed(2)} AUD</div>
          <div><strong>Signed At:</strong> ${new Date().toLocaleString("en-AU", { timeZone: "Australia/Sydney" })}</div>
          <div><strong>Signer IP:</strong> ${clientIp}</div>
        </div>

        <p>The signed agreement has been attached to this email and recorded in the Groutix CRM under <strong>Won</strong> leads.</p>
      </div>
    `;

    if (isInternalEmailAlertEnabled()) sendEmail({
      toEmail: adminEmail,
      subject: `🎉 Signed Quote Returned: ${quoteNumber} — ${resolvedSignerName}`,
      html: adminHtml,
      attachments,
    }).catch((e) => console.error("Admin sign notification failed:", e));

    return NextResponse.json({
      ok: true,
      quoteNumber,
      customerJobBookingEnabled,
      ...(customerJobBookingEnabled ? { bookingUrl } : {}),
    });
  } catch (err: any) {
    console.error("Error signing quote:", err);
    return NextResponse.json({ error: err.message || "Failed to sign quote." }, { status: 500 });
  }
}
