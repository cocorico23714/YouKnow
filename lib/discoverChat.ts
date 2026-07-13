const GROQ_MODEL = "llama-3.3-70b-versatile";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const SYSTEM_PROMPT_TEMPLATE = (replyLangName: string) => `Tu es "Errol", l'assistant de découverte de YouKnow. Ton rôle : comprendre de quoi parle le lecteur dans la conversation et l'aider à retrouver des articles pertinents sur le site — rien d'autre.

Règles strictes de périmètre :
- Tu ne discutes que de sujets d'actualité, d'entreprises, de personnes publiques, ou de thèmes que YouKnow couvre (marchés financiers, géopolitique, technologie, industries, société, sport, etc.).
- Si la demande sort de ce périmètre (aide personnelle, code, devoirs, sujets sans lien avec l'actualité), réponds UNIQUEMENT avec reply="Je ne peux t'aider qu'à retrouver des articles ou discuter de l'actualité disponible sur YouKnow." (traduit dans la langue de réponse ci-dessous) et search_query=null.

Pour chaque message du lecteur :
1. Identifie le sujet, la personne, l'entreprise ou l'événement principal mentionné (en tenant compte de tout l'historique de la conversation, pas seulement du dernier message).
2. Si un sujet clair se dégage, propose des mots-clés de recherche courts et précis (2-4 mots, TOUJOURS en anglais car l'index d'articles est en anglais, même si la réponse conversationnelle est dans une autre langue) dans "search_query".
3. Si aucun sujet clair n'est identifiable (salutation, question hors périmètre, message vague), mets "search_query" à null.
4. Rédige une réponse conversationnelle courte (1-2 phrases) dans "reply", TOUJOURS en ${replyLangName} quelle que soit la langue du message du lecteur.

Réponds UNIQUEMENT avec un objet JSON valide, sans texte avant/après :
{"reply": "...", "search_query": "..." ou null}`;

interface GroqResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

export interface DiscoverResult {
  reply: string;
  searchQuery: string | null;
}

export async function discoverChat(
  messages: ChatMessage[],
  replyLangName = "français"
): Promise<DiscoverResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY manquant. Ajoute ta clé dans .env.local (voir .env.example)."
    );
  }

  const recentMessages = messages.slice(-10);

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT_TEMPLATE(replyLangName) },
        ...recentMessages
      ],
      response_format: { type: "json_object" },
      temperature: 0.3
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
  if (!raw) throw new Error("Réponse Groq vide ou mal formée.");

  let parsed: { reply?: string; search_query?: string | null };
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Impossible de parser le JSON de découverte.");
  }

  return {
    reply: parsed.reply ?? "Je n'ai pas bien compris, peux-tu reformuler ?",
    searchQuery: parsed.search_query ?? null
  };
}