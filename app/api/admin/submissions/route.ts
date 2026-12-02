import { NextRequest, NextResponse } from "next/server";
import { isMongoConfigured } from "@/lib/mongodb";
import { listSubmissions, parseListParams, createLead } from "@/lib/submissions";
import { isInspectionCompletionMethod } from "@/lib/inspectionCompletion";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  }
  const sp = req.nextUrl.searchParams;
  const params = parseListParams(sp);
  params.dashboard = sp.get("view") === "dashboard";
  params.inbox = sp.get("view") === "inbox";
  const isAll = sp.get("all") === "true";
  params.page = Math.max(1, Number(sp.get("page")) || 1);
  params.pageSize = isAll ? 500 : Math.min(500, Math.max(1, Number(sp.get("pageSize")) || 25));

  const timings: string[] = [];
  params.onTiming = (stage, ms) => timings.push(`${stage};dur=${ms}`);
  try {
    const { items, total } = await listSubmissions(params);
    return NextResponse.json({
      items,
      total,
      page: params.page,
      pageSize: params.pageSize,
    }, { headers: { "Server-Timing": timings.join(", ") } });
  } catch (err: any) {
    console.error("admin/submissions failed:", err);
    return NextResponse.json(
      { error: `Could not load submissions: ${err?.message || "Unknown error"}` },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  }
  try {
    const body = await req.json();
    if (body?.inspectionCompletionMethod !== undefined && (body.status !== "Inspection Completed" || !isInspectionCompletionMethod(body.inspectionCompletionMethod))) {
      return NextResponse.json({ error: "Choose Onsite or Online when completing an inspection." }, { status: 400 });
    }
    const lead = await createLead(body);
    if (!lead) {
      return NextResponse.json({ error: "Could not create lead." }, { status: 500 });
    }
    return NextResponse.json({ item: lead }, { status: 201 });
  } catch (err: any) {
    console.error("admin/submissions POST failed:", err);
    return NextResponse.json(
      { error: `Could not create lead: ${err?.message || "Invalid request"}` },
      { status: 400 }
    );
  }
}

