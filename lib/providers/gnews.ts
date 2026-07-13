import type { Article } from "../types";

const GNEWS_BASE = "https://gnews.io/api/v4";

interface GNewsArticle {
  title: string;
  description: string;
  content?: string;
  url: string;
  image?: string;
  publishedAt: string;
  source: { name: string; url?: string };
}

interface GNewsResponse {
  totalArticles: number;
  articles: GNewsArticle[];
}

function hashId(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

// Tier gratuit ~100 requêtes/jour, usage non-commercial. Si la clé manque,
// ce fournisseur est simplement désactivé (liste vide) — pas d'erreur
// bloquante, cohérent avec le reste de l'agrégateur.
export async function fetchGNews(query: string, max = 10): Promise<Article[]> {
  const apiKey = process.env.GNEWS_API_KEY;
  if (!apiKey) return [];

  const url = new URL(`${GNEWS_BASE}/search`);
  url.searchParams.set("token", apiKey);
  url.searchParams.set("q", query);
  url.searchParams.set("lang", "en");
  url.searchParams.set("max", String(max));

  const res = await fetch(url.toString(), { cache: "no-store" });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`GNews a répondu ${res.status} ${res.statusText}. ${body.slice(0, 200)}`);
  }

  const data: GNewsResponse = await res.json();

  return (data.articles ?? []).map((a) => ({
    id: hashId(a.url),
    title: a.title,
    description: a.description ?? "",
    url: a.url,
    image: a.image,
    publishedAt: a.publishedAt,
    source: { name: a.source?.name ?? "Source inconnue" },
    theme: ""
  }));
}