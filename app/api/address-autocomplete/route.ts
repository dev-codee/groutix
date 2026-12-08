import { NextRequest, NextResponse } from "next/server";
import { getQuoteAddressSuggestions } from "@/lib/addressSuggestions";

export async function GET(req: NextRequest) {
  const input = req.nextUrl.searchParams.get("input")?.trim();
  if (!input || input.length < 3) return NextResponse.json({ predictions: [] });
  const photonEndpoint = process.env.MAP_GEOCODER_URL?.trim() || undefined;
  return NextResponse.json(await getQuoteAddressSuggestions(input.slice(0, 250), photonEndpoint), {
    headers: { "Cache-Control": "no-store" },
  });
}
