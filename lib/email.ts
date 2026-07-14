const RESEND_BASE = "https://api.resend.com/emails";

// Utilise le domaine de test partagé de Resend (onboarding@resend.dev) — pas
// besoin de vérifier ton propre domaine pour un simple formulaire de
// feedback. Tier gratuit : 3000 emails/mois, 100/jour, aucune carte bancaire.
export async function sendFeedbackEmail(params: {
  message: string;
  rating?: string;
  pageContext?: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY manquant. Ajoute ta clé dans .env.local.");
  }

  const to = process.env.FEEDBACK_EMAIL || "youknowall237@gmail.com";

  const res = await fetch(RESEND_BASE, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: "YouKnow Feedback <onboarding@resend.dev>",
      to: [to],
      subject: "Nouveau feedback — YouKnow",
      text: `${params.rating ? `Avis : ${params.rating}\n\n` : ""}${params.message}${
        params.pageContext ? `\n\n— Envoyé depuis : ${params.pageContext}` : ""
      }`
    }),
    cache: "no-store"
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Resend a répondu ${res.status} ${res.statusText}. ${body.slice(0, 200)}`);
  }
}