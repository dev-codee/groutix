import { getLeadBrand } from "@/lib/leadBrand";
import { quoteNumberForJob } from "@/lib/documentNumbers";
import { getQuoteSubmission as getSubmission, quoteLeadId } from "@/lib/customerQuotes";
import { NextRequest, NextResponse } from "next/server";

import { buildQuotePdfBase64, computeQuoteTotals } from "@/lib/quotePdf";
import { DEFAULT_QUOTE_CONDITIONS, GROUTIX_OFFICIAL_TERMS } from "@/lib/serviceTemplates";
import { getMatchedQuoteItemsForLead } from "@/lib/serviceMatching";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

// Download/preview the branded quotation PDF for a lead. Auth is enforced by
// the /api/admin middleware guard. Uses the existing quote number if one has
// been minted, otherwise labels the document DRAFT (no number is consumed).
export async function GET(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const reference = req.nextUrl.searchParams.get("quoteId") || id;
  if (quoteLeadId(reference) !== id) return NextResponse.json({ error: "Quote not found." }, { status: 404 });
  const lead = await getSubmission(reference, true);
  if (!lead) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const sp = req.nextUrl.searchParams;
  let items = Array.isArray(lead.quoteItems) && lead.quoteItems.length > 0 ? lead.quoteItems : [];
  if (sp.get("items")) {
    try {
      const parsed = JSON.parse(sp.get("items")!);
      if (Array.isArray(parsed) && parsed.length > 0) items = parsed;
    } catch {}
  }
  if (items.length === 0) {
    items = getMatchedQuoteItemsForLead(lead);
  }

  const { subtotal, gst, total } = computeQuoteTotals(
    items,
    lead.quoteTaxMode,
    lead.quoteTaxRate ?? 10,
    lead.quoteAmount
  );

  const quoteNumber = quoteNumberForJob(lead);
  const jobDescription =
    sp.get("scope") ||
    lead.quoteScope ||
    lead.message ||
    lead.issue ||
    (items[0]?.scope || items[0]?.description || "");

  const specialNotes =
    sp.get("notes") ||
    (lead.quoteTerms && lead.quoteTerms.length < 500 && !/^Groutix terms/i.test(lead.quoteTerms)
      ? lead.quoteTerms
      : DEFAULT_QUOTE_CONDITIONS);

  const isScope = sp.get("type") === "scope";
  const docType = isScope ? ("scope" as const) : ("quote" as const);
  const filename = isScope ? `${getLeadBrand(lead.leadBrand).filePrefix}_Scope_Of_Work_${quoteNumber}.pdf` : `${getLeadBrand(lead.leadBrand).filePrefix}_Quote_${quoteNumber}.pdf`;

  const base64 = await buildQuotePdfBase64({
    leadBrand: lead.leadBrand,
    quoteNumber,
    docType,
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
    specialNotes,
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

  const bytes = Buffer.from(base64, "base64");
  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      "Pragma": "no-cache",
      "Expires": "0",
    },
  });
}
