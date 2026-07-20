import { getSupabase } from "./supabase";
import type { Scenario } from "./types";

const VERIFY_DELAY_DAYS = 60; // délai avant qu'un scénario puisse être vérifié

// Enregistre les scénarios d'une analyse fraîchement générée, pour
// vérification différée. Échec silencieux : le registre est une
// fonctionnalité additive, jamais bloquante pour l'analyse elle-même.
export async function logScenarios(params: {
  articleId: string;
  articleTitle: string;
  articleUrl?: string;
  themeId?: string;
  themeLabel?: string;
  scenarios: Scenario[];
}): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) {
    console.warn(
      "[logScenarios] Supabase non configuré (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY manquants) — scénario non enregistré."
    );
    return;
  }
  if (params.scenarios.length === 0) {
    console.warn("[logScenarios] aucun scénario à enregistrer pour cet article.");
    return;
  }

  const verifyAfter = new Date();
  verifyAfter.setDate(verifyAfter.getDate() + VERIFY_DELAY_DAYS);

  try {
    const { error } = await supabase.from("scenarios").insert(
      params.scenarios.map((s) => ({
        article_id: params.articleId,
        article_title: params.articleTitle,
        article_url: params.articleUrl ?? null,
        theme_id: params.themeId ?? null,
        theme_label: params.themeLabel ?? null,
        label: s.label,
        probability: s.probability,
        scenario_text: s.text,
        verify_after: verifyAfter.toISOString()
      }))
    );
    if (error) {
      console.error("[logScenarios] Supabase a refusé l'insertion :", error.message);
    } else {
      console.log(`[logScenarios] ${params.scenarios.length} scénario(s) enregistré(s) pour "${params.articleTitle}".`);
    }
  } catch (err) {
    console.error("[logScenarios] échec de sauvegarde :", err);
  }
}

export interface ScenarioRecord {
  id: string;
  article_title: string;
  article_url: string | null;
  theme_label: string | null;
  label: string;
  probability: string;
  scenario_text: string;
  created_at: string;
  verified_at: string | null;
  verdict: string | null;
  verdict_reasoning: string | null;
}

// Scénarios dont la date de vérification est passée mais qui n'ont pas
// encore de verdict — consommés par la tâche planifiée de vérification.
export async function getPendingScenarios(limit = 10): Promise<ScenarioRecord[]> {
  const supabase = getSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("scenarios")
    .select("*")
    .is("verdict", null)
    .lte("verify_after", new Date().toISOString())
    .order("verify_after", { ascending: true })
    .limit(limit);

  if (error) {
    console.error("[getPendingScenarios] :", error.message);
    return [];
  }
  return data ?? [];
}

export async function recordVerdict(
  scenarioId: string,
  verdict: "réalisé" | "non réalisé" | "incertain",
  reasoning: string
): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  try {
    await supabase
      .from("scenarios")
      .update({ verdict, verdict_reasoning: reasoning, verified_at: new Date().toISOString() })
      .eq("id", scenarioId);
  } catch (err) {
    console.error("[recordVerdict] :", err);
  }
}

// Tous les scénarios déjà vérifiés (verdict non nul), les plus récents
// d'abord — alimente la page publique du registre.
export async function getVerifiedScenarios(limit = 50): Promise<ScenarioRecord[]> {
  const supabase = getSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("scenarios")
    .select("*")
    .not("verdict", "is", null)
    .order("verified_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[getVerifiedScenarios] :", error.message);
    return [];
  }
  return data ?? [];
}

export interface CalibrationScore {
  totalVerified: number;
  realiseCount: number;
  percentByProbability: Record<string, { total: number; realise: number }>;
}

// Score de calibration global : parmi les scénarios vérifiés, quelle part
// s'est réalisée, ventilée par niveau de probabilité annoncé. C'est la
// preuve chiffrée que les probabilités affichées veulent dire quelque chose.
export async function getCalibrationScore(): Promise<CalibrationScore> {
  const supabase = getSupabase();
  const empty: CalibrationScore = { totalVerified: 0, realiseCount: 0, percentByProbability: {} };
  if (!supabase) return empty;

  const { data, error } = await supabase
    .from("scenarios")
    .select("probability, verdict")
    .not("verdict", "is", null);

  if (error || !data) return empty;

  const byProb: Record<string, { total: number; realise: number }> = {};
  let realiseCount = 0;

  for (const row of data) {
    const prob = row.probability as string;
    if (!byProb[prob]) byProb[prob] = { total: 0, realise: 0 };
    byProb[prob].total += 1;
    if (row.verdict === "réalisé") {
      byProb[prob].realise += 1;
      realiseCount += 1;
    }
  }

  return { totalVerified: data.length, realiseCount, percentByProbability: byProb };
}