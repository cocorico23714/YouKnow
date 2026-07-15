const WEB3FORMS_BASE = "https://api.web3forms.com/submit";

// Web3Forms : gratuit, sans domaine à vérifier (contrairement à Resend, qui
// exige un domaine possédé par toi pour envoyer à autre chose qu'à l'email
// du compte lui-même — c'était la cause exacte de l'échec précédent).
// La clé d'accès est obtenue en s'inscrivant sur web3forms.com avec l'email
// de destination (youknowall237@gmail.com) — elle est publique par design,
// pas un secret (voir leur FAQ), donc aucun risque à l'avoir côté serveur.
export async function sendFeedbackEmail(params: {
  message: string;
  category: string;
  rating?: string;
  pageContext?: string;
}): Promise<{ identifiant: string }> {
  const accessKey = process.env.WEB3FORMS_ACCESS_KEY;
  if (!accessKey) {
    throw new Error("WEB3FORMS_ACCESS_KEY manquant. Ajoute ta clé dans .env.local.");
  }

  const identifiant = Math.random().toString(36).slice(2, 8).toUpperCase();
  const date = new Date().toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
  const subject = `FEED-BACK ${identifiant} - ${date} - ${params.category}`;

  const res = await fetch(WEB3FORMS_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      access_key: accessKey,
      subject,
      message: `Identifiant : ${identifiant}\nDate : ${date}\nCatégorie : ${params.category}${
        params.rating ? `\nAvis : ${params.rating}` : ""
      }\n\n${params.message}${params.pageContext ? `\n\n— Envoyé depuis : ${params.pageContext}` : ""}`
    }),
    cache: "no-store"
  });

  const json = await res.json().catch(() => null);

  if (!res.ok || !json?.success) {
    throw new Error(`Web3Forms a répondu ${res.status}. ${json?.message ?? "Erreur inconnue"}`);
  }

  return { identifiant };
}