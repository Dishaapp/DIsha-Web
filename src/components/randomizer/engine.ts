/**
 * Reine Logik des Randomizers — keine React-, keine DOM-Abhängigkeit.
 */
import {
  appData,
  defaultLanguageForRegion,
  defaultMealIds,
  defaultRestrictionIds,
  intlLocale,
  langCodes,
  mealCostWeight,
  mealOptions,
  regionCodes,
  onlyEquipment,
  restrictionCostFactor,
  restrictionIds,
  ui,
  type LangCode,
  type MealOption,
  type RegionCode,
  type RestrictionId,
} from "@/content/randomizer";

/* -------------------------------------------------------------------------- */
/* Einstellungen                                                              */
/* -------------------------------------------------------------------------- */

export type BudgetMode = "smart" | "random";

/** Budget-Bereich eines Landes: Beträge von `min` bis `max` im Abstand `step`. */
export interface BudgetRange {
  min: number;
  max: number;
  step: number;
}
export type Difficulty = "easy" | "medium" | "hard";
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
  budgetMode: BudgetMode;
  difficulty: Difficulty;
  /** Budget-Bereich je Land; fehlt ein Land, gilt `defaultBudgetRange()`. */
  budgetRanges: Partial<Record<RegionCode, BudgetRange>>;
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
    budgetMode: "smart",
    difficulty: "medium",
    budgetRanges: {},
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

/** Bis zur Einführung von `knownRestrictions` gab es genau diese. */
const legacyRestrictions: RestrictionId[] = [
  "vegetarian", "vegan", "pescetarian", "low-carb", "high-protein",
  "gluten-free", "lactose-free", "halal", "air-fryer-only", "no-oven",
];

function sanitizeRestrictions(stored: unknown, known: unknown, fallback: RestrictionId[]): RestrictionId[] {
  if (!Array.isArray(stored)) return fallback;
  const chosen = stored.filter(isRestriction);
  const seen = new Set<RestrictionId>(Array.isArray(known) ? known.filter(isRestriction) : legacyRestrictions);
  const added = defaultRestrictionIds.filter((id) => !seen.has(id) && !chosen.includes(id));
  return [...chosen, ...added];
}

/** Gespeicherte (oder per URL übergebene) Werte gegen die aktuellen Daten prüfen. */
export function sanitizeSettings(input: unknown): Settings {
  // `budgetLists` gab es bis zur Umstellung auf Bereiche — wird unten übernommen.
  const raw = (typeof input === "object" && input !== null ? input : {}) as Partial<
    Record<keyof Settings | "budgetLists", unknown>
  >;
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

  const budgetRanges: Settings["budgetRanges"] = {};
  if (raw.budgetRanges && typeof raw.budgetRanges === "object") {
    for (const [code, range] of Object.entries(raw.budgetRanges)) {
      const valid = isRegion(code) ? sanitizeBudgetRange(range) : null;
      if (isRegion(code) && valid) budgetRanges[code] = valid;
    }
  }
  // Frühere Version: feste Budget-Liste → als Bereich übernehmen (20/40/60/80 → 20–80, Schritt 20).
  if (raw.budgetLists && typeof raw.budgetLists === "object") {
    for (const [code, list] of Object.entries(raw.budgetLists)) {
      if (!isRegion(code) || budgetRanges[code] || !Array.isArray(list)) continue;
      const values = list.filter((v): v is number => typeof v === "number" && v > 0).sort((a, b) => a - b);
      if (values.length === 0) continue;
      const gaps = values.slice(1).map((v, i) => v - values[i]).filter((gap) => gap > 0);
      const step = gaps.length > 0 ? Math.min(...gaps) : appData.regions[code].budget.step;
      const range = sanitizeBudgetRange({ min: values[0], max: values[values.length - 1], step });
      if (range) budgetRanges[code] = range;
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
    budgetMode: raw.budgetMode === "list" ? "random" : oneOf(raw.budgetMode, ["smart", "random"] as const, base.budgetMode),
    difficulty: oneOf(raw.difficulty, ["easy", "medium", "hard"] as const, base.difficulty),
    budgetRanges,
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

/** Landesklassiker gibt es nur in Ländern, für die die App welche hat. */
export function isRestrictionAvailable(id: RestrictionId, region: RegionCode): boolean {
  return id !== "classics" || Boolean(appData.classicsByRegion[region]);
}

export function restrictionPool(settings: Settings): RestrictionId[] {
  const available = (list: readonly RestrictionId[]) =>
    list.filter((id) => isRestrictionAvailable(id, settings.region));
  const pool = available(settings.restrictions);
  return pool.length > 0 ? pool : available(defaultRestrictionIds);
}

/**
 * Standard-Bereich = Rahmen des Budget-Reglers der App (DE: 20–200 €,
 * Schritt 5 €). Wer kleinere Challenges will, engt ihn im Panel ein.
 */
export function defaultBudgetRange(region: RegionCode): BudgetRange {
  const { min, max, step } = appData.regions[region].budget;
  return { min, max, step };
}

export function budgetRange(settings: Settings): BudgetRange {
  return settings.budgetRanges[settings.region] ?? defaultBudgetRange(settings.region);
}

/** Ganze, positive Zahlen; `max` ≥ `min`; sonst `null`. */
export function sanitizeBudgetRange(input: unknown): BudgetRange | null {
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const num = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.round(value) : null;
  const min = num(raw.min);
  const max = num(raw.max);
  const step = num(raw.step);
  if (min === null || max === null || step === null || max < min) return null;
  return { min, max, step };
}

/** Zufälliger Betrag aus min, min+step, … ≤ max. */
export function randomInRange(range: BudgetRange, random: () => number = Math.random): number {
  const count = Math.floor((range.max - range.min) / range.step) + 1;
  return range.min + Math.floor(random() * count) * range.step;
}

export function clampToRange(value: number, range: BudgetRange): number {
  return Math.min(range.max, Math.max(range.min, value));
}

/* -------------------------------------------------------------------------- */
/* Budget                                                                     */
/* -------------------------------------------------------------------------- */

function roundTo(value: number, step: number) {
  return Math.round(value / step) * step;
}

const difficultyRange: Record<Difficulty, [number, number]> = {
  easy: [1.1, 1.35],
  medium: [0.9, 1.12],
  hard: [0.75, 0.9],
};

/**
 * Budget, das zur gezogenen Kombination passt.
 *
 * Basis ist der Regions-Standard der App: Er gilt für 2 Personen und liegt
 * rund 40 % über den typischen Plankosten (DE: 60 € Standard, 35 € typisch
 * für 14 Abendessen-Portionen). Daraus ergibt sich ein Preis je Portion, der
 * mit Personen, Mahlzeiten und der Einschränkung hochgerechnet und mit dem
 * Schwierigkeits-Faktor gestreut wird. Gerundet wird auf das Raster des
 * Budget-Bereichs (von, von + Schritt, …) — dieselben Beträge, die auch
 * „Zufällig im Bereich“ ziehen kann.
 */
export function smartBudget(
  region: RegionCode,
  meals: MealOption,
  persons: number,
  restriction: RestrictionId,
  difficulty: Difficulty,
  random: () => number,
  grid: Pick<BudgetRange, "min" | "step"> = defaultBudgetRange(region),
): number {
  const base = appData.regions[region].budget.default;
  const perPortion = (base * 0.6) / 14;
  const portions =
    persons * meals.count * meals.types.reduce((sum, type) => sum + mealCostWeight[type], 0);
  const [lo, hi] = difficultyRange[difficulty];
  const factor = lo + (hi - lo) * random();
  const raw = perPortion * portions * restrictionCostFactor[restriction] * factor;
  return Math.max(grid.min, grid.min + roundTo(raw - grid.min, grid.step));
}

/* -------------------------------------------------------------------------- */
/* Ziehung                                                                    */
/* -------------------------------------------------------------------------- */

export interface Result {
  supermarket: string;
  meals: MealOption;
  persons: number;
  restriction: RestrictionId;
  budget: number;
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
      result: { ...r, meals },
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
 * wirken Serien von Videos abwechslungsreich.
 *
 * Budget im Modus „Passend“: Kombinationen, die mehr kosten würden als „bis“,
 * werden verworfen; günstigere bekommen mindestens „von“. Findet sich gar
 * keine passende (z. B. Personen fest auf 8), wird das Budget auf „bis“ gesetzt.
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

  const range = budgetRange(settings);
  let repeated: Result | null = null;
  let outOfRange: Result | null = null;

  for (let attempt = 0; attempt < 120; attempt += 1) {
    const supermarket = locks.supermarket ?? pick(supermarkets, random);
    const meal = meals.find((m) => m.id === locks.meals) ?? pick(meals, random);
    const personCount = locks.persons ?? pick(persons, random);
    const restriction = locks.restriction ?? pick(restrictions, random);

    let budget: number;
    let fits = true;
    if (locks.budget !== undefined) {
      budget = locks.budget;
    } else if (settings.budgetMode === "random") {
      budget = randomInRange(range, random);
    } else {
      budget = smartBudget(settings.region, meal, personCount, restriction, settings.difficulty, random, range);
      // Zu teuer für den Bereich → andere Kombination ziehen. Nach unten
      // begrenzt `smartBudget` selbst auf „von“ (dann eben großzügig).
      fits = budget <= range.max;
    }

    const candidate: Result = { supermarket, meals: meal, persons: personCount, restriction, budget };
    if (!fits) {
      outOfRange ??= { ...candidate, budget: clampToRange(budget, range) };
      continue;
    }
    const repeatsChain =
      !locks.supermarket && supermarkets.length > 1 && last?.supermarket === supermarket;
    if (!repeatsChain && !recent.has(comboKey(candidate))) return candidate;
    repeated ??= candidate;
  }
  return repeated ?? outOfRange!;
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

export function restrictionLabel(id: RestrictionId, lang: LangCode, region: RegionCode): string {
  const texts = appData.texts[lang];
  const strings = ui[lang];

  const equipment = onlyEquipment[id];
  if (equipment) {
    const name = texts.equipment[equipment] ?? equipment;
    const word = strings.lowercaseInOnly ? name.toLocaleLowerCase(intlLocale(lang, region)) : name;
    return strings.only.replace("{x}", word);
  }

  switch (id) {
    case "no-oven":
      return strings.noOven;
    case "no-stove":
      return strings.noStove;
    case "classics": {
      const key = appData.classicsByRegion[region];
      return (key && texts.preferences[key]) ?? id;
    }
    default:
      return texts.diets[id] ?? texts.preferences[id] ?? id;
  }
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
    restrictionLabel(result.restriction, lang, region),
    formatBudget(result.budget, region, lang),
  ].join(" – ");
}
