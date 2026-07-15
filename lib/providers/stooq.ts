// Stooq (stooq.com) : source polonaise de données de marché, gratuite,
// SANS clé API. Remplace Finnhub à la demande. Pas d'API officielle
// documentée, mais un endpoint CSV largement utilisé par la communauté
// (notamment via pandas_datareader) : on le consomme directement.
// Couverture de plusieurs bourses mondiales via un petit portefeuille
// d'indices représentatifs plutôt que quelques actions US.
const STOOQ_BASE = "https://stooq.com/q/l/";

export interface IndexQuote {
  symbol: string;
  label: string;
  price: number;
  change: number;
  percentChange: number;
}

// Un indice par grande zone boursière plutôt qu'un unique marché.
const WATCHLIST: { symbol: string; label: string }[] = [
  { symbol: "^spx", label: "S&P 500 (US)" },
  { symbol: "^dji", label: "Dow Jones (US)" },
  { symbol: "^dax", label: "DAX (Allemagne)" },
  { symbol: "^ftse", label: "FTSE 100 (UK)" },
  { symbol: "^nkx", label: "Nikkei 225 (Japon)" },
  { symbol: "^shc", label: "Shanghai Composite (Chine)" }
];

function parseCsvLine(line: string): string[] {
  return line.split(",").map((cell) => cell.replace(/^"|"$/g, "").trim());
}

async function fetchOne(symbol: string, label: string): Promise<IndexQuote> {
  const url = `${STOOQ_BASE}?s=${encodeURIComponent(symbol)}&f=sd2t2ohlc&h&e=csv`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Stooq (${symbol}) a répondu ${res.status}`);

  const text = await res.text();
  const lines = text.trim().split("\n");
  if (lines.length < 2) throw new Error(`Réponse Stooq vide pour ${symbol}`);

  const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const row = parseCsvLine(lines[1]);
  const idx = (col: string) => header.indexOf(col);

  const open = parseFloat(row[idx("open")]);
  const close = parseFloat(row[idx("close")]);
  if (!isFinite(open) || !isFinite(close)) {
    throw new Error(`Données Stooq invalides pour ${symbol} (marché peut-être fermé)`);
  }

  const change = close - open;
  const percentChange = open !== 0 ? (change / open) * 100 : 0;

  return { symbol, label, price: close, change, percentChange };
}

export async function fetchIndexQuotes(): Promise<IndexQuote[]> {
  const results = await Promise.allSettled(
    WATCHLIST.map(({ symbol, label }) => fetchOne(symbol, label))
  );
  return results
    .filter((r): r is PromiseFulfilledResult<IndexQuote> => r.status === "fulfilled")
    .map((r) => r.value);
}