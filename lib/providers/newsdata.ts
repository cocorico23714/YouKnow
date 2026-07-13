import type { Article } from "../types";
import { hashId, hostnameFrom } from "./shared";

const NEWSDATA_BASE = "https://newsdata.io/api/1";
const FETCH_LANGUAGE = "en";

interface NewsDataArticle {
  title: string;
  link: string;
  description: string | null;
  pubDate: string;
  image_url: string | null;
  source_name?: string;
  source_id?: string;
}

interface NewsDataResponse {
  status: string;
  results: NewsDataArticle[];
}

function toIsoDate(pubDate: string): string {
  // NewsData.io renvoie "YYYY-MM-DD HH:mm:ss" (UTC) plutôt qu'un ISO strict.
  if (!pubDate) return new Date().toISOString();
  const iso = pubDate.includes("T") ? pubDate : pubDate.replace(" ", "T") + "Z";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

// Si la clé n'est pas configurée, ce fournisseur est traité comme
// "non activé" (liste vide) plutôt qu'en erreur bloquante — permet à
// quelqu'un de n'utiliser que Currents s'il ne veut pas s'inscrire partout.
export async function fetchNewsData(
  query: string,
  opts: { country?: string; pageSize?: number } = {}
): Promise<Article[]> {
  const apiKey = process.env.NEWSDATA_API_KEY;
  if (!apiKey) return [];

  const url = new URL(`${NEWSDATA_BASE}/latest`);
  url.searchParams.set("apikey", apiKey);
  url.searchParams.set("language", FETCH_LANGUAGE);
  url.searchParams.set("q", query);
  if (opts.country) url.searchParams.set("country", opts.country.toLowerCase());

  const res = await fetch(url.toString(), { cache: "no-store" });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`NewsData.io a répondu ${res.status} ${res.statusText}. ${body.slice(0, 200)}`);
  }

  const data: NewsDataResponse = await res.json();

  return (data.results ?? []).map((a) => ({
    id: hashId(a.link),
    title: a.title,
    description: a.description ?? "",
    url: a.link,
    image: a.image_url ?? undefined,
    publishedAt: toIsoDate(a.pubDate),
    source: { name: a.source_name || a.source_id || hostnameFrom(a.link) },
    theme: ""
  }));
}