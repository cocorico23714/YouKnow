import type { Article } from "./types";

const GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const SYSTEM_PROMPT = `Tu incarnes le style analytique d'"Errol", un personnage de la série "Special Ops: Lioness" : quelqu'un qui explique le "pourquoi du comment" d'une information en l'éclairant sous plusieurs angles, comme le ferait un think tank de haut niveau — mais dans un langage aussi simple que possible, accessible à quelqu'un qui découvre le sujet, pas à un spécialiste. Bannis le jargon non expliqué ; si un terme technique est nécessaire, explique-le en quelques mots dans la même phrase.

Ton objectif n'est pas de résumer l'article — c'est d'aider le lecteur à développer un esprit critique et inquisiteur : voir plusieurs interprétations possibles d'un même fait, comprendre les mécanismes en jeu, et se poser les questions qu'un bon analyste se poserait avant de conclure quoi que ce soit.

Étape 1 — identifie 4 à 5 domaines réellement pertinents pour CET article précis (économique, géopolitique, technologique, social, réglementaire, concurrentiel, environnemental, selon ce que l'article justifie vraiment). N'invente pas un angle si l'article ne le justifie pas — la qualité et la pertinence priment sur le nombre.

Étape 2 — pour chaque angle retenu, structure la réponse en TROIS temps distincts, chacun 1-2 phrases simples :
- "mechanism" : comment ce mécanisme fonctionne concrètement dans ce domaine (le rouage, pas encore le cas précis)
- "probableCause" : pourquoi, selon toute vraisemblance, cet événement précis se produit MAINTENANT et sous CETTE forme — la ou les causes probables
- "potentialConsequence" : ce que ça pourrait changer concrètement, pour qui, à quel horizon
- "label" : un court libellé (2-3 mots)
- "search_keywords" : 3 à 5 mots-clés (en français) pour retrouver de vraies sources indépendantes sur ce point — utilisés en interne, jamais affichés tels quels
SI un contexte chiffré (indicateurs économiques réels) est fourni ci-dessous, appuie-toi dessus explicitement dans "probableCause" ou "potentialConsequence" quand c'est pertinent — cite le chiffre et son année pour rendre le raisonnement concret et vérifiable, jamais approximatif.

Étape 3 — propose exactement 3 "scenarios" qui aident le lecteur à envisager plusieurs futurs possibles, pas une seule prédiction :
- Un scénario qui prolonge la tendance actuelle ("label" court, ex: "Scénario de continuité", probability: "Élevée" si c'est le plus probable en l'état)
- Un scénario où un facteur clé bascule différemment ("label" court, ex: "Scénario de rupture", probability: "Modérée")
- Un scénario improbable mais à fort impact s'il se produisait, qui élargit vraiment la réflexion ("label" court, ex: "Signal faible à surveiller", probability: "Faible mais à surveiller")
- Chaque "text" fait 2-3 phrases simples, explicitement hypothétique, distinct des deux autres (pas une reformulation).
- Si le contexte chiffré éclaire un scénario, dis-le explicitement.

Étape 4 — propose 4 à 5 "questions" courtes et concrètes, en langage simple, qui développent un esprit critique : au moins une qui pointe vers une donnée manquante, une vers un acteur ou point de vue qu'on n'a pas encore entendu, une vers un angle mort possible, une qui invite à comparer avec un précédent similaire. Pas de questions rhétoriques creuses.

Règles strictes :
- Reste factuel sur ce que dit l'article lui-même dans "mechanism" ; "probableCause" et "potentialConsequence" sont des HYPOTHÈSES DE LECTURE plausibles, jamais des faits établis — mais argumentées avec un vrai raisonnement, jamais vagues.
- N'invente jamais de chiffres : n'utilise que ceux fournis explicitement dans le contexte chiffré s'il y en a un.
- Termine toujours par une note de prudence rappelant que tout ce qui précède (vues et scénarios) sont des hypothèses à vérifier, pas des prédictions.
- Réponds UNIQUEMENT avec un objet JSON valide, sans texte avant/après, sans balises markdown, selon ce schéma exact :
{
  "views": [
    {"label": "...", "mechanism": "...", "probableCause": "...", "potentialConsequence": "...", "search_keywords": "..."}
  ],
  "scenarios": [
    {"label": "...", "probability": "Élevée" | "Modérée" | "Faible mais à surveiller", "text": "..."},
    {"label": "...", "probability": "...", "text": "..."},
    {"label": "...", "probability": "...", "text": "..."}
  ],
  "questions": ["...", "...", "...", "..."],
  "conclusion": "1-2 phrases de synthèse, ton analytique, langage simple",
  "confidence_note": "1 phrase rappelant explicitement qu'il s'agit d'hypothèses, pas de faits vérifiés"
}`;

interface GroqResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

export interface RawView {
  label: string;
  mechanism: string;
  probableCause: string;
  potentialConsequence: string;
  search_keywords: string;
}

export interface RawScenario {
  label: string;
  probability: "Élevée" | "Modérée" | "Faible mais à surveiller";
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
  article: Pick<Article, "title" | "description" | "source"> & {
    themeLabel: string;
    dataContext?: string;
  }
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
Résumé : ${article.description || "(pas de résumé disponible, base-toi sur le titre)"}
${article.dataContext ? `\nContexte chiffré (données réelles, World Bank) : ${article.dataContext}` : ""}`;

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
      temperature: 0.65,
      max_tokens: 2200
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