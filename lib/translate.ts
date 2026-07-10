const GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

const LANG_NAMES: Record<string, string> = {
  fr: "français",
  en: "anglais",
  es: "espagnol",
  de: "allemand"
};

interface GroqResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

// Traduit un tableau de textes en conservant l'ordre et le nombre d'éléments.
// Ne modifie jamais le sens ou les faits : c'est une traduction, pas un résumé.
export async function translateBatch(
  items: string[],
  targetLang: string
): Promise<string[]> {
  if (items.length === 0) return [];

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY manquant. Ajoute ta clé dans .env.local (voir .env.example)."
    );
  }

  const langName = LANG_NAMES[targetLang] ?? targetLang;

  const systemPrompt = `Tu es un traducteur. Traduis chaque élément du tableau JSON fourni vers le ${langName}, sans en changer le sens, sans résumer, sans ajouter ni retirer d'information. Les champs vides restent vides. Réponds UNIQUEMENT avec un objet JSON valide de la forme {"translations": ["...", "..."]}, avec exactement ${items.length} éléments, dans le même ordre que l'entrée.`;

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
        { role: "user", content: JSON.stringify(items) }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2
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
  if (!raw) throw new Error("Réponse de traduction vide ou mal formée.");

  let parsed: { translations?: string[] };
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Impossible de parser le JSON de traduction.");
  }

  if (!Array.isArray(parsed.translations) || parsed.translations.length !== items.length) {
    // Dégradation propre : on renvoie l'original plutôt que de casser l'affichage.
    return items;
  }

  return parsed.translations;
}
