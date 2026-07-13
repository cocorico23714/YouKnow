import type { Article } from "../types";
import { hashId, hostnameFrom } from "./shared";

const THENEWSAPI_BASE = "https://api.thenewsapi.com/v1/news/all";

interface TheNewsApiArticle {
  title: string;
  description: string | null;
  snippet?: string;
  url: string;
  image_url: string | null;
  published_at: string; // déjà ISO
  source: string;
}

interface TheNewsApiResponse {
  data: TheNewsApiArticle[];
}

// Tier gratuit volontairement limité (~100 req/jour, parfois seulement 3
// articles/requête selon la source consultée) : traité comme un fournisseur
// "d'appoint" dans l'agrégateur, pas comme source principale. Si la clé
// manque, ce fournisseur est simplement désactivé (liste vide).
export async function fetchTheNewsApi(query: string, limit = 10): Promise<Article[]> {
  const apiKey = process.env.THENEWSAPI_KEY;
  if (!apiKey) return [];

  const url = new URL(THENEWSAPI_BASE);
  url.searchParams.set("api_token", apiKey);
  url.searchParams.set("search", query);
  url.searchParams.set("language", "en");
  url.searchParams.set("limit", String(limit));

  const res = await fetch(url.toString(), { cache: "no-store" });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`TheNewsAPI a répondu ${res.status} ${res.statusText}. ${body.slice(0, 200)}`);
  }

  const data: TheNewsApiResponse = await res.json();

  return (data.data ?? []).map((a) => ({
    id: hashId(a.url),
    title: a.title,
    description: a.description ?? a.snippet ?? "",
    url: a.url,
    image: a.image_url ?? undefined,
    publishedAt: a.published_at,
    source: { name: a.source || hostnameFrom(a.url) },
    theme: ""
  }));
}