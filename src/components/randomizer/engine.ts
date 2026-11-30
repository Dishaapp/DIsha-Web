/**
 * Reine Logik des Randomizers — keine React-, keine DOM-Abhängigkeit.
 */
import {
  appData,
  budgetModels,
  defaultLanguageForRegion,
  defaultMealIds,
  defaultRestrictionIds,
  intlLocale,
  langCodes,
  mealOptions,
  regionCodes,
  restrictionIds,
  type LangCode,
  type MealOption,
  type RegionCode,
  type RestrictionId,
} from "@/content/randomizer";

import {
  budgetBounds,
  budgetFactorRange,
  budgetForDays,
  drawBudget,
  roundToStep,
  weeklyForAmount,
  type BudgetBounds,
  type ChallengeBudget,
  type Difficulty,
} from "./budget";

export type { Difficulty } from "./budget";

/* -------------------------------------------------------------------------- */
/* Einstellungen                                                              */
/* -------------------------------------------------------------------------- */

export type Speed = "fast" | "normal" | "dramatic";
export type RevealMode = "auto" | "step";
export type ChainDisplay = "logo" | "name";

export interface Settings {
  region: RegionCode;
  lang: LangCode;
  /** Aktive Ketten je Land; fehlt ein Land, sind alle aktiv. */
  supermarkets: Partial<Record<RegionCode, string[]>>;
  meals: string[];
  personsMin: number;
  personsMax: number;
  restrictions: RestrictionId[];
  /**
   * Alle Einschränkungen, die es beim letzten Speichern gab. Was seitdem neu
   * dazukam, startet mit seinem Standard (meist an) — sonst wären neue Optionen
   * bei bestehenden Einstellungen still abgewählt.
   */
  knownRestrictions: RestrictionId[];
  /** Spielraum um den realistischen Einkauf (siehe `budgetFactorRange`). */
  difficulty: Difficulty;
  speed: Speed;
  reveal: RevealMode;
  /** Supermarkt als Original-Logo oder als schlichter Name. */
  chainDisplay: ChainDisplay;
  sound: boolean;
  volume: number;
  /** Optionale kleine Zeile über der Ziehung — leer = keine. */
  titleOverride: string;
}

export const STORAGE_KEY = "disha-randomizer:v1";

export function defaultSettings(region: RegionCode = "DE"): Settings {
  return {
    region,
    lang: defaultLanguageForRegion[region],
    supermarkets: {},
    meals: [...defaultMealIds],
    personsMin: 1,
    personsMax: 5,
    restrictions: [...defaultRestrictionIds],
    knownRestrictions: [...restrictionIds],
    difficulty: "medium",
    speed: "normal",
    reveal: "auto",
    chainDisplay: "logo",
    sound: true,
    volume: 0.85,
    titleOverride: "",
  };
}

export const isRegion = (value: unknown): value is RegionCode =>
  typeof value === "string" && (regionCodes as string[]).includes(value);
export const isLang = (value: unknown): value is LangCode =>
  typeof value === "string" && (langCodes as string[]).includes(value);

/**
 * `?land=FR&sprache=fr` (oder `?country=…&lang=…`) überschreibt die
 * gespeicherte Auswahl — so lässt sich pro Land ein Lesezeichen anlegen.
 */
export function applyUrlParams(settings: Settings, search: string): Settings {
  const params = new URLSearchParams(search);
  const land = (params.get("land") ?? params.get("country"))?.toUpperCase();
  const sprache = params.get("sprache") ?? params.get("lang");
  let next = settings;
  if (isRegion(land) && land !== next.region) {
    next = { ...next, region: land, lang: defaultLanguageForRegion[land] };
  }
  const lang = langCodes.find((code) => code.toLowerCase() === sprache?.toLowerCase());
  if (lang) next = { ...next, lang };
  return next;
}
const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;
const clampInt = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, Math.round(value)))
    : fallback;

const isRestriction = (value: unknown): value is RestrictionId =>
  (restrictionIds as readonly unknown[]).includes(value);

/**
 * Gespeicherte Auswahl übernehmen. Frühere Küchen- und Stil-Challenges
 * („Kein Backofen“, „Meal Prep“ …) gibt es nicht mehr und fallen heraus.
 */
function sanitizeRestrictions(stored: unknown, known: unknown, fallback: RestrictionId[]): RestrictionId[] {
  if (!Array.isArray(stored)) return fallback;
  const chosen = stored.filter(isRestriction);
  const seen = new Set<RestrictionId>(Array.isArray(known) ? known.filter(isRestriction) : restrictionIds);
  const added = defaultRestrictionIds.filter((id) => !seen.has(id) && !chosen.includes(id));
  return [...chosen, ...added];
}

/**
 * Gespeicherte (oder per URL übergebene) Werte gegen die aktuellen Daten
 * prüfen. Frühere Budget-Einstellungen (`budgetMode`, `budgetRanges`) fallen
 * dabei weg — das Budget kommt immer aus der Rechnung der App.
 */
export function sanitizeSettings(input: unknown): Settings {
  const raw = (typeof input === "object" && input !== null ? input : {}) as Partial<Record<keyof Settings, unknown>>;
  const region = isRegion(raw.region) ? raw.region : "DE";
  const base = defaultSettings(region);
  const { min: personsFloor, max: personsCeil } = appData.householdSizeRange;

  const supermarkets: Settings["supermarkets"] = {};
  if (raw.supermarkets && typeof raw.supermarkets === "object") {
    for (const [code, list] of Object.entries(raw.supermarkets)) {
      if (!isRegion(code) || !Array.isArray(list)) continue;
      const allowed = appData.regions[code].supermarkets;
      supermarkets[code] = list.filter((key): key is string => allowed.includes(key));
    }
  }

  const personsMin = clampInt(raw.personsMin, personsFloor, personsCeil, base.personsMin);
  const personsMax = clampInt(raw.personsMax, personsMin, personsCeil, Math.max(personsMin, base.personsMax));

  return {
    region,
    lang: isLang(raw.lang) ? raw.lang : base.lang,
    supermarkets,
    meals: Array.isArray(raw.meals)
      ? raw.meals.filter((id): id is string => mealOptions.some((m) => m.id === id))
      : base.meals,
    personsMin,
    personsMax,
    restrictions: sanitizeRestrictions(raw.restrictions, raw.knownRestrictions, base.restrictions),
    knownRestrictions: [...restrictionIds],
    difficulty: oneOf(raw.difficulty, ["easy", "medium", "hard"] as const, base.difficulty),
    speed: oneOf(raw.speed, ["fast", "normal", "dramatic"] as const, base.speed),
    reveal: oneOf(raw.reveal, ["auto", "step"] as const, base.reveal),
    chainDisplay: oneOf(raw.chainDisplay, ["logo", "name"] as const, base.chainDisplay),
    sound: typeof raw.sound === "boolean" ? raw.sound : base.sound,
    volume:
      typeof raw.volume === "number" && raw.volume >= 0 && raw.volume <= 1 ? raw.volume : base.volume,
    titleOverride: typeof raw.titleOverride === "string" ? raw.titleOverride.slice(0, 80) : "",
  };
}

/* -------------------------------------------------------------------------- */
/* Pools                                                                      */
/* -------------------------------------------------------------------------- */

export function regionSupermarkets(region: RegionCode): string[] {
  return appData.regions[region].supermarkets;
}

export function supermarketPool(settings: Settings): string[] {
  const all = regionSupermarkets(settings.region);
  const chosen = settings.supermarkets[settings.region];
  if (!chosen) return all;
  const pool = all.filter((key) => chosen.includes(key));
  return pool.length > 0 ? pool : all;
}

export function mealPool(settings: Settings): MealOption[] {
  const pool = mealOptions.filter((m) => settings.meals.includes(m.id));
  return pool.length > 0 ? pool : mealOptions.filter((m) => defaultMealIds.includes(m.id));
}

export function personsPool(settings: Settings): number[] {
  const out: number[] = [];
  for (let n = settings.personsMin; n <= settings.personsMax; n += 1) out.push(n);
  return out;
}

export function restrictionPool(settings: Settings): RestrictionId[] {
  const pool = settings.restrictions.filter((id) => restrictionIds.includes(id));
  return pool.length > 0 ? pool : [...defaultRestrictionIds];
}

/* -------------------------------------------------------------------------- */
/* Budget                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Grenzen des Wochenbudgets für eine Kombination — wie der Budget-Regler der
 * App sie zeigt. `null` = die App hat dafür keine Rezepte (z. B. Mittagessen
 * in Japan); solche Kombinationen werden nicht gezogen.
 */
export function challengeBudgetBounds(
  region: RegionCode,
  supermarket: string,
  meals: MealOption,
  persons: number,
  restriction: RestrictionId,
): BudgetBounds | null {
  return budgetBounds(budgetModels[region], appData.regions[region].budget, supermarket, meals.id, persons, restriction);
}

/**
 * Realistisches Budget innerhalb der Grenzen (Spielraum je nach Schwierigkeit):
 * Betrag für die gezogenen Tage und das Wochenbudget für die App dazu.
 */
export function challengeBudget(
  region: RegionCode,
  meals: MealOption,
  bounds: BudgetBounds,
  difficulty: Difficulty,
  random: () => number = Math.random,
): ChallengeBudget {
  const budget = appData.regions[region].budget;
  const weekly = drawBudget(bounds, budget, budgetModels[region].realisticFactor, budgetFactorRange[difficulty], random);
  return budgetForDays(weekly, meals.count, budget, bounds);
}

/**
 * Betrag, der beim Durchmischen kurz aufblitzt: in der Nähe des Ergebnisses
 * (60–150 %), damit schon das Mischen nach einem echten Einkauf aussieht.
 */
export function shuffleBudget(target: number, region: RegionCode, random: () => number = Math.random): number {
  return roundToStep(target * (0.6 + 0.9 * random()), appData.regions[region].budget.step);
}

/* -------------------------------------------------------------------------- */
/* Ziehung                                                                    */
/* -------------------------------------------------------------------------- */

export interface Result {
  supermarket: string;
  meals: MealOption;
  persons: number;
  restriction: RestrictionId;
  /** Betrag für die gezogenen Tage — steht im Video. */
  budget: number;
  /** Wochenbudget für den Budget-Screen der App (bei 7 Tagen = `budget`). */
  appBudget: number;
}

export interface Locks {
  supermarket?: string;
  meals?: string;
  persons?: number;
  restriction?: RestrictionId;
  budget?: number;
}

export const HISTORY_KEY = "disha-randomizer:history:v1";

export interface HistoryEntry {
  at: number;
  region: RegionCode;
  lang: LangCode;
  result: Result;
}

export function sanitizeHistory(input: unknown): HistoryEntry[] {
  if (!Array.isArray(input)) return [];
  const out: HistoryEntry[] = [];
  for (const entry of input) {
    const r = entry?.result;
    const meals = mealOptions.find((m) => m.id === r?.meals?.id);
    if (
      !isRegion(entry?.region) ||
      !isLang(entry?.lang) ||
      typeof entry?.at !== "number" ||
      typeof r?.supermarket !== "string" ||
      !meals ||
      typeof r.persons !== "number" ||
      !(restrictionIds as readonly string[]).includes(r.restriction) ||
      typeof r.budget !== "number"
    ) {
      continue;
    }
    out.push({
      at: entry.at,
      region: entry.region,
      lang: entry.lang,
      // Ältere Einträge kennen kein Wochenbudget der App.
      result: { ...r, meals, appBudget: typeof r.appBudget === "number" ? r.appBudget : r.budget },
    });
  }
  return out.slice(0, 50);
}

const pick = <T>(list: readonly T[], random: () => number): T =>
  list[Math.floor(random() * list.length) % list.length];

const comboKey = (r: Result) => `${r.supermarket}|${r.meals.id}|${r.persons}|${r.restriction}`;

/**
 * Zieht eine neue Challenge. Vermeidet dieselbe Kette wie beim letzten Mal
 * und Kombinationen, die in den letzten Ziehungen schon vorkamen — so
 * wirken Serien von Videos abwechslungsreich. Kombinationen, die die App
 * nicht planen kann, werden verworfen; das Budget ist immer planbar.
 */
export function drawResult(
  settings: Settings,
  history: Result[],
  locks: Locks,
  random: () => number = Math.random,
): Result {
  const supermarkets = supermarketPool(settings);
  const meals = mealPool(settings);
  const persons = personsPool(settings);
  const restrictions = restrictionPool(settings);
  const recent = new Set(history.slice(0, 30).map(comboKey));
  const last = history[0];

  const { region } = settings;
  const regionBudget = appData.regions[region].budget;
  let repeated: Result | null = null;
  let unplannable: Result | null = null;

  for (let attempt = 0; attempt < 120; attempt += 1) {
    const supermarket = locks.supermarket ?? pick(supermarkets, random);
    const meal = meals.find((m) => m.id === locks.meals) ?? pick(meals, random);
    const personCount = locks.persons ?? pick(persons, random);
    const restriction = locks.restriction ?? pick(restrictions, random);

    const bounds = challengeBudgetBounds(region, supermarket, meal, personCount, restriction);
    const { amount, weekly } =
      locks.budget !== undefined
        ? { amount: locks.budget, weekly: weeklyForAmount(locks.budget, meal.count, regionBudget) }
        : bounds
          ? challengeBudget(region, meal, bounds, settings.difficulty, random)
          : { amount: regionBudget.default, weekly: regionBudget.default };
    const candidate: Result = {
      supermarket,
      meals: meal,
      persons: personCount,
      restriction,
      budget: amount,
      appBudget: weekly,
    };
    if (!bounds) {
      // Nur als letzter Ausweg (z. B. in Japan fest auf Mittagessen gestellt).
      unplannable ??= candidate;
      continue;
    }
    const repeatsChain =
      !locks.supermarket && supermarkets.length > 1 && last?.supermarket === supermarket;
    if (!repeatsChain && !recent.has(comboKey(candidate))) return candidate;
    repeated ??= candidate;
  }
  return repeated ?? unplannable!;
}

/* -------------------------------------------------------------------------- */
/* Beschriftungen                                                             */
/* -------------------------------------------------------------------------- */

export function supermarketName(key: string, lang: LangCode): string {
  return appData.texts[lang].supermarkets[key] ?? appData.texts.en.supermarkets[key] ?? key;
}

export function mealLabel(meal: MealOption, lang: LangCode): string {
  const names = appData.texts[lang].mealTypes;
  return meal.types.map((type) => names[type]).join(" + ");
}

export function personsLabel(count: number, lang: LangCode, region: RegionCode): string {
  const forms = appData.texts[lang].persons;
  const category = new Intl.PluralRules(intlLocale(lang, region)).select(count);
  const template =
    (count === 1 ? forms.one : undefined) ?? forms[category] ?? forms.other ?? `{{count}}`;
  return template.replace("{{count}}", String(count));
}

/** Beschriftung aus der App: Ernährungsweise, Allergie oder (High Protein) Vorliebe. */
export function restrictionLabel(id: RestrictionId, lang: LangCode): string {
  const texts = appData.texts[lang];
  return texts.diets[id] ?? texts.preferences[id] ?? id;
}

export function formatBudget(value: number, region: RegionCode, lang: LangCode): string {
  const currency = appData.regions[region].currency;
  try {
    return new Intl.NumberFormat(intlLocale(lang, region), {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
}

/** Einzeilige Zusammenfassung — für Verlauf und Caption. */
export function resultSummary(result: Result, region: RegionCode, lang: LangCode): string {
  return [
    supermarketName(result.supermarket, lang),
    `${result.meals.count}× ${mealLabel(result.meals, lang)}`,
    personsLabel(result.persons, lang, region),
    restrictionLabel(result.restriction, lang),
    formatBudget(result.budget, region, lang),
  ].join(" – ");
}
