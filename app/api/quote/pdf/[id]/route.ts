import { getLeadBrand } from "@/lib/leadBrand";
import { quoteNumberForJob } from "@/lib/documentNumbers";
import { getQuoteSubmission as getSubmission } from "@/lib/customerQuotes";
import { NextRequest, NextResponse } from "next/server";
import { verifyQuoteToken } from "@/lib/quoteToken";
import { buildQuotePdfBase64, computeQuoteTotals } from "@/lib/quotePdf";
import { DEFAULT_QUOTE_CONDITIONS, GROUTIX_OFFICIAL_TERMS } from "@/lib/serviceTemplates";

export const runtime = "nodejs";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = req.nextUrl.searchParams.get("token") || req.nextUrl.searchParams.get("t");
  const { id } = await params;
  if (!verifyQuoteToken(id, token)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const lead = await getSubmission(id);
  if (!lead) return new NextResponse("Lead not found", { status: 404 });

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

  try {
    const pdfBase64 = await buildQuotePdfBase64({
      leadBrand: lead.leadBrand,
      quoteNumber,
      date: new Date().toLocaleDateString("en-AU", { timeZone: "Australia/Sydney", day: "2-digit", month: "short", year: "numeric" }),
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
      customerSignatureImage: lead.quoteSignature,
      customerSignedAt: lead.quoteSignedAt
        ? new Date(lead.quoteSignedAt).toLocaleDateString("en-AU", {
            timeZone: "Australia/Sydney",
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : undefined,
    });

    const pdfBuffer = Buffer.from(pdfBase64, "base64");
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${getLeadBrand(lead.leadBrand).filePrefix}_Quote_${quoteNumber}.pdf"`,
      },
    });
  } catch (err) {
    console.error("Failed to generate PDF:", err);
    return new NextResponse("Error generating PDF", { status: 500 });
  }
}
