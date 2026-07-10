import type { Article } from "./types";

const GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

interface GroqResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

// Filtre a posteriori : la recherche par mots-clés seule laisse parfois
// passer des articles qui mentionnent un terme sans rapport réel avec le
// thème (ex: "energy" dans un contexte totalement différent). On demande
// à Groq de juger la pertinence thématique sur les titres, en une seule
// passe. Dégrade proprement vers la liste complète en cas d'échec — mieux
// vaut un peu de bruit qu'une page vide.
export async function filterRelevantArticles(
  themeLabel: string,
  themeContext: string,
  articles: Article[]
): Promise<Article[]> {
  if (articles.length === 0) return articles;

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return articles; // pas de clé -> pas de filtrage, dégradation silencieuse

  const list = articles
    .map((a, i) => `${i + 1}. ${a.title}`)
    .join("\n");

  const systemPrompt = `Tu tries une liste d'articles pour ne garder que ceux qui appartiennent clairement au thème donné. Thème : "${themeLabel}" — ${themeContext}

Un article ne doit être gardé que s'il concerne réellement ce domaine, pas seulement s'il contient un mot qui y ressemble par coïncidence (ex: un article sur une boisson "énergisante" n'appartient pas au thème "Énergie"). En cas de doute raisonnable, garde l'article plutôt que de le retirer à tort.

Réponds UNIQUEMENT avec un objet JSON de la forme {"keep": [1, 3, 4]}, la liste des numéros à conserver, dans n'importe quel ordre.`;

  try {
    const res = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: list }
        ],
        response_format: { type: "json_object" },
        temperature: 0.1
      }),
      cache: "no-store"
    });

    if (!res.ok) return articles;

    const data: GroqResponse = await res.json();
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) return articles;

    const parsed: { keep?: number[] } = JSON.parse(raw);
    if (!Array.isArray(parsed.keep) || parsed.keep.length === 0) return articles;

    const keepSet = new Set(parsed.keep);
    const filtered = articles.filter((_, i) => keepSet.has(i + 1));

    // Si le filtre a tout éliminé (probable erreur de jugement plutôt que
    // "aucun article pertinent"), on préfère renvoyer la liste d'origine.
    return filtered.length > 0 ? filtered : articles;
  } catch {
    return articles;
  }
}
