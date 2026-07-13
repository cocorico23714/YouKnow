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

// Récupère la vraie liste des codes pays acceptés par Currents, directement
// depuis l'API — plutôt que de deviner et risquer une erreur 400 avec un
// code non supporté. Cette liste change rarement (voir TTL.COUNTRIES).
export async function fetchAvailableCountries(): Promise<string[]> {
  const apiKey = process.env.CURRENTS_API_KEY;
  if (!apiKey) {
    throw new Error("CURRENTS_API_KEY manquant.");
  }

  const res = await fetch(
    `${CURRENTS_BASE}/available/regions?apiKey=${apiKey}`,
    { cache: "no-store" }
  );

  if (!res.ok) {
    throw new Error(`Currents API (regions) a répondu ${res.status}.`);
  }

  const data: unknown = await res.json();

  // Le nom exact du champ n'est pas garanti par la documentation publique :
  // on cherche défensivement le premier tableau de chaînes plausible.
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

  if (codes.length === 0) {
    throw new Error("Liste de pays vide ou format de réponse inattendu.");
  }

  return Array.from(new Set(codes)).sort();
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
    // Currents n'accepte qu'une liste fermée de codes pays. Si jamais un
    // code passe le filtre du dropdown mais est quand même rejeté (liste
    // qui change, faute de frappe...), on dégrade proprement en relançant
    // la même requête sans le filtre pays plutôt que de casser la page.
    if (res.status === 400 && country && body.includes('"country"')) {
      const retryUrl = new URL(url.toString());
      retryUrl.searchParams.delete("country");
      const retryRes = await fetch(retryUrl.toString(), { cache: "no-store" });
      if (retryRes.ok) {
        const retryData: CurrentsResponse = await retryRes.json();
        return (retryData.news ?? []).map((a) => ({
          id: hashId(a.url),
          title: a.title,
          description: a.description ?? "",
          url: a.url,
          image: a.image && a.image !== "None" ? a.image : undefined,
          publishedAt: a.published,
          source: { name: a.author?.trim() || hostnameFrom(a.url) },
          theme: ""
        }));
      }
    }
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