import type { Article } from "../types";
import { hashId } from "./shared";

const GDELT_BASE = "https://api.gdeltproject.org/api/v2/doc/doc";
const TIMESPAN = "3d";

interface GdeltArticle {
  url: string;
  title: string;
  seendate: string;
  socialimage?: string;
  domain: string;
}

interface GdeltResponse {
  articles?: GdeltArticle[];
}

function toIsoDate(seendate: string): string {
  const match = seendate.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z?$/);
  if (!match) return new Date().toISOString();
  const [, y, mo, d, h, mi, s] = match;
  const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}Z`;
  const parsed = new Date(iso);
  return isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

// Aucune clé API : sert de source toujours disponible même si Currents ou
// NewsData.io sont en panne ou à quota. Pas de champ description ni de
// filtre pays natif — voir README pour le détail des compromis.
export async function fetchGdelt(query: string, maxrecords = 50): Promise<Article[]> {
  const url = new URL(GDELT_BASE);
  url.searchParams.set("query", query);
  url.searchParams.set("mode", "artlist");
  url.searchParams.set("format", "json");
  url.searchParams.set("maxrecords", String(maxrecords));
  url.searchParams.set("timespan", TIMESPAN);

  const res = await fetch(url.toString(), { cache: "no-store" });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`GDELT a répondu ${res.status} ${res.statusText}. ${body.slice(0, 200)}`);
  }

  const data: GdeltResponse = await res.json();

  return (data.articles ?? []).map((a) => ({
    id: hashId(a.url),
    title: a.title,
    description: "",
    url: a.url,
    image: a.socialimage || undefined,
    publishedAt: toIsoDate(a.seendate),
    source: { name: a.domain },
    theme: ""
  }));
}