/**
 * Inhalte des TikTok-Randomizers (/randomizer).
 *
 * Zwei Quellen:
 *  - `app-data.generated.json` — Länder, Währungen, Budgets, Supermärkte,
 *    Logos und alle Texte, die es in der App schon gibt (Kettennamen, Diäten,
 *    Geräte, Mahlzeiten, Personen-Plural). Wird per
 *    `node scripts/sync-randomizer-data.mjs` aus dem App-Repo erzeugt.
 *  - `ui` unten — die drei Texte, die es nur im Randomizer gibt
 *    (Start-Button, „Nur Airfryer“, „Kein Backofen“).
 *
 * Neue App-Sprache: Sync-Skript laufen lassen, dann hier einen `ui`-Eintrag
 * und eine Zeile in `defaultLanguageForRegion` ergänzen — TypeScript meldet
 * fehlende Einträge.
 */
import rawData from "./app-data.generated.json";

export type RegionCode =
  | "DE" | "AT" | "CH" | "GB" | "US" | "ES" | "IT" | "PT" | "FR" | "NL" | "BE"
  | "LU" | "DK" | "NO" | "FI" | "SE" | "CA" | "AU" | "NZ" | "IS" | "AE" | "PL"
  | "JP" | "CZ" | "HU" | "GR" | "HR" | "TR" | "SK" | "SI" | "BR";

export type LangCode =
  | "de" | "en" | "es" | "it" | "pt" | "pt-BR" | "fr" | "nl" | "da" | "no" | "fi"
  | "sv" | "pl" | "ja" | "cs" | "hu" | "el" | "hr" | "tr" | "sk" | "sl";

export type MealType = "breakfast" | "lunch" | "dinner";

interface RegionData {
  currency: string;
  budget: { min: number; max: number; step: number; default: number };
  supermarkets: string[];
}

export interface SupermarketData {
  /** Pfad unter /public oder null → Namenskachel in Markenfarbe. */
  logo: string | null;
  /** Hintergrund der Logo-Kachel (weiß oder Markenfarbe, wie in der App). */
  tile: string;
  brand: { background: string; foreground: string };
  monogram: string;
}

interface AppTexts {
  languageName: string;
  regionNames: Record<string, string>;
  /** Nur Abweichungen von EN — siehe `supermarketName()`. */
  supermarkets: Record<string, string>;
  mealTypes: Record<MealType, string>;
  /** i18next-Pluralformen: one, two, few, many, other. */
  persons: Record<string, string>;
  diets: Record<string, string>;
  equipment: Record<string, string>;
  /** Vorlieben aus der App (High Protein, Meal Prep, Landesklassiker …). */
  preferences: Record<string, string>;
}

interface AppData {
  householdSizeRange: { min: number; max: number; step: number };
  /** Landesklassiker je Region, z. B. DE → german-classics (wie in der App). */
  classicsByRegion: Partial<Record<RegionCode, string>>;
  regions: Record<RegionCode, RegionData>;
  supermarkets: Record<string, SupermarketData>;
  languages: LangCode[];
  texts: Record<LangCode, AppTexts>;
}

export const appData = rawData as unknown as AppData;

export const regionCodes = Object.keys(appData.regions) as RegionCode[];
export const langCodes = appData.languages;

/* -------------------------------------------------------------------------- */
/* Sprache je Land                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Vorauswahl der Video-Sprache beim Länderwechsel. Island und die VAE haben
 * keine eigene App-Sprache → Englisch. Belgien: Niederländisch (Mehrheit),
 * Luxemburg: Französisch — beides im Panel jederzeit umstellbar.
 */
export const defaultLanguageForRegion: Record<RegionCode, LangCode> = {
  DE: "de", AT: "de", CH: "de",
  GB: "en", US: "en", CA: "en", AU: "en", NZ: "en", IS: "en", AE: "en",
  ES: "es", IT: "it", PT: "pt", BR: "pt-BR", FR: "fr", LU: "fr",
  NL: "nl", BE: "nl", DK: "da", NO: "no", FI: "fi", SE: "sv",
  PL: "pl", JP: "ja", CZ: "cs", HU: "hu", GR: "el", HR: "hr",
  TR: "tr", SK: "sk", SI: "sl",
};

/** BCP-47-Tag für Intl (Zahlen, Währung, Pluralregeln). */
export function intlLocale(lang: LangCode, region: RegionCode): string {
  if (lang === "pt-BR") return "pt-BR";
  const base = lang === "no" ? "nb" : lang;
  return `${base}-${region}`;
}

/* -------------------------------------------------------------------------- */
/* Randomizer-eigene Texte                                                    */
/* -------------------------------------------------------------------------- */

export interface UiStrings {
  /** Beschriftung des kleinen Start-Buttons unten rechts. */
  spin: string;
  /**
   * „Nur …“ für die Geräte-Challenges, {x} = Gerätename aus der App
   * („Nur Mikrowelle“, „Oven only“, „Solo horno“).
   */
  only: string;
  /** Gerätenamen der App kleinschreiben, wenn sie nicht am Satzanfang stehen. */
  lowercaseInOnly: boolean;
  noOven: string;
  noStove: string;
}

export const ui: Record<LangCode, UiStrings> = {
  de: {
    spin: "Drehen",
    only: "Nur {x}",
    lowercaseInOnly: false,
    noOven: "Kein Backofen",
    noStove: "Kein Herd",
  },
  en: {
    spin: "Spin",
    only: "{x} only",
    lowercaseInOnly: false,
    noOven: "No oven",
    noStove: "No stove",
  },
  es: {
    spin: "Girar",
    only: "Solo {x}",
    lowercaseInOnly: true,
    noOven: "Sin horno",
    noStove: "Sin fogones",
  },
  it: {
    spin: "Gira",
    only: "Solo {x}",
    lowercaseInOnly: true,
    noOven: "Senza forno",
    noStove: "Senza fornelli",
  },
  pt: {
    spin: "Girar",
    only: "Só {x}",
    lowercaseInOnly: true,
    noOven: "Sem forno",
    noStove: "Sem fogão",
  },
  "pt-BR": {
    spin: "Girar",
    only: "Só {x}",
    lowercaseInOnly: true,
    noOven: "Sem forno",
    noStove: "Sem fogão",
  },
  fr: {
    spin: "Lancer",
    only: "{x} uniquement",
    lowercaseInOnly: false,
    noOven: "Sans four",
    noStove: "Sans plaques",
  },
  nl: {
    spin: "Draaien",
    only: "Alleen {x}",
    lowercaseInOnly: true,
    noOven: "Geen oven",
    noStove: "Geen kookplaat",
  },
  da: {
    spin: "Drej",
    only: "Kun {x}",
    lowercaseInOnly: true,
    noOven: "Ingen ovn",
    noStove: "Intet komfur",
  },
  no: {
    spin: "Snurr",
    only: "Kun {x}",
    lowercaseInOnly: true,
    noOven: "Ingen stekeovn",
    noStove: "Ingen komfyr",
  },
  fi: {
    spin: "Pyöräytä",
    only: "Vain {x}",
    lowercaseInOnly: true,
    noOven: "Ei uunia",
    noStove: "Ei liettä",
  },
  sv: {
    spin: "Snurra",
    only: "Bara {x}",
    lowercaseInOnly: true,
    noOven: "Ingen ugn",
    noStove: "Ingen spis",
  },
  pl: {
    spin: "Losuj",
    only: "Tylko {x}",
    lowercaseInOnly: true,
    noOven: "Bez piekarnika",
    noStove: "Bez kuchenki",
  },
  ja: {
    spin: "回す",
    only: "{x}のみ",
    lowercaseInOnly: false,
    noOven: "オーブンなし",
    noStove: "コンロなし",
  },
  cs: {
    spin: "Roztočit",
    only: "Jen {x}",
    lowercaseInOnly: true,
    noOven: "Bez trouby",
    noStove: "Bez sporáku",
  },
  hu: {
    spin: "Pörgetés",
    only: "Csak {x}",
    lowercaseInOnly: true,
    noOven: "Sütő nélkül",
    noStove: "Tűzhely nélkül",
  },
  el: {
    spin: "Γύρνα",
    only: "Μόνο {x}",
    lowercaseInOnly: true,
    noOven: "Χωρίς φούρνο",
    noStove: "Χωρίς μάτια κουζίνας",
  },
  hr: {
    spin: "Zavrti",
    only: "Samo {x}",
    lowercaseInOnly: true,
    noOven: "Bez pećnice",
    noStove: "Bez štednjaka",
  },
  tr: {
    spin: "Çevir",
    only: "Sadece {x}",
    lowercaseInOnly: true,
    noOven: "Fırın yok",
    noStove: "Ocak yok",
  },
  sk: {
    spin: "Roztočiť",
    only: "Len {x}",
    lowercaseInOnly: true,
    noOven: "Bez rúry",
    noStove: "Bez sporáka",
  },
  sl: {
    spin: "Zavrti",
    only: "Samo {x}",
    lowercaseInOnly: true,
    noOven: "Brez pečice",
    noStove: "Brez štedilnika",
  },
};

/* -------------------------------------------------------------------------- */
/* Optionen der fünf Zeilen                                                    */
/* -------------------------------------------------------------------------- */

export interface MealOption {
  id: string;
  /** Anzahl Tage = Anzahl je Mahlzeitentyp. */
  count: number;
  types: MealType[];
}

export const mealOptions: MealOption[] = [
  { id: "d7", count: 7, types: ["dinner"] },
  { id: "d5", count: 5, types: ["dinner"] },
  { id: "d3", count: 3, types: ["dinner"] },
  { id: "l7", count: 7, types: ["lunch"] },
  { id: "l5", count: 5, types: ["lunch"] },
  { id: "b7", count: 7, types: ["breakfast"] },
  { id: "ld7", count: 7, types: ["lunch", "dinner"] },
  { id: "ld5", count: 5, types: ["lunch", "dinner"] },
  { id: "bld7", count: 7, types: ["breakfast", "lunch", "dinner"] },
];

export const defaultMealIds = ["d7", "d5", "d3", "l7", "l5", "ld7"];

/**
 * Alles, was in der vierten Zeile landen kann — in drei Gruppen fürs Panel.
 * Jede Einschränkung entspricht einer Einstellung, die es in der App gibt
 * (Ernährung, Küchengeräte, Vorlieben), damit die Challenge dort nachstellbar ist.
 */
export const restrictionGroups = {
  diet: ["vegetarian", "vegan", "pescetarian", "low-carb", "high-protein", "gluten-free", "lactose-free", "halal"],
  kitchen: ["air-fryer-only", "oven-only", "microwave-only", "multicooker-only", "no-oven", "no-stove"],
  style: ["quick-meals", "meal-prep", "comfort-food", "classics", "exotic-dishes"],
} as const;

export const restrictionIds = [
  ...restrictionGroups.diet,
  ...restrictionGroups.kitchen,
  ...restrictionGroups.style,
] as const;

export type RestrictionId = (typeof restrictionIds)[number];

/** „Nur <Gerät>“-Challenges → Geräte-Schlüssel der App. */
export const onlyEquipment: Partial<Record<RestrictionId, string>> = {
  "air-fryer-only": "air-fryer",
  "oven-only": "oven",
  "microwave-only": "microwave",
  "multicooker-only": "multicooker",
};

/**
 * Standardmäßig aus: Halal (eigene Zielgruppe), Multicooker (wenige haben
 * einen) und „Ausgefallen & exotisch“ (wirkt in der App nur bei der KI-Planung).
 */
export const defaultRestrictionIds: RestrictionId[] = restrictionIds.filter(
  (id) => id !== "halal" && id !== "multicooker-only" && id !== "exotic-dishes",
);

/** Grobe Kostenwirkung der Einschränkung auf den Plan (für das Smart-Budget). */
export const restrictionCostFactor: Record<RestrictionId, number> = {
  vegetarian: 0.92,
  vegan: 0.9,
  pescetarian: 1.15,
  "low-carb": 1.1,
  "high-protein": 1.15,
  "gluten-free": 1.1,
  "lactose-free": 1.05,
  halal: 1.05,
  "air-fryer-only": 1,
  "oven-only": 1,
  "microwave-only": 1.05,
  "multicooker-only": 1,
  "no-oven": 1,
  "no-stove": 1.05,
  "quick-meals": 1.05,
  "meal-prep": 0.9,
  "comfort-food": 1.05,
  classics: 1,
  "exotic-dishes": 1.15,
};

/** Portionsgewicht je Mahlzeitentyp relativ zum Abendessen (für das Smart-Budget). */
export const mealCostWeight: Record<MealType, number> = {
  breakfast: 0.45,
  lunch: 0.85,
  dinner: 1,
};
