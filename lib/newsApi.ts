import type { Article } from "./types";
import type { ThemeConfig } from "./themes";
import { fetchCurrents, fetchAvailableCountries } from "./providers/currents";
import { fetchNewsData } from "./providers/newsdata";
import { fetchGdelt } from "./providers/gdelt";
import { fetchTheNewsApi } from "./providers/thenewsapi";
import { fetchMarketaux } from "./providers/marketaux";
import { fetchGNews } from "./providers/gnews";
import { canUseProvider, recordProviderUsage } from "./quota";

export { fetchAvailableCountries };

// L'ordre reflète la taille du budget journalier (voir lib/quota.ts) : les
// fournisseurs à plus gros quota (Currents, NewsData, GDELT) sont appelés
// en premier et contribuent donc à une part bien plus grande du volume total
// d'articles servis chaque jour. Les plus petits (GNews, TheNewsAPI,
// Marketaux, ~100 req/jour) sont automatiquement mis en pause dès que leur
// budget du jour est épuisé — les autres continuent de fonctionner normalement.
const PROVIDERS = [
  { key: "currents", label: "Currents" },
  { key: "newsdata", label: "NewsData.io" },
  { key: "gdelt", label: "GDELT" },
  { key: "gnews", label: "GNews" },
  { key: "thenewsapi", label: "TheNewsAPI" },
  { key: "marketaux", label: "Marketaux" }
] as const;

// Deux articles publiés par des fournisseurs différents peuvent avoir des
// URLs légèrement différentes (tracking params, redirection) : on
// déduplique par URL normalisée ET par titre normalisé pour rattraper les
// cas restants (syndication, republication).
function dedupeArticles(articles: Article[]): Article[] {
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const result: Article[] = [];

  for (const a of articles) {
    const urlKey = a.url
      .replace(/^https?:\/\/(www\.)?/, "")
      .replace(/\/+$/, "")
      .toLowerCase();
    const titleKey = a.title.toLowerCase().trim().slice(0, 60);

    if (seenUrls.has(urlKey) || seenTitles.has(titleKey)) continue;
    seenUrls.add(urlKey);
    seenTitles.add(titleKey);
    result.push(a);
  }

  return result;
}

function mergeAndSort(lists: Article[][], limit = 150): Article[] {
  const merged = dedupeArticles(lists.flat());
  merged.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return merged.slice(0, limit);
}

// Interroge les trois fournisseurs en parallèle. Si l'un échoue (quota
// dépassé, panne, clé absente), les autres continuent de fournir des
// résultats — la page ne casse que si les TROIS échouent en même temps.
async function fetchFromAllProviders(
  currentsFetch: { kind: "category" | "search"; value: string },
  textQuery: string,
  country?: string
): Promise<Article[]> {
  // Chaque fournisseur avec un budget journalier (voir lib/quota.ts) est
  // sauté PROACTIVEMENT s'il est déjà épuisé aujourd'hui — pas d'appel réseau
  // inutile qui échouerait de toute façon, et les fournisseurs encore
  // disponibles prennent le relais automatiquement.
  const callers: Record<(typeof PROVIDERS)[number]["key"], () => Promise<Article[]>> = {
    currents: () => fetchCurrents(currentsFetch, { country }),
    newsdata: () => fetchNewsData(textQuery, { country }),
    gdelt: () => fetchGdelt(textQuery),
    gnews: () => fetchGNews(textQuery),
    thenewsapi: () => fetchTheNewsApi(textQuery),
    marketaux: () => fetchMarketaux(textQuery)
  };

  const active = PROVIDERS.filter((p) => canUseProvider(p.key));
  const skipped = PROVIDERS.filter((p) => !canUseProvider(p.key)).map((p) => p.label);

  const results = await Promise.allSettled(active.map((p) => callers[p.key]()));

  const lists: Article[][] = [];
  const errors: string[] = [];

  results.forEach((r, i) => {
    const provider = active[i];
    if (r.status === "fulfilled") {
      if (r.value.length > 0) {
        lists.push(r.value);
        recordProviderUsage(provider.key);
      }
    } else {
      errors.push(`${provider.label}: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`);
    }
  });

  if (skipped.length > 0) {
    console.log(`[newsApi] fournisseur(s) mis en pause (quota du jour atteint) : ${skipped.join(", ")}`);
  }

  if (lists.length === 0) {
    throw new Error(errors.join(" | ") || "Tous les fournisseurs d'actualités ont échoué.");
  }
  if (errors.length > 0) {
    console.error("[newsApi] fournisseur(s) en échec :", errors.join(" | "));
  }

  return mergeAndSort(lists);
}

export async function fetchNews(theme: ThemeConfig, country?: string): Promise<Article[]> {
  const textQuery = theme.fetch.kind === "search" ? theme.fetch.value : (theme.fallbackQuery ?? theme.label);
  const articles = await fetchFromAllProviders(theme.fetch, textQuery, country);
  return articles.map((a) => ({ ...a, theme: theme.id }));
}

// Recherche libre sur tous les articles (pas liée à un thème précis) : ce
// qui alimente la barre de recherche du site et le chat de découverte.
export async function searchArticles(query: string, country?: string): Promise<Article[]> {
  const articles = await fetchFromAllProviders({ kind: "search", value: query }, query, country);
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
    const articles = await fetchFromAllProviders({ kind: "search", value: keywords }, keywords);
    return articles.slice(0, max).map((a) => ({
      title: a.title,
      url: a.url,
      source: a.source.name
    }));
  } catch {
    return [];
  }
}