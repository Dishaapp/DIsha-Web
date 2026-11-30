/**
 * Katalog des Randomizers — bewusst ohne Imports, damit ihn auch das
 * Sync-Skript lesen kann (`scripts/sync-randomizer-data.mjs`). Es rechnet für
 * genau diese Mahlzeiten und Ernährungsweisen die Budget-Tabelle mit dem
 * Planer der App vor. Nach einer Änderung hier: Sync-Skript neu laufen lassen.
 */

export type RegionCode =
  | "DE" | "AT" | "CH" | "GB" | "US" | "ES" | "IT" | "PT" | "FR" | "NL" | "BE"
  | "LU" | "DK" | "NO" | "FI" | "SE" | "CA" | "AU" | "NZ" | "IS" | "AE" | "PL"
  | "JP" | "CZ" | "HU" | "GR" | "HR" | "TR" | "SK" | "SI" | "BR";

export type LangCode =
  | "de" | "en" | "es" | "it" | "pt" | "pt-BR" | "fr" | "nl" | "da" | "no" | "fi"
  | "sv" | "pl" | "ja" | "cs" | "hu" | "el" | "hr" | "tr" | "sk" | "sl";

export type MealType = "breakfast" | "lunch" | "dinner";

/**
 * Vorauswahl der Video-Sprache beim Länderwechsel. Island und die VAE haben
 * keine eigene App-Sprache → Englisch. Belgien: Niederländisch (Mehrheit),
 * Luxemburg: Französisch — beides im Panel jederzeit umstellbar. Mit dieser
 * Sprache rechnet auch die Budget-Tabelle (die App hat Rezepte je Sprache).
 */
export const defaultLanguageForRegion: Record<RegionCode, LangCode> = {
  DE: "de", AT: "de", CH: "de",
  GB: "en", US: "en", CA: "en", AU: "en", NZ: "en", IS: "en", AE: "en",
  ES: "es", IT: "it", PT: "pt", BR: "pt-BR", FR: "fr", LU: "fr",
  NL: "nl", BE: "nl", DK: "da", NO: "no", FI: "fi", SE: "sv",
  PL: "pl", JP: "ja", CZ: "cs", HU: "hu", GR: "el", HR: "hr",
  TR: "tr", SK: "sk", SI: "sl",
};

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
 * Vierte Zeile: nur Ernährung. Jede Option lässt sich in der App genau so
 * einstellen — als Ernährungsweise, als Allergie (glutenfrei, laktosefrei)
 * oder bei High Protein als Vorliebe.
 */
export const restrictionIds = [
  "vegetarian",
  "vegan",
  "pescetarian",
  "low-carb",
  "high-protein",
  "gluten-free",
  "lactose-free",
  "halal",
] as const;

export type RestrictionId = (typeof restrictionIds)[number];

/** Standardmäßig aus: Halal (eigene Zielgruppe, auch der Randomizer der App zieht es nicht). */
export const defaultRestrictionIds: RestrictionId[] = restrictionIds.filter((id) => id !== "halal");
