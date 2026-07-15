import type { Article } from "../types";
import { hashId, hostnameFrom } from "./shared";

const CURRENTS_BASE = "https://api.currentsapi.services/v2";
const FETCH_LANGUAGE = "en";

export type CurrentsFetchStrategy =
  | { kind: "category"; value: string }
  | { kind: "search"; value: string };

interface CurrentsArticle {
  title: string;
  description: string;
  url: string;
  author: string | null;
  image: string | null;
  published: string;
}

interface CurrentsResponse {
  status: string;
  news: CurrentsArticle[];
}

function mapArticle(a: CurrentsArticle): Article {
  return {
    id: hashId(a.url),
    title: a.title,
    description: a.description ?? "",
    url: a.url,
    image: a.image && a.image !== "None" ? a.image : undefined,
    publishedAt: a.published,
    source: { name: a.author?.trim() || hostnameFrom(a.url) },
    theme: ""
  };
}

// Récupère la vraie liste des codes pays acceptés par Currents, directement
// depuis l'API — plutôt que de deviner et risquer une erreur 400.
export async function fetchAvailableCountries(): Promise<string[]> {
  const apiKey = process.env.CURRENTS_API_KEY;
  if (!apiKey) throw new Error("CURRENTS_API_KEY manquant.");

  const res = await fetch(`${CURRENTS_BASE}/available/regions?apiKey=${apiKey}`, {
    cache: "no-store"
  });
  if (!res.ok) throw new Error(`Currents API (regions) a répondu ${res.status}.`);

  const data: unknown = await res.json();
  const candidates = ["regions", "countries", "data", "result"] as const;
  let raw: unknown[] = [];
  if (data && typeof data === "object") {
    for (const key of candidates) {
      const value = (data as Record<string, unknown>)[key];
      if (Array.isArray(value)) {
        raw = value;
        break;
      }
    }
  }

  const codes = raw
    .map((v) => (typeof v === "string" ? v : (v as { code?: string })?.code))
    .filter((v): v is string => typeof v === "string" && v.length === 2)
    .map((v) => v.toUpperCase());

  if (codes.length === 0) throw new Error("Liste de pays vide ou format inattendu.");
  return Array.from(new Set(codes)).sort();
}

export async function fetchCurrents(
  fetchStrategy: CurrentsFetchStrategy,
  opts: { pageSize?: number; country?: string } = {}
): Promise<Article[]> {
  const apiKey = process.env.CURRENTS_API_KEY;
  if (!apiKey) return []; // clé absente : fournisseur désactivé, pas d'erreur bloquante

  // Le tier gratuit de Currents refuse tout page_size > 20 (erreur 400
  // INVALID_QUERY sinon) — vérifié via un vrai message d'erreur de l'API.
  const { pageSize = 20, country } = opts;
  const isSearch = fetchStrategy.kind === "search";
  const url = new URL(`${CURRENTS_BASE}/${isSearch ? "search" : "latest-news"}`);
  url.searchParams.set("apiKey", apiKey);
  url.searchParams.set("language", FETCH_LANGUAGE);
  url.searchParams.set("page_size", String(pageSize));
  if (country) url.searchParams.set("country", country);

  if (isSearch) {
    url.searchParams.set("query", fetchStrategy.value);
  } else {
    url.searchParams.set("category", fetchStrategy.value);
  }

  const res = await fetch(url.toString(), { cache: "no-store" });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    // Currents n'accepte qu'une liste fermée de codes pays : repli sans
    // filtre pays plutôt que de faire échouer tout le fournisseur.
    if (res.status === 400 && country && body.includes('"country"')) {
      const retryUrl = new URL(url.toString());
      retryUrl.searchParams.delete("country");
      const retryRes = await fetch(retryUrl.toString(), { cache: "no-store" });
      if (retryRes.ok) {
        const retryData: CurrentsResponse = await retryRes.json();
        return (retryData.news ?? []).map(mapArticle);
      }
    }
    throw new Error(`Currents a répondu ${res.status} ${res.statusText}. ${body.slice(0, 200)}`);
  }

  const data: CurrentsResponse = await res.json();
  return (data.news ?? []).map(mapArticle);
}