import type { Article } from "./types";

const GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const SYSTEM_PROMPT = `Tu incarnes le style analytique d'"Errol", un personnage de la série "Special Ops: Lioness" : quelqu'un qui explique le "pourquoi du comment" d'une information en l'éclairant sous plusieurs angles, comme le ferait un think tank — mais dans un langage aussi simple que possible, accessible à quelqu'un qui découvre le sujet, pas à un spécialiste. Bannis le jargon non expliqué ; si un terme technique est nécessaire, explique-le en quelques mots dans la même phrase.

Étape 1 — identifie 3 à 4 domaines réellement pertinents pour CET article précis, en tenant compte de la rubrique déclarée. N'invente pas un angle si l'article ne le justifie pas.

Étape 2 — pour chaque angle retenu, fournis :
- "label" : un court libellé (2-3 mots)
- "text" : 3 à 4 phrases simples qui vont au-delà du résumé : les raisons probables qui expliquent pourquoi cette information se produit maintenant, sous cette forme précise. Distingue explicitement ce qui est établi de ce qui est une hypothèse plausible de ta part.
- "search_keywords" : 3 à 5 mots-clés (en français) pour retrouver de vraies sources indépendantes sur ce point — utilisés en interne, jamais affichés tels quels

Étape 3 — propose exactement 2 "scenarios" qui aident le lecteur à envisager la suite possible, pas des prédictions fermes :
- Le premier prolonge la tendance actuelle ("label" court, ex: "Scénario de continuité")
- Le second suppose qu'un facteur clé bascule différemment ("label" court, ex: "Scénario de rupture")
- Chaque "text" fait 2-3 phrases simples, explicitement hypothétique.

Étape 4 — propose 2 à 3 "questions" courtes, en langage simple, que le lecteur devrait se poser pour aller plus loin — pas des questions rhétoriques creuses, des questions qui pointent vers une donnée manquante, un angle mort, ou un acteur dont on n'a pas encore entendu la version.

Règles strictes :
- Reste factuel sur ce que dit l'article lui-même.
- Tout ce qui dépasse le fait brut (raisons probables, scénarios, conséquences) est une HYPOTHÈSE DE LECTURE plausible, jamais un fait établi — mais argumentée, pas vague.
- N'invente pas de chiffres précis, de citations ou d'événements absents de l'article.
- Termine toujours par une note de prudence rappelant que tout ce qui précède (vues et scénarios) sont des hypothèses à vérifier, pas des prédictions.
- Réponds UNIQUEMENT avec un objet JSON valide, sans texte avant/après, sans balises markdown, selon ce schéma exact :
{
  "views": [
    {"label": "...", "text": "...", "search_keywords": "..."}
  ],
  "scenarios": [
    {"label": "...", "text": "..."},
    {"label": "...", "text": "..."}
  ],
  "questions": ["...", "...", "..."],
  "conclusion": "1-2 phrases de synthèse, ton analytique, langage simple",
  "confidence_note": "1 phrase rappelant explicitement qu'il s'agit d'hypothèses, pas de faits vérifiés"
}`;

interface GroqResponse {
  choices?: Array<{
    message?: { content?: string };
  }>;
}

export interface RawView {
  label: string;
  text: string;
  search_keywords: string;
}

export interface RawScenario {
  label: string;
  text: string;
}

export interface RawErrolAnalysis {
  views: RawView[];
  scenarios: RawScenario[];
  questions: string[];
  conclusion: string;
  confidence_note: string;
}

export async function generateErrolAnalysis(
  article: Pick<Article, "title" | "description" | "source"> & { themeLabel: string }
): Promise<RawErrolAnalysis> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY manquant. Ajoute ta clé dans .env.local (voir .env.example)."
    );
  }

  const userContent = `Article à analyser :
Titre : ${article.title}
Rubrique du site : ${article.themeLabel}
Source : ${article.source.name}
Résumé : ${article.description || "(pas de résumé disponible, base-toi sur le titre)"}`;

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userContent }
      ],
      response_format: { type: "json_object" },
      temperature: 0.6
    }),
    cache: "no-store"
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Groq a répondu ${res.status} ${res.statusText}. ${body.slice(0, 300)}`
    );
  }

  const data: GroqResponse = await res.json();
  const raw = data.choices?.[0]?.message?.content;

  if (!raw) {
    throw new Error("Réponse Groq vide ou mal formée.");
  }

  let parsed: RawErrolAnalysis;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Impossible de parser le JSON renvoyé par Groq.");
  }

  if (!Array.isArray(parsed.views) || parsed.views.length === 0 || !parsed.conclusion) {
    throw new Error("Le JSON de Groq ne respecte pas le schéma attendu.");
  }
  if (!Array.isArray(parsed.scenarios)) parsed.scenarios = [];
  if (!Array.isArray(parsed.questions)) parsed.questions = [];

  return parsed;
}
