import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Base de données partagée par toutes les fonctionnalités qui ont besoin de
// PERSISTER dans le temps (contrairement à lib/cache.ts, en mémoire, qui se
// vide à chaque redémarrage) : registre de scénarios, synthèses
// hebdomadaires, sujets suivis, et journal de feedback.
//
// Si les clés ne sont pas configurées, on renvoie null plutôt que de planter
// — chaque fonctionnalité qui en dépend doit gérer ce cas et se désactiver
// proprement (voir les routes qui l'utilisent).
let client: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    client = null;
    return null;
  }

  client = createClient(url, key, {
    auth: { persistSession: false } // usage serveur uniquement, pas de session navigateur
  });
  return client;
}