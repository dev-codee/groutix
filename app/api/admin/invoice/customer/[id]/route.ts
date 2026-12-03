import { NextRequest, NextResponse } from "next/server";
import { verifyRequestSession } from "@/lib/adminAuth";
import { createQuoteInvoice, deleteCustomerInvoiceDraft, listCustomerInvoices } from "@/lib/customerInvoices";
import { getSubmission } from "@/lib/submissions";
import { listCustomerQuotes } from "@/lib/customerQuotes";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
export async function GET(req: NextRequest, { params }: Context) {
  if (!await verifyRequestSession(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await params;
  if (req.nextUrl.searchParams.get("delivery") === "1") {
    const invoices = await listCustomerInvoices(id);
    if (!invoices) return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    return NextResponse.json({ invoices: invoices.map(({ id, invoiceNumber, invoiceSentAt, invoiceOpenedAt }) => ({ id, invoiceNumber, invoiceSentAt, invoiceOpenedAt })) }, { headers: { "Cache-Control": "no-store" } });
  }
  const [invoices, quotes] = await Promise.all([listCustomerInvoices(id), listCustomerQuotes(id)]);
  if (!invoices) return NextResponse.json({ error: "Customer not found." }, { status: 404 });
  return NextResponse.json({ invoices, quotes: (quotes || []).filter(quote => quote.state === "accepted").map(quote => ({ id: quote._id, number: quote.values.quoteNumber, title: quote.title })) });
}
export async function POST(req: NextRequest, { params }: Context) {
  const session = await verifyRequestSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!["finance", "manager", "super_admin"].includes(session.role)) return NextResponse.json({ error: "Only finance staff and managers can create invoices." }, { status: 403 });
  try {
    const body = await req.json();
    if (typeof body.quoteId !== "string") return NextResponse.json({ error: "Select an accepted quote." }, { status: 400 });
    const item = await createQuoteInvoice((await params).id, body.quoteId);
    return NextResponse.json({ ok: true, item });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create invoice." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const session = await verifyRequestSession(req);
  if (!session) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!["finance", "manager", "super_admin"].includes(session.role)) return NextResponse.json({ error: "Only finance staff and managers can delete invoice drafts." }, { status: 403 });
  const body = await req.json().catch(() => null);
  if (typeof body?.invoiceId !== "string") return NextResponse.json({ error: "Select an invoice draft." }, { status: 400 });
  const { id } = await params;
  try {
    const result = await deleteCustomerInvoiceDraft(id, body.invoiceId, session.username || "staff");
    if (result === "missing") return NextResponse.json({ error: "Invoice draft not found for this customer." }, { status: 404 });
    if (result === "protected") return NextResponse.json({ error: "Only unused invoice drafts can be deleted. Refresh to review its current status." }, { status: 409 });
    const [invoices, customer] = await Promise.all([listCustomerInvoices(id), getSubmission(id)]);
    return NextResponse.json({ invoices, customer });
  } catch (error) {
    console.error("Invoice draft deletion failed:", error);
    return NextResponse.json({ error: "Could not finish deleting the draft. Refresh the invoice list and check its current status." }, { status: 500 });
  }
}
