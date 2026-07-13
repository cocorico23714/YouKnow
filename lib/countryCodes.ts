// L'OMS (WHO GHO) utilise des codes ISO3, contrairement à World Bank et
// Currents qui utilisent l'ISO2. Table restreinte aux pays déjà proposés
// dans le sélecteur de EconomicSnapshot — à étendre si besoin.
export const ISO2_TO_ISO3: Record<string, string> = {
  US: "USA", GB: "GBR", FR: "FRA", DE: "DEU", ES: "ESP", IT: "ITA",
  PT: "PRT", NL: "NLD", BE: "BEL", CH: "CHE", SE: "SWE", NO: "NOR",
  PL: "POL", CA: "CAN", BR: "BRA", MX: "MEX", AR: "ARG", JP: "JPN",
  CN: "CHN", IN: "IND", KR: "KOR", AU: "AUS", RU: "RUS", ZA: "ZAF",
  NG: "NGA", EG: "EGY", MA: "MAR", CM: "CMR", SN: "SEN", CI: "CIV",
  KE: "KEN", GH: "GHA", ET: "ETH", AE: "ARE", SA: "SAU", TR: "TUR",
  ID: "IDN", VN: "VNM", TH: "THA", PH: "PHL", PK: "PAK", BD: "BGD"
};