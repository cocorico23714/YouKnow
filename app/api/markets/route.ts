import { NextResponse } from "next/server";
import { fetchIndexQuotes } from "@/lib/providers/stooq";
import { cacheGet, cacheSet, TTL } from "@/lib/cache";

export const dynamic = "force-dynamic";

export async function GET() {
  const cacheKey = "markets-snapshot";
  const cached = cacheGet<Awaited<ReturnType<typeof fetchIndexQuotes>>>(cacheKey);
  if (cached) {
    return NextResponse.json({ quotes: cached, cached: true });
  }

  const quotes = await fetchIndexQuotes().catch(() => []);
  cacheSet(cacheKey, quotes, TTL.NEWS);
  return NextResponse.json({ quotes, cached: false });
}