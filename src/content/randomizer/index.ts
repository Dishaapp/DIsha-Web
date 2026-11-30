/**
 * Inhalte des TikTok-Randomizers (/randomizer).
 *
 * Drei Quellen:
 *  - `catalog.ts` — Länder- und Sprachcodes, Mahlzeiten, Ernährungsweisen.
 *  - `app-data.generated.json` — Länder, Währungen, Budget-Rahmen,
 *    Supermärkte, Logos und alle Texte, die es in der App schon gibt
 *    (Kettennamen, Ernährung, Mahlzeiten, Personen-Plural).
 *  - `budgets.generated.json` — Budget-Tabelle, vorgerechnet mit dem
 *    Seed-Planer der App (siehe `components/randomizer/budget.ts`).
 *
 * Beide JSON-Dateien schreibt `node scripts/sync-randomizer-data.mjs` aus dem
 * App-Repo. Neue App-Sprache: Sync-Skript laufen lassen, dann hier einen
 * `ui`-Eintrag und in `catalog.ts` eine Zeile in `defaultLanguageForRegion`
 * ergänzen — TypeScript meldet fehlende Einträge.
 */
import type { BudgetModel, RegionBudget } from "@/components/randomizer/budget";

import rawData from "./app-data.generated.json";
import rawBudgets from "./budgets.generated.json";
import type { LangCode, MealType, RegionCode } from "./catalog";

export * from "./catalog";

interface RegionData {
  currency: string;
  budget: RegionBudget;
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
  /** Ernährungsweisen und Allergien der App (Vegetarisch, Glutenfrei …). */
  diets: Record<string, string>;
  /** Ernährung, die in der App eine Vorliebe ist (High Protein). */
  preferences: Record<string, string>;
}

interface AppData {
  householdSizeRange: { min: number; max: number; step: number };
  regions: Record<RegionCode, RegionData>;
  supermarkets: Record<string, SupermarketData>;
  languages: LangCode[];
  texts: Record<LangCode, AppTexts>;
}

export const appData = rawData as unknown as AppData;

/** Budget-Tabelle je Land (vorgerechnet mit dem Planer der App). */
export const budgetModels = rawBudgets.regions as unknown as Record<RegionCode, BudgetModel>;

export const regionCodes = Object.keys(appData.regions) as RegionCode[];
export const langCodes = appData.languages;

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
}

export const ui: Record<LangCode, UiStrings> = {
  de: { spin: "Drehen" },
  en: { spin: "Spin" },
  es: { spin: "Girar" },
  it: { spin: "Gira" },
  pt: { spin: "Girar" },
  "pt-BR": { spin: "Girar" },
  fr: { spin: "Lancer" },
  nl: { spin: "Draaien" },
  da: { spin: "Drej" },
  no: { spin: "Snurr" },
  fi: { spin: "Pyöräytä" },
  sv: { spin: "Snurra" },
  pl: { spin: "Losuj" },
  ja: { spin: "回す" },
  cs: { spin: "Roztočit" },
  hu: { spin: "Pörgetés" },
  el: { spin: "Γύρνα" },
  hr: { spin: "Zavrti" },
  tr: { spin: "Çevir" },
  sk: { spin: "Roztočiť" },
  sl: { spin: "Zavrti" },
};
