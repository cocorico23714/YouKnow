export type UILang = "fr" | "en";

export const UI_LANGS: { code: UILang; label: string }[] = [
  { code: "fr", label: "FR" },
  { code: "en", label: "EN" }
];

type Dict = Record<string, string>;

const fr: Dict = {
  tagline: "L'information, l'analyse détaillée, la connaissance.",
  searchPlaceholder: "Rechercher un mot, une entreprise, un sujet...",
  searchButton: "Chercher",
  resetSearch: "Réinitialiser",
  searchResultsFor: "Résultats pour",
  readArticle: "Lire l'article",
  viewExplanations: "Voir les vues explicatives",
  hideExplanations: "Masquer les vues explicatives",
  reviewExplanations: "Revoir les vues explicatives",
  chatWithErrol: "💬 Discuter avec Errol",
  closeChat: "Fermer la discussion",
  chatPlaceholder: "Ta question...",
  chatSend: "Envoyer",
  chatHint: "Sur cet article et les vues explicatives uniquement.",
  chatEmptyHint: "Pose une question sur cet article ou sur l'une des vues ci-dessus.",
  chatThinking: "Errol réfléchit...",
  loading: "Chargement...",
  noArticlesTheme: "Aucun article trouvé pour ce thème.",
  noArticlesSearch: "Aucun article ne correspond à cette recherche.",
  moreNews: "Plus d'actualités",
  explanationsLabel: "Vues explicatives — adaptées au sujet",
  referencesLabel: "Sur quoi s'appuie cette lecture",
  scenariosLabel: "Scénarios envisageables",
  questionsLabel: "Questions à se poser",
  hypothesisTag: "Hypothèse — à vérifier",
  generatingAnalysis: "Génération des vues explicatives...",
  heroKicker: "Une autre façon de lire l'actualité",
  heroTitle: "L'information seule ne suffit pas à comprendre le monde.",
  heroBody:
    "YouKnow vous donne accès à l'actualité, mais surtout à la manière de la lire : plusieurs angles sur chaque sujet, comme le ferait un think tank, en langage simple — pour vous aider à vous poser les bonnes questions et à envisager ce qui pourrait suivre.",
  pillarAccessTitle: "Accès",
  pillarAccessBody: "Toute l'actualité, par thème, en un seul endroit.",
  pillarAnglesTitle: "Angles multiples",
  pillarAnglesBody: "Chaque sujet lu sous plusieurs perspectives, pas juste résumé.",
  pillarScenariosTitle: "Scénarios",
  pillarScenariosBody: "Des pistes pour anticiper la suite, toujours présentées comme des hypothèses.",
  errorLoadNews: "Impossible de charger les actualités :",
  errorCheckKey: "Vérifie que NEWSDATA_API_KEY est bien défini dans .env.local.",
  translating: "Traduction en cours...",
  discoverButton: "💬 Errol",
  discoverTitle: "Errol — retrouver un article",
  discoverHint: "Parle-moi d'un sujet, d'une personne, d'une entreprise — je retrouve les articles qui en parlent.",
  discoverEmptyHint: "Essaie par exemple : \"Que dit-on sur Mbappé ?\"",
  discoverPlaceholder: "De quoi veux-tu parler ?",
  discoverFoundArticles: "Articles trouvés",
  noArticlesFound: "Aucun article trouvé pour ce sujet.",
  countryAll: "Tous les pays",
  countryLabel: "Pays"
};

const en: Dict = {
  tagline: "Information, in-depth analysis, understanding.",
  searchPlaceholder: "Search a word, a company, a topic...",
  searchButton: "Search",
  resetSearch: "Reset",
  searchResultsFor: "Results for",
  readArticle: "Read the article",
  viewExplanations: "See explanatory views",
  hideExplanations: "Hide explanatory views",
  reviewExplanations: "Show explanatory views again",
  chatWithErrol: "💬 Chat with Errol",
  closeChat: "Close the chat",
  chatPlaceholder: "Your question...",
  chatSend: "Send",
  chatHint: "About this article and its explanatory views only.",
  chatEmptyHint: "Ask a question about this article or one of the views above.",
  chatThinking: "Errol is thinking...",
  loading: "Loading...",
  noArticlesTheme: "No article found for this theme.",
  noArticlesSearch: "No article matches this search.",
  moreNews: "More news",
  explanationsLabel: "Explanatory views — tailored to the topic",
  referencesLabel: "What this reading is based on",
  scenariosLabel: "Possible scenarios",
  questionsLabel: "Questions worth asking",
  hypothesisTag: "Hypothesis — to verify",
  generatingAnalysis: "Generating explanatory views...",
  heroKicker: "A different way to read the news",
  heroTitle: "Information alone isn't enough to understand the world.",
  heroBody:
    "YouKnow gives you access to the news, but more importantly, a way to read it: multiple angles on each topic, the way a think tank would, in plain language — to help you ask the right questions and consider what might come next.",
  pillarAccessTitle: "Access",
  pillarAccessBody: "All the news, by topic, in one place.",
  pillarAnglesTitle: "Multiple angles",
  pillarAnglesBody: "Every topic read from several perspectives, not just summarized.",
  pillarScenariosTitle: "Scenarios",
  pillarScenariosBody: "Ways to anticipate what's next, always framed as hypotheses.",
  errorLoadNews: "Couldn't load the news:",
  errorCheckKey: "Check that NEWSDATA_API_KEY is set in .env.local.",
  translating: "Translating...",
  discoverButton: "💬 Errol",
  discoverTitle: "Errol — find an article",
  discoverHint: "Tell me about a topic, a person, a company — I'll find articles about it.",
  discoverEmptyHint: "Try for example: \"What's being said about Mbappé?\"",
  discoverPlaceholder: "What do you want to talk about?",
  discoverFoundArticles: "Articles found",
  noArticlesFound: "No article found for this topic.",
  countryAll: "All countries",
  countryLabel: "Country"
};

const dictionaries: Record<UILang, Dict> = { fr, en };

export function t(lang: UILang, key: string): string {
  return dictionaries[lang]?.[key] ?? dictionaries.fr[key] ?? key;
}