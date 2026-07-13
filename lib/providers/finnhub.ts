const FINNHUB_BASE = "https://finnhub.io/api/v1";

export interface Quote {
  symbol: string;
  label: string;
  price: number;
  change: number;
  percentChange: number;
}

export interface MarketNewsItem {
  headline: string;
  url: string;
  source: string;
  datetime: string; // ISO
  image?: string;
}

// Watchlist volontairement court : chaque symbole est un appel séparé sur
// le tier gratuit (pas de endpoint "batch"). Un ticker large ferait exploser
// le nombre d'appels par simple chargement de page.
const WATCHLIST: { symbol: string; label: string }[] = [
  { symbol: "AAPL", label: "Apple" },
  { symbol: "MSFT", label: "Microsoft" },
  { symbol: "GOOGL", label: "Alphabet" },
  { symbol: "AMZN", label: "Amazon" }
];

interface FinnhubQuoteResponse {
  c: number; // current price
  d: number; // change
  dp: number; // percent change
}

export async function fetchQuotes(): Promise<Quote[]> {
  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) return []; // fournisseur désactivé si pas de clé, pas d'erreur bloquante

  const results = await Promise.allSettled(
    WATCHLIST.map(async ({ symbol, label }) => {
      const res = await fetch(`${FINNHUB_BASE}/quote?symbol=${symbol}&token=${apiKey}`, {
        cache: "no-store"
      });
      if (!res.ok) throw new Error(`Finnhub (quote ${symbol}) a répondu ${res.status}`);
      const data: FinnhubQuoteResponse = await res.json();
      return { symbol, label, price: data.c, change: data.d, percentChange: data.dp };
    })
  );

  return results
    .filter((r): r is PromiseFulfilledResult<Quote> => r.status === "fulfilled")
    .map((r) => r.value);
}

interface FinnhubNewsItem {
  headline: string;
  url: string;
  source: string;
  datetime: number; // timestamp Unix (secondes)
  image?: string;
}

// Catégorie fixe côté Finnhub gratuit (pas de recherche par mot-clé libre) :
// on l'utilise donc comme un flux dédié pour le thème "Marchés financiers"
// uniquement, pas comme un fournisseur générique dans l'agrégateur principal.
export async function fetchMarketNews(max = 8): Promise<MarketNewsItem[]> {
  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) return [];

  const res = await fetch(`${FINNHUB_BASE}/news?category=general&token=${apiKey}`, {
    cache: "no-store"
  });
  if (!res.ok) throw new Error(`Finnhub (news) a répondu ${res.status}`);

  const data: FinnhubNewsItem[] = await res.json();
  return data.slice(0, max).map((n) => ({
    headline: n.headline,
    url: n.url,
    source: n.source,
    datetime: new Date(n.datetime * 1000).toISOString(),
    image: n.image || undefined
  }));
}