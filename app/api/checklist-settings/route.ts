import { NextResponse } from "next/server";
import { getChecklistForm } from "@/lib/checklistFormServer";

export const dynamic = "force-dynamic";

export async function GET() {
  const { job } = await getChecklistForm();
  return NextResponse.json({ settings: job }, { headers: { "Cache-Control": "no-store" } });
}
