import { NextRequest, NextResponse } from "next/server";
import { getAddressSuggestions } from "@/lib/addressSuggestions";

export async function GET(req: NextRequest) {
  const input = req.nextUrl.searchParams.get("input")?.trim();
  if (!input || input.length < 3) return NextResponse.json({ predictions: [] });
  const photonEndpoint = process.env.MAP_GEOCODER_URL?.trim() || undefined;
  return NextResponse.json(await getAddressSuggestions(input.slice(0, 250), undefined, photonEndpoint), {
    headers: { "Cache-Control": "no-store" },
  });
}
