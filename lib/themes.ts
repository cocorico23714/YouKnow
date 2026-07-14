import type { ThemeId } from "./types";

// Les requêtes sont en anglais car la récupération des articles est fixée
// en anglais (voir FETCH_LANGUAGE dans lib/newsApi.ts) — l'affichage est
// traduit séparément selon la langue choisie (voir lib/translate.ts).
// Currents API v2 n'a que ~16 catégories natives fixes. La plupart de nos
// thèmes n'en ont pas d'équivalent direct : ils passent par une recherche
// booléenne (kind: "search", via le paramètre `query` de Currents, qui
// supporte AND/OR/NOT/parenthèses — contrairement à son paramètre
// `keywords` qui ne fait qu'une recherche de termes simple).
export type ThemeFetchStrategy =
  | {
      kind: "category";
      value:
        | "general"
        | "sport"
        | "health"
        | "education"
        | "labour"
        | "real_estate"
        | "politics_government"
        | "economy_business_finance";
    }
  | { kind: "search"; value: string };

export interface ThemeConfig {
  id: ThemeId;
  label: string;
  group: string;
  bg: string;
  text: string;
  fetch: ThemeFetchStrategy;
  // Texte de recherche en anglais utilisé par NewsData.io et GDELT, qui
  // n'ont pas le même vocabulaire de catégories que Currents. Uniquement
  // nécessaire pour les thèmes en kind:"category" (les thèmes en
  // kind:"search" réutilisent déjà fetch.value pour les trois fournisseurs).
  fallbackQuery?: string;
  // Codes d'indicateurs World Bank pertinents pour ce thème (voir
  // lib/providers/worldbank.ts) — injectés dans le prompt Groq pour ancrer
  // l'analyse sur de vrais chiffres, et affichés dans l'instantané
  // économique le cas échéant.
  dataIndicators?: string[];
  dataCountryDefault?: string;
  // Codes OMS (Global Health Observatory) complémentaires — uniquement
  // pertinents pour les thèmes santé, voir lib/providers/who.ts.
  whoIndicators?: string[];
  // Si vrai, les cotations boursières (Finnhub) sont ajoutées au contexte
  // chiffré envoyé à l'IA pour ce thème.
  includeMarketQuotes?: boolean;
  context: string;
}

const COLORS = {
  neutral: { bg: "#F1EFE4", text: "#2C2C2A" },
  finance: { bg: "#CFF3E7", text: "#04342C" },
  economy: { bg: "#FCE4B8", text: "#412402" },
  strategy: { bg: "#E0DCFF", text: "#26215C" },
  tech: { bg: "#CFE6FB", text: "#042C53" },
  industry: { bg: "#FADCE9", text: "#4B1528" },
  society: { bg: "#FBD9D9", text: "#501313" },
  sport: { bg: "#D9F0C4", text: "#173404" },
  data: { bg: "#D8EAF5", text: "#0B3A54" }
};

export const GROUP_ORDER = [
  "Vue d'ensemble",
  "Marchés & finance",
  "Économie",
  "Entreprise & stratégie",
  "Technologie & sécurité",
  "Industries",
  "Société & politique",
  "Données & développement",
  "Sport"
];

export const THEMES: ThemeConfig[] = [
  {
    id: "latest",
    label: "À la une",
    group: "Vue d'ensemble",
    ...COLORS.neutral,
    fetch: { kind: "category", value: "general" },
    fallbackQuery: "(world OR politics OR business OR technology OR breaking news)",
    context:
      "Le fil des nouvelles qui font l'actualité aujourd'hui, tous domaines confondus — utile pour repérer rapidement ce qui bouge avant de creuser un thème en particulier."
  },

  // Marchés & finance
  { id: "marches-financiers", label: "Marchés financiers", group: "Marchés & finance", ...COLORS.finance,
    fetch: { kind: "search", value: "(\"stock market\" OR \"financial markets\" OR \"wall street\" OR \"stock indices\")" },
    includeMarketQuotes: true,
    context: "Les marchés financiers reflètent en temps réel la confiance des investisseurs dans l'économie mondiale : taux d'intérêt, tensions géopolitiques et résultats d'entreprises s'y répercutent presque instantanément. Comprendre leurs mouvements aide à anticiper des effets bien au-delà de la finance, jusqu'aux prix à la consommation et à l'emploi." },
  { id: "banques-centrales", label: "Banques centrales", group: "Marchés & finance", ...COLORS.finance,
    fetch: { kind: "search", value: "(\"central bank\" OR \"interest rates\" OR \"monetary policy\" OR \"federal reserve\")" },
    context: "Les banques centrales (Fed, BCE, banques nationales) fixent les taux d'intérêt qui influencent le coût du crédit partout dans le monde. Leurs décisions, souvent perçues comme techniques, déterminent en réalité le pouvoir d'achat des ménages et la capacité des entreprises à investir." },
  { id: "fraude-financiere", label: "Détection de fraude financière", group: "Marchés & finance", ...COLORS.finance,
    fetch: { kind: "search", value: "(\"financial fraud\" OR \"money laundering\" OR \"financial crime\")" },
    context: "La fraude financière et le blanchiment d'argent minent la confiance dans le système bancaire et coûtent chaque année des centaines de milliards de dollars à l'économie mondiale. Les régulateurs renforcent continuellement leurs outils de détection face à des techniques de plus en plus sophistiquées et transnationales." },
  { id: "assurance", label: "Assurance", group: "Marchés & finance", ...COLORS.finance,
    fetch: { kind: "search", value: "(\"insurance industry\" OR insurers OR \"insurance market\")" },
    context: "Le secteur de l'assurance mutualise les risques individuels et collectifs, de la santé aux catastrophes naturelles. Il fait face à une pression croissante liée au changement climatique, qui rend certains risques de plus en plus difficiles à modéliser et à assurer." },
  { id: "banque-detail", label: "Banque de détail", group: "Marchés & finance", ...COLORS.finance,
    fetch: { kind: "search", value: "(\"retail banking\" OR \"commercial banks\" OR \"consumer banking\")" },
    context: "La banque de détail — comptes courants, crédits immobiliers, épargne — touche directement la vie quotidienne de milliards de personnes. Elle est bousculée par la concurrence des néobanques et par la question de l'inclusion financière dans les pays en développement." },
  { id: "banque-investissement", label: "Banque d'investissement", group: "Marchés & finance", ...COLORS.finance,
    fetch: { kind: "search", value: "(\"investment banking\" OR \"mergers and acquisitions\" OR \"M&A deals\")" },
    context: "La banque d'investissement organise les fusions, acquisitions et levées de capitaux qui redessinent le paysage économique mondial. Ses décisions influencent la concentration industrielle et la répartition du pouvoir économique entre grandes entreprises." },
  { id: "capital-risque", label: "Capital-risque (Venture Capital)", group: "Marchés & finance", ...COLORS.finance,
    fetch: { kind: "search", value: "(\"venture capital\" OR \"startup funding\" OR \"VC investment\")" },
    context: "Le capital-risque finance les startups à fort potentiel avant qu'elles ne soient rentables, pariant sur une poignée de réussites pour compenser de nombreux échecs. Ses cycles d'investissement influencent directement le rythme de l'innovation technologique mondiale." },
  { id: "private-equity", label: "Private Equity", group: "Marchés & finance", ...COLORS.finance,
    fetch: { kind: "search", value: "(\"private equity\" OR \"leveraged buyout\" OR \"investment fund\")" },
    context: "Le private equity rachète des entreprises non cotées pour en restructurer la stratégie et la revendre avec profit. Son influence grandissante sur des pans entiers de l'économie (santé, immobilier, industrie) suscite un débat croissant sur ses effets à long terme sur l'emploi et les prix." },
  { id: "gestion-risques", label: "Gestion des risques", group: "Marchés & finance", ...COLORS.finance,
    fetch: { kind: "search", value: "(\"risk management\" OR \"enterprise risk\" OR \"corporate risk\")" },
    context: "La gestion des risques vise à anticiper l'imprévisible — crises financières, cyberattaques, catastrophes naturelles — avant qu'il ne frappe une organisation. Elle est devenue centrale à mesure que les chaînes économiques mondiales se sont complexifiées et interconnectées." },

  // Économie
{ id: "economie-mondiale", label: "Économie mondiale", group: "Économie", ...COLORS.economy,
    fetch: { kind: "category", value: "economy_business_finance" },
    fallbackQuery: "(world economy OR global economy OR economic growth)",
    dataIndicators: ["NY.GDP.MKTP.KD.ZG", "FP.CPI.TOTL.ZG", "SL.UEM.TOTL.ZS"],
    dataCountryDefault: "WLD",
    context: "L'économie mondiale est un système de vases communicants : une récession dans une grande puissance, une pénurie de matières premières ou une guerre commerciale se répercutent presque partout. Suivre ses grands indicateurs aide à comprendre les tendances de fond qui façonnent l'actualité économique locale." },
{ id: "economie-africaine", label: "Économie africaine", group: "Économie", ...COLORS.economy,
    fetch: { kind: "search", value: "(\"African economy\" OR \"Africa markets\" OR \"African growth\")" },
    dataIndicators: ["NY.GDP.MKTP.KD.ZG", "SI.POV.DDAY", "SP.POP.GROW"],
    dataCountryDefault: "SSF",
    context: "L'Afrique compte parmi les régions à la croissance démographique et économique la plus rapide au monde, mais reste confrontée à des défis d'infrastructure, de dette et de dépendance aux matières premières. Ses trajectoires économiques divergentes d'un pays à l'autre en font une région à suivre de près plutôt qu'un bloc uniforme." },
{ id: "economie-cameroun", label: "Économie du Cameroun", group: "Économie", ...COLORS.economy,
    fetch: { kind: "search", value: "(\"Cameroon economy\" OR \"Cameroon finance\" OR \"Cameroon investment\")" },
    dataIndicators: ["NY.GDP.MKTP.KD.ZG", "FP.CPI.TOTL.ZG", "SL.UEM.TOTL.ZS"],
    dataCountryDefault: "CM",
    context: "Le Cameroun, souvent qualifié d'\"Afrique en miniature\" pour la diversité de son économie (pétrole, agriculture, services), reste marqué par des enjeux de diversification économique et de gouvernance. Sa position en Afrique centrale en fait aussi un acteur clé des dynamiques régionales." },
  { id: "commerce-international", label: "Commerce international", group: "Économie", ...COLORS.economy,
    fetch: { kind: "search", value: "(\"international trade\" OR exports OR imports OR \"trade agreement\")" },
    context: "Le commerce international relie les économies à travers les échanges de biens et services, mais aussi à travers les tensions tarifaires et les accords commerciaux qui redéfinissent régulièrement ces échanges. Les décisions prises par quelques grandes puissances commerciales ont des répercussions bien au-delà de leurs frontières." },
  { id: "negociation-internationale", label: "Négociation internationale", group: "Économie", ...COLORS.economy,
    fetch: { kind: "search", value: "(\"international negotiation\" OR \"economic diplomacy\" OR \"bilateral agreement\")" },
    context: "La négociation internationale — commerciale, diplomatique, climatique — est le terrain où se jouent des compromis entre intérêts nationaux souvent contradictoires. Ses résultats, ou ses échecs, façonnent durablement les relations entre pays et les règles du jeu économique mondial." },

  // Entreprise & stratégie
  { id: "intelligence-economique", label: "Intelligence économique", group: "Entreprise & stratégie", ...COLORS.strategy,
    fetch: { kind: "search", value: "(\"economic intelligence\" OR \"competitive intelligence\" OR \"strategic monitoring\")" },
    context: "L'intelligence économique consiste à collecter et analyser l'information stratégique (marchés, concurrents, réglementation) pour éclairer la décision des entreprises et des États. Elle est devenue un enjeu de souveraineté à mesure que l'information elle-même est disputée entre puissances économiques." },
  { id: "business-intelligence", label: "Business Intelligence", group: "Entreprise & stratégie", ...COLORS.strategy,
    fetch: { kind: "search", value: "(\"business intelligence\" OR \"data analytics\" OR \"corporate analytics\")" },
    context: "La business intelligence transforme les données massives des entreprises en indicateurs exploitables pour la décision. Son adoption croissante redéfinit la manière dont les organisations anticipent leurs marchés plutôt que de simplement réagir à eux." },
  { id: "strategie-entreprise", label: "Stratégie d'entreprise", group: "Entreprise & stratégie", ...COLORS.strategy,
    fetch: { kind: "search", value: "(\"corporate strategy\" OR \"business strategy\" OR restructuring)" },
    context: "La stratégie d'entreprise détermine comment une organisation choisit de croître, se restructurer ou se réinventer face à la concurrence. Les grandes décisions stratégiques ont souvent des répercussions directes sur l'emploi et les écosystèmes économiques locaux." },
  { id: "marketing-strategique", label: "Marketing stratégique", group: "Entreprise & stratégie", ...COLORS.strategy,
    fetch: { kind: "search", value: "(\"strategic marketing\" OR branding OR \"advertising campaign\")" },
    context: "Le marketing stratégique façonne la manière dont les entreprises se positionnent et captent l'attention dans un environnement saturé d'informations. Ses évolutions (données personnelles, influence, IA) posent aussi des questions grandissantes sur la vie privée et la manipulation de l'attention." },
  { id: "entrepreneuriat-innovation", label: "Entrepreneuriat et innovation", group: "Entreprise & stratégie", ...COLORS.strategy,
    fetch: { kind: "search", value: "(entrepreneurship OR startups OR innovation)" },
    context: "L'entrepreneuriat et l'innovation restent des moteurs majeurs de création d'emplois et de transformation économique. Leur dynamisme varie fortement selon l'accès au financement, à l'éducation et à un cadre réglementaire favorable d'un pays à l'autre." },
{ id: "ressources-humaines", label: "Ressources humaines", group: "Entreprise & stratégie", ...COLORS.strategy,
    fetch: { kind: "category", value: "labour" },
    fallbackQuery: "(human resources OR workforce OR labor market)",
    dataIndicators: ["SL.UEM.TOTL.ZS", "SL.TLF.CACT.FE.ZS"],
    dataCountryDefault: "WLD",
    context: "Les ressources humaines gèrent la relation entre les organisations et leur capital le plus précieux : les personnes. Le sujet est aujourd'hui traversé par des tensions de fond — télétravail, pénuries de talents, automatisation de certains métiers." },

  // Technologie & sécurité
  { id: "intelligence-artificielle", label: "Intelligence artificielle", group: "Technologie & sécurité", ...COLORS.tech,
    fetch: { kind: "search", value: "(\"artificial intelligence\" OR AI OR \"machine learning\")" },
    context: "L'intelligence artificielle redéfinit rapidement des secteurs entiers, de la santé à la finance, tout en soulevant des questions majeures sur l'emploi, la régulation et la concentration du pouvoir technologique entre quelques acteurs. Sa vitesse de développement dépasse souvent celle des cadres réglementaires censés l'encadrer." },
  { id: "cybersecurite", label: "Cybersécurité", group: "Technologie & sécurité", ...COLORS.tech,
    fetch: { kind: "search", value: "(cybersecurity OR hacking OR ransomware OR \"data breach\")" },
    context: "La cybersécurité est devenue un enjeu de sécurité nationale à part entière, à mesure que les infrastructures critiques (énergie, santé, finance) dépendent de systèmes numériques vulnérables. Les attaques, de plus en plus sophistiquées, ciblent aussi bien des États que des entreprises et des particuliers." },
  { id: "telecommunications", label: "Télécommunications", group: "Technologie & sécurité", ...COLORS.tech,
    fetch: { kind: "search", value: "(telecommunications OR \"telecom operators\" OR \"5G network\")" },
    context: "Les télécommunications forment l'infrastructure invisible qui connecte l'économie mondiale — réseaux mobiles, câbles sous-marins, satellites. Les investissements dans la 5G et au-delà redessinent aussi des rapports de force géopolitiques autour des équipementiers et des standards techniques." },

  // Industries
  { id: "supply-chain", label: "Supply Chain et logistique", group: "Industries", ...COLORS.industry,
    fetch: { kind: "search", value: "(\"supply chain\" OR logistics OR \"global shipping\")" },
    context: "Les chaînes d'approvisionnement mondiales relient production et consommation à travers des réseaux complexes et souvent fragiles, comme l'a révélé la pandémie de Covid-19. Une perturbation localisée peut aujourd'hui se propager à l'échelle planétaire en quelques semaines." },
  { id: "immobilier", label: "Immobilier", group: "Industries", ...COLORS.industry,
    fetch: { kind: "category", value: "real_estate" },
    fallbackQuery: "(real estate OR housing market OR property prices)",
    context: "Le marché immobilier reflète à la fois la santé économique locale et des dynamiques mondiales — taux d'intérêt, investissement étranger, urbanisation. Ses cycles influencent directement l'accès au logement, un enjeu social de plus en plus tendu dans de nombreuses grandes villes." },
{ id: "sante-pharma", label: "Santé et industrie pharmaceutique", group: "Industries", ...COLORS.industry,
    fetch: { kind: "category", value: "health" },
    fallbackQuery: "(pharmaceutical industry OR healthcare OR drug approval)",
    dataIndicators: ["SP.DYN.LE00.IN"],
    dataCountryDefault: "WLD",
    whoIndicators: ["MDG_0000000026", "WHS4_100"],
    context: "L'industrie pharmaceutique et le secteur de la santé équilibrent en permanence innovation médicale, coûts de recherche et accès aux traitements. Les enjeux de propriété intellectuelle et de prix des médicaments restent une source de tension récurrente entre pays riches et pays en développement." },
  { id: "ecommerce", label: "E-commerce", group: "Industries", ...COLORS.industry,
    fetch: { kind: "search", value: "(e-commerce OR \"online retail\" OR \"online shopping\")" },
    context: "Le e-commerce a transformé les habitudes de consommation mondiales, redistribuant le pouvoir entre grandes plateformes, commerces traditionnels et producteurs locaux. Sa croissance continue de poser des questions logistiques, fiscales et concurrentielles encore largement non résolues." },
  { id: "industrie-manufacturiere", label: "Industrie manufacturière", group: "Industries", ...COLORS.industry,
    fetch: { kind: "search", value: "(\"manufacturing industry\" OR factories OR \"industrial production\")" },
    context: "L'industrie manufacturière reste un pilier de nombreuses économies, mais elle est profondément transformée par l'automatisation, la relocalisation post-pandémie et la transition énergétique. Ses choix de localisation influencent directement l'emploi industriel à l'échelle mondiale." },
  { id: "agriculture", label: "Agriculture et agroalimentaire", group: "Industries", ...COLORS.industry,
    fetch: { kind: "search", value: "(agriculture OR farming OR agribusiness OR \"crop harvest\")" },
    context: "L'agriculture et l'agroalimentaire doivent nourrir une population mondiale croissante tout en s'adaptant au changement climatique, qui bouleverse déjà les rendements dans plusieurs régions clés. Les tensions sur les prix alimentaires ont aussi des répercussions politiques et sociales directes." },
  { id: "transport-aviation", label: "Transport et aviation", group: "Industries", ...COLORS.industry,
    fetch: { kind: "search", value: "(aviation OR \"air travel\" OR airlines)" },
    context: "Le transport et l'aviation sont à la fois des indicateurs de la santé économique mondiale et des secteurs sous pression pour réduire leur empreinte carbone. Les tensions géopolitiques et les prix de l'énergie influencent directement le coût et la disponibilité des liaisons internationales." },
  { id: "industrie-miniere", label: "Industrie minière", group: "Industries", ...COLORS.industry,
    fetch: { kind: "search", value: "(\"mining industry\" OR \"mineral extraction\" OR \"mining companies\")" },
    context: "L'industrie minière extrait les matières premières indispensables à la transition énergétique et aux technologies numériques. Sa concentration géographique dans quelques pays en fait un enjeu géopolitique et environnemental majeur, souvent conflictuel." },
  { id: "luxe-consommation", label: "Luxe et biens de consommation", group: "Industries", ...COLORS.industry,
    fetch: { kind: "search", value: "(\"luxury goods\" OR \"consumer brands\" OR \"luxury market\")" },
    context: "L'industrie du luxe est un baromètre sensible de la confiance économique des classes aisées mondiales, en particulier en Chine et aux États-Unis. Ses stratégies de marque et de rareté façonnent aussi des tendances culturelles bien au-delà de ses clients directs." },
  { id: "retail", label: "Retail (distribution)", group: "Industries", ...COLORS.industry,
    fetch: { kind: "search", value: "(\"retail industry\" OR retailers OR \"store chains\")" },
    context: "Le retail traditionnel doit constamment se réinventer face à la concurrence du commerce en ligne, tout en restant un employeur majeur dans de nombreux pays. Ses transformations redéfinissent la relation entre marques et consommateurs." },

  // Société & politique
  { id: "geopolitique", label: "Géopolitique", group: "Société & politique", ...COLORS.society,
    fetch: { kind: "search", value: "(geopolitics OR \"international relations\" OR \"global tensions\")" },
    context: "La géopolitique étudie comment la puissance, les ressources et la géographie façonnent les relations entre États. Les tensions actuelles entre grandes puissances redessinent des alliances et des chaînes d'approvisionnement entières, avec des répercussions économiques directes bien au-delà des zones de conflit." },
  { id: "politique-publique", label: "Politique publique", group: "Société & politique", ...COLORS.society,
    fetch: { kind: "category", value: "politics_government" },
    fallbackQuery: "(public policy OR government legislation OR public administration)",
    context: "La politique publique traduit les choix de société en lois, budgets et régulations concrètes. Ses décisions, souvent techniques en apparence, déterminent des enjeux aussi fondamentaux que l'accès aux soins, l'éducation ou la fiscalité." },
  { id: "defense-militaire", label: "Défense et industrie militaire", group: "Société & politique", ...COLORS.society,
    fetch: { kind: "search", value: "(\"defense industry\" OR military OR \"arms industry\")" },
    context: "L'industrie de la défense est à la fois un secteur économique stratégique et un instrument de politique étrangère pour de nombreux États. Les tensions géopolitiques actuelles ont relancé les budgets militaires dans plusieurs régions du monde." },
  { id: "medias-communication", label: "Médias et communication", group: "Société & politique", ...COLORS.society,
    fetch: { kind: "search", value: "(\"media industry\" OR journalism OR \"communications industry\")" },
    context: "Les médias et l'industrie de la communication façonnent la manière dont l'information circule et dont l'opinion publique se forme. Leur transformation numérique redéfinit profondément qui détient l'attention du public." },
{ id: "education", label: "Éducation", group: "Société & politique", ...COLORS.society,
    fetch: { kind: "category", value: "education" },
    fallbackQuery: "(education OR schools OR higher education)",
    dataIndicators: ["SE.ADT.LITR.ZS"],
    dataCountryDefault: "WLD",
    context: "L'éducation conditionne la compétitivité économique future des nations autant que la mobilité sociale individuelle. Elle est traversée par des débats sur le numérique, les inégalités d'accès et l'adaptation des compétences aux métiers de demain." },
{ id: "energie", label: "Énergie", group: "Société & politique", ...COLORS.society,
    fetch: { kind: "search", value: "(energy OR oil OR \"natural gas\" OR electricity OR \"renewable energy\")" },
    dataIndicators: ["EG.FEC.RNEW.ZS", "EN.ATM.CO2E.PC"],
    dataCountryDefault: "WLD",
    context: "L'énergie est au cœur des tensions géopolitiques et de la transition climatique mondiale, entre dépendance aux hydrocarbures et accélération des renouvelables. Les décisions prises aujourd'hui engagent des équilibres économiques et environnementaux pour plusieurs décennies." },

  // Données & développement — thèmes adossés directement à des indicateurs
  // World Bank réels, en plus des articles d'actualité.
  { id: "demographie", label: "Démographie", group: "Données & développement", ...COLORS.data,
    fetch: { kind: "search", value: "(\"population growth\" OR \"life expectancy\" OR demographics)" },
    dataIndicators: ["SP.POP.GROW", "SP.DYN.LE00.IN"],
    dataCountryDefault: "WLD",
    context: "La démographie — croissance de la population, espérance de vie, vieillissement — façonne les besoins futurs en emploi, retraites et infrastructures. Les trajectoires démographiques très différentes entre pays riches (vieillissement) et pays en développement (population jeune et croissante) redessinent les équilibres économiques mondiaux." },
  { id: "environnement-climat", label: "Environnement et climat", group: "Données & développement", ...COLORS.data,
    fetch: { kind: "search", value: "(\"climate change\" OR emissions OR \"renewable energy\" OR \"carbon footprint\")" },
    dataIndicators: ["EN.ATM.CO2E.PC", "EG.FEC.RNEW.ZS"],
    dataCountryDefault: "WLD",
    context: "Le changement climatique et la transition énergétique sont désormais des enjeux économiques directs, pas seulement environnementaux — coûts d'adaptation, nouvelles industries vertes, tensions commerciales autour des technologies propres. Les écarts d'émissions par habitant entre pays restent un point de friction diplomatique majeur." },
  { id: "pauvrete-developpement", label: "Pauvreté et développement humain", group: "Données & développement", ...COLORS.data,
    fetch: { kind: "search", value: "(poverty OR \"human development\" OR \"extreme poverty\" OR inequality)" },
    dataIndicators: ["SI.POV.DDAY", "SE.ADT.LITR.ZS"],
    dataCountryDefault: "WLD",
    context: "La réduction de la pauvreté extrême a beaucoup progressé mondialement sur deux décennies, mais reste très inégale selon les régions et vulnérable aux chocs (crises, conflits, changement climatique). L'alphabétisation et l'accès à l'éducation restent les leviers les plus documentés pour en sortir durablement." },
  { id: "numerique-connectivite", label: "Numérique et connectivité", group: "Données & développement", ...COLORS.data,
    fetch: { kind: "search", value: "(\"internet access\" OR \"digital divide\" OR connectivity OR \"mobile penetration\")" },
    dataIndicators: ["IT.NET.USER.ZS", "IT.CEL.SETS.P2"],
    dataCountryDefault: "WLD",
    context: "L'accès à internet et aux réseaux mobiles conditionne de plus en plus l'accès à l'éducation, à l'emploi et aux services publics. La fracture numérique entre régions reste un angle mort souvent sous-estimé des inégalités économiques mondiales." },
  { id: "dette-publique", label: "Dette publique", group: "Données & développement", ...COLORS.data,
    fetch: { kind: "search", value: "(\"public debt\" OR \"sovereign debt\" OR \"government deficit\" OR \"debt crisis\")" },
    dataIndicators: ["GC.DOD.TOTL.GD.ZS"],
    dataCountryDefault: "WLD",
    context: "La dette publique, gonflée par les crises successives (2008, Covid-19, inflation), pèse sur la marge de manœuvre budgétaire de nombreux États. Le niveau d'endettement soutenable fait l'objet de débats économiques non tranchés, entre relance budgétaire et discipline financière." },
  { id: "commerce-exterieur", label: "Commerce extérieur", group: "Données & développement", ...COLORS.data,
    fetch: { kind: "search", value: "(\"foreign trade\" OR exports OR imports OR \"trade balance\" OR tariffs)" },
    dataIndicators: ["NE.EXP.GNFS.ZS", "NE.IMP.GNFS.ZS"],
    dataCountryDefault: "WLD",
    context: "La part des exportations et importations dans l'économie d'un pays révèle son degré d'ouverture et sa dépendance aux marchés extérieurs. Les tensions tarifaires récentes rendent ce chiffre particulièrement sensible à suivre pour anticiper les répercussions sur les prix et l'emploi local." },
  { id: "urbanisation", label: "Urbanisation", group: "Données & développement", ...COLORS.data,
    fetch: { kind: "search", value: "(urbanization OR \"urban population\" OR megacity OR \"city planning\")" },
    dataIndicators: ["SP.URB.TOTL.IN.ZS"],
    dataCountryDefault: "WLD",
    context: "L'urbanisation rapide, en particulier dans les pays en développement, transforme les besoins en logement, transport et infrastructures bien plus vite que les capacités de planification. C'est un moteur de croissance économique autant qu'une source de tensions sociales (logement, pollution, inégalités urbaines)." },
  { id: "egalite-genres", label: "Égalité des genres", group: "Données & développement", ...COLORS.data,
    fetch: { kind: "search", value: "(\"gender equality\" OR \"women's rights\" OR \"gender gap\" OR \"female workforce\")" },
    dataIndicators: ["SL.TLF.CACT.FE.ZS"],
    dataCountryDefault: "WLD",
    context: "L'écart de participation des femmes au marché du travail reste un indicateur économique autant que social — les pays qui le réduisent gagnent en croissance potentielle. Les progrès sont très inégaux selon les régions et souvent freinés par des normes culturelles ou juridiques persistantes." },

  // Sport
  { id: "sports-analytics", label: "Sports", group: "Sport", ...COLORS.sport,
    fetch: { kind: "category", value: "sport" },
    fallbackQuery: "(sports OR football OR basketball OR sports business)",
    context: "Le sport est devenu une industrie économique à part entière — droits télévisés, transferts, sponsoring — bien au-delà de la compétition elle-même. L'analyse de données y joue un rôle croissant, autant dans la performance des athlètes que dans les décisions financières des clubs." }
];

export function getTheme(id: ThemeId): ThemeConfig {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function getThemeByIdString(id: string): ThemeConfig | undefined {
  return THEMES.find((t) => t.id === id);
}

export function themesByGroup(): { group: string; themes: ThemeConfig[] }[] {
  return GROUP_ORDER.map((group) => ({
    group,
    themes: THEMES.filter((t) => t.group === group)
  })).filter((g) => g.themes.length > 0);
}