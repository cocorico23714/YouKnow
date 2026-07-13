import { NextResponse } from "next/server";
import { fetchQuotes, fetchMarketNews } from "@/lib/providers/finnhub";
import { cacheGet, cacheSet, TTL } from "@/lib/cache";

export const dynamic = "force-dynamic";

export async function GET() {
  const cacheKey = "markets-snapshot";
  const cached = cacheGet<{ quotes: Awaited<ReturnType<typeof fetchQuotes>>; news: Awaited<ReturnType<typeof fetchMarketNews>> }>(cacheKey);
  if (cached) {
    return NextResponse.json({ ...cached, cached: true });
  }

  const [quotes, news] = await Promise.all([
    fetchQuotes().catch(() => []),
    fetchMarketNews().catch(() => [])
  ]);

  const result = { quotes, news };
  cacheSet(cacheKey, result, TTL.NEWS);
  return NextResponse.json({ ...result, cached: false });
}