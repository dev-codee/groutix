import { NextRequest, NextResponse } from "next/server";
import { verifyRequestSession } from "@/lib/adminAuth";
import { getInvoiceSubmission as getSubmission, updateInvoiceSubmission as updateSubmission } from "@/lib/customerInvoices";
import { invoiceChanges, type InvoiceInput } from "@/lib/invoiceDraft";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const session = await verifyRequestSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  let body: InvoiceInput & { id?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (!body?.id) return NextResponse.json({ error: "Missing lead id." }, { status: 400 });
  try {
    const lead = await getSubmission(body.id);
    if (!lead) return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    if (lead.hasCustomerQuotes && !lead.invoiceNumber && !lead.sourceQuoteId) return NextResponse.json({ error: "Select an accepted quote to create its invoice first." }, { status: 409 });
    let updates;
    try { updates = invoiceChanges({ ...lead, id: body.id }, body); }
    catch (error) { return NextResponse.json({ error: (error as Error).message }, { status: 400 }); }
    const saved = await updateSubmission(body.id, updates, session.username || "staff");
    if (!saved) return NextResponse.json({ error: "Could not save the invoice. Please try again." }, { status: 500 });
    const item = await getSubmission(body.id) || { ...lead, ...updates, id: body.id };
    const customer = item.invoiceParentId ? await getSubmission(item.invoiceParentId) : item;
    return NextResponse.json({ ok: true, item, customer });
  } catch (error) {
    console.error("Invoice save failed:", error);
    return NextResponse.json({ error: "Could not save the invoice. Your edits are still in the form." }, { status: 500 });
  }
}
