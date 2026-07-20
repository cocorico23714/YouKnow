import { NextRequest, NextResponse } from "next/server";
import { getPendingScenarios, recordVerdict } from "@/lib/scenarios";
import { searchArticles } from "@/lib/newsApi";

const GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const VERDICT_PROMPT = `Tu es un vérificateur factuel. On te donne un scénario qui avait été envisagé il y a environ deux mois, et des articles d'actualité récents sur le même sujet. Détermine si ce scénario s'est réalisé.

Réponds UNIQUEMENT avec un objet JSON : {"verdict": "réalisé" | "non réalisé" | "incertain", "reasoning": "1-2 phrases expliquant pourquoi, en citant ce que montrent les articles récents"}

Règles :
- "réalisé" seulement si les articles récents confirment clairement que ça s'est produit.
- "non réalisé" seulement si les articles récents montrent clairement le contraire ou l'absence de l'événement attendu.
- "incertain" si les articles récents ne permettent pas de trancher, ou s'il n'y a pas assez d'information — c'est un verdict légitime, ne force jamais une conclusion.`;

async function judgeScenario(
  scenarioText: string,
  articleTitle: string,
  recentHeadlines: string[]
): Promise<{ verdict: "réalisé" | "non réalisé" | "incertain"; reasoning: string }> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY manquant.");

  const userContent = `Article d'origine : ${articleTitle}
Scénario envisagé à l'époque : ${scenarioText}

Titres d'articles récents sur le même sujet :
${recentHeadlines.length > 0 ? recentHeadlines.map((h) => `- ${h}`).join("\n") : "(aucun article récent trouvé)"}`;

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: "system", content: VERDICT_PROMPT },
        { role: "user", content: userContent }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2
    }),
    cache: "no-store"
  });

  if (!res.ok) throw new Error(`Groq a répondu ${res.status}`);
  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content;
  if (!raw) throw new Error("Réponse Groq vide.");

  const parsed = JSON.parse(raw);
  if (!["réalisé", "non réalisé", "incertain"].includes(parsed.verdict)) {
    parsed.verdict = "incertain";
  }
  return parsed;
}

// Appelé par Vercel Cron (voir vercel.json) une fois par jour. Protégé par
// un secret pour éviter que n'importe qui puisse déclencher ces appels
// Groq/Currents à volonté.
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const pending = await getPendingScenarios(10);
  const results: Array<{ id: string; verdict: string }> = [];

  for (const scenario of pending) {
    try {
      const recent = await searchArticles(scenario.article_title.split(" ").slice(0, 6).join(" "));
      const headlines = recent.slice(0, 5).map((a) => a.title);

      const { verdict, reasoning } = await judgeScenario(
        scenario.scenario_text,
        scenario.article_title,
        headlines
      );

      await recordVerdict(scenario.id, verdict, reasoning);
      results.push({ id: scenario.id, verdict });
    } catch (err) {
      console.error(`[cron/verify-scenarios] échec pour ${scenario.id} :`, err);
    }
  }

  return NextResponse.json({ processed: results.length, results });
}