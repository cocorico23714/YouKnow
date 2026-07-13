import type { Article } from "../types";
import { hashId } from "./shared";

const MARKETAUX_BASE = "https://api.marketaux.com/v1/news/all";

interface MarketauxArticle {
  title: string;
  description: string | null;
  url: string;
  image_url: string | null;
  published_at: string; // déjà ISO
  source: string;
}

interface MarketauxResponse {
  data: MarketauxArticle[];
}

// Spécialisé finance/marchés (actions, indices, forex, crypto) — utile
// surtout pour les thèmes liés à l'argent, quasi vide pour un thème comme
// "Sport" ou "Éducation". Tier gratuit ~100 req/jour, sans carte bancaire.
// Si la clé manque, ce fournisseur est simplement désactivé.
export async function fetchMarketaux(query: string, limit = 10): Promise<Article[]> {
  const apiKey = process.env.MARKETAUX_API_KEY;
  if (!apiKey) return [];

  const url = new URL(MARKETAUX_BASE);
  url.searchParams.set("api_token", apiKey);
  url.searchParams.set("search", query);
  url.searchParams.set("language", "en");
  url.searchParams.set("limit", String(limit));

  const res = await fetch(url.toString(), { cache: "no-store" });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Marketaux a répondu ${res.status} ${res.statusText}. ${body.slice(0, 200)}`);
  }

  const data: MarketauxResponse = await res.json();

  return (data.data ?? []).map((a) => ({
    id: hashId(a.url),
    title: a.title,
    description: a.description ?? "",
    url: a.url,
    image: a.image_url ?? undefined,
    publishedAt: a.published_at,
    source: { name: a.source },
    theme: ""
  }));
}