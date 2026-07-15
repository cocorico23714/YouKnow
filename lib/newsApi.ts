import type { Article } from "./types";
import type { ThemeConfig } from "./themes";
import { fetchCurrents, fetchAvailableCountries } from "./providers/currents";

export { fetchAvailableCountries };

// Un seul fournisseur de news : Currents (~1000 req/jour gratuit). Le
// paramètre "country" ici sert au filtre CONTINENT (voir lib/continents.ts) —
// chaque continent est mappé à un pays représentatif transmis à Currents.
export async function fetchNews(theme: ThemeConfig, country?: string): Promise<Article[]> {
  const articles = await fetchCurrents(theme.fetch, { country });
  return articles.map((a) => ({ ...a, theme: theme.id }));
}

export async function searchArticles(query: string, country?: string): Promise<Article[]> {
  const articles = await fetchCurrents({ kind: "search", value: query }, { country });
  return articles.map((a) => ({ ...a, theme: "search-results" }));
}

export async function fetchReferences(
  keywords: string,
  max = 2
): Promise<Array<{ title: string; url: string; source: string }>> {
  try {
    const articles = await fetchCurrents({ kind: "search", value: keywords }, { pageSize: max });
    return articles.slice(0, max).map((a) => ({
      title: a.title,
      url: a.url,
      source: a.source.name
    }));
  } catch {
    return [];
  }
}