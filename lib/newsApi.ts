import type { Article } from "./types";
import type { ThemeConfig } from "./themes";

const CURRENTS_BASE = "https://api.currentsapi.services/v2";

// La récupération est TOUJOURS en anglais (voir aussi lib/themes.ts) : le
// choix de langue de l'utilisateur ne change jamais quels articles sont
// récupérés, seulement leur traduction à l'affichage (lib/translate.ts).
const FETCH_LANGUAGE = "en";

function hashId(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

function hostnameFrom(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Source inconnue";
  }
}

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

async function queryCurrents(
  fetchStrategy: ThemeConfig["fetch"],
  opts: { pageSize?: number; country?: string } = {}
): Promise<Article[]> {
  const apiKey = process.env.CURRENTS_API_KEY;
  if (!apiKey) {
    throw new Error(
      "CURRENTS_API_KEY manquant. Ajoute ta clé dans .env.local (voir .env.example)."
    );
  }

  const { pageSize = 15, country } = opts;
  const isSearch = fetchStrategy.kind === "search";
  const url = new URL(`${CURRENTS_BASE}/${isSearch ? "search" : "latest-news"}`);
  url.searchParams.set("apiKey", apiKey);
  url.searchParams.set("language", FETCH_LANGUAGE);
  url.searchParams.set("page_size", String(pageSize));
  // Pas de filtre pays par défaut : on omet simplement le paramètre pour
  // couvrir tous les pays. Uniquement ajouté si l'utilisateur en choisit un.
  if (country) url.searchParams.set("country", country);

  if (isSearch) {
    // IMPORTANT : "query" (pas "keywords") pour que la syntaxe booléenne
    // AND/OR/NOT/parenthèses de nos thèmes soit vraiment interprétée comme
    // telle — "keywords" ne fait qu'une recherche de termes simple.
    url.searchParams.set("query", fetchStrategy.value);
  } else {
    url.searchParams.set("category", fetchStrategy.value);
  }

  const res = await fetch(url.toString(), { cache: "no-store" });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Currents API a répondu ${res.status} ${res.statusText}. ${body.slice(0, 200)}`
    );
  }

  const data: CurrentsResponse = await res.json();

  return (data.news ?? []).map((a) => ({
    id: hashId(a.url),
    title: a.title,
    description: a.description ?? "",
    url: a.url,
    // Currents ne renvoie pas de nom de source explicite : on utilise
    // l'auteur s'il existe, sinon le nom de domaine de l'URL en repli.
    image: a.image && a.image !== "None" ? a.image : undefined,
    publishedAt: a.published,
    source: { name: a.author?.trim() || hostnameFrom(a.url) },
    theme: "" // renseigné par l'appelant
  }));
}

export async function fetchNews(theme: ThemeConfig, country?: string): Promise<Article[]> {
  const articles = await queryCurrents(theme.fetch, { country });
  return articles.map((a) => ({ ...a, theme: theme.id }));
}

// Recherche libre sur tous les articles (pas liée à un thème précis) : ce
// qui alimente la barre de recherche du site et le chat de découverte.
export async function searchArticles(query: string, country?: string): Promise<Article[]> {
  const articles = await queryCurrents({ kind: "search", value: query }, { country });
  return articles.map((a) => ({ ...a, theme: "search-results" }));
}

// Récupère 1-2 articles réels correspondant à des mots-clés, pour servir de
// référence à une vue explicative. Ne lance jamais d'exception : en cas
// d'échec, on renvoie une liste vide plutôt que de casser toute l'analyse.
export async function fetchReferences(
  keywords: string,
  max = 2
): Promise<Array<{ title: string; url: string; source: string }>> {
  try {
    const articles = await queryCurrents({ kind: "search", value: keywords }, { pageSize: max });
    return articles.slice(0, max).map((a) => ({
      title: a.title,
      url: a.url,
      source: a.source.name
    }));
  } catch {
    return [];
  }
}