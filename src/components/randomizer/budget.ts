/**
 * Budget des Randomizers — dieselbe Rechnung wie im Randomizer der App
 * (`dishaapp/features/onboarding/randomizer.ts` mit `src/plans/budgetBounds.ts`).
 *
 * Grundlage ist die Budget-Tabelle, die `scripts/sync-randomizer-data.mjs` mit
 * dem echten Seed-Planer der App vorrechnet: je Land, Mahlzeiten, Ernährung und
 * Personenzahl die planbare Untergrenze und die typischen Kosten. Daraus:
 *
 *   Budget = typische Kosten × Aufschlag der Region × Spielraum (realistisch 0,7–1,1)
 *
 * auf das Raster der Region gerundet und zwischen der planbaren Untergrenze und
 * dem Maximum des Budget-Reglers der App gehalten. Der Aufschlag macht aus den
 * Seed-Kosten (Anteile je Portion) einen echten Einkauf mit ganzen Packungen
 * (DE: 60 € Standard gegen 35 € Seed-Kosten → 1,71). Jede Ziehung ist so in der
 * App planbar und lässt sich dort im Budget-Screen einstellen. Bei 3 oder 5
 * Tagen zeigt das Video den Betrag für diese Tage (`budgetForDays`).
 *
 * Bewusst ohne Imports: Das Sync-Skript bündelt diese Datei mit dem Planer der
 * App und prüft jede Grenze stichprobenartig gegen die exakten Werte.
 */

/** Budget-Rahmen einer Region, wie in der App (`Regions[region].budget`). */
export interface RegionBudget {
  min: number;
  max: number;
  step: number;
  default: number;
}

/**
 * [planbare Untergrenze, typische Kosten] als Wochenbudget je Person in Cent auf
 * deutschem Discounter-Niveau (Ladenfaktor 1); `null` = für diese Personenzahl
 * keine passenden Rezepte.
 */
export type CostPair = readonly [number, number];

export interface BudgetModel {
  /** Verhältnis echter Einkauf zu Seed-Kosten (App: `realisticCostFactor`, nie unter 1). */
  realisticFactor: number;
  /** Preisfaktor je Laden (enthält Währung und Preisniveau des Landes). */
  storeFactors: Record<string, number>;
  /** Mahlzeiten-Option → Ernährung → Personen (Index 0 = 1 Person); `null` = nicht planbar. */
  costs: Record<string, Record<string, ReadonlyArray<CostPair | null> | null>>;
}

export interface BudgetBounds {
  /** Kleinstes planbares Wochenbudget (Untergrenze des Budget-Reglers der App). */
  min: number;
  /** Obergrenze des Budget-Reglers der App. */
  max: number;
  /** Typische Kosten ohne Budgetgrenze, im Rahmen des Reglers. */
  typical: number;
}

export type Difficulty = "easy" | "medium" | "hard";

/**
 * Spielraum um den realistischen Einkauf. „Realistisch" reicht weiter nach
 * unten als der Randomizer der App (0,95–1,15), damit auch mal knappe Beträge
 * kommen — DE, 2 Personen, 7× Abendessen bei Aldi: 35–55 € statt 50–60 €. Nach
 * unten hält die planbare Untergrenze, die App kann jede Ziehung planen.
 */
export const budgetFactorRange: Record<Difficulty, readonly [number, number]> = {
  easy: [1, 1.3],
  medium: [0.7, 1.1],
  hard: [0.55, 0.75],
};

/**
 * Gemessen wird am ersten Laden der Region, für die übrigen wird mit dem
 * Ladenfaktor hochgerechnet. Das trifft auf unter 1 % genau (der Planer wählt
 * je Laden minimal andere Gerichte) — die Grenzen rechnen diesen Spielraum
 * jeweils zur sicheren Seite ein.
 */
const STORE_TOLERANCE = 0.01;

/** Aufrunden auf Vielfache der Schrittweite, nie unter dem Minimum (App: `roundUpToGrid`). */
export function roundUpToGrid(value: number, budget: RegionBudget): number {
  return Math.max(budget.min, Math.ceil(value / budget.step - 1e-9) * budget.step);
}

/** Runden auf das Raster ab dem Minimum (App-Randomizer: `roundToGrid`). */
export function roundToGrid(value: number, budget: RegionBudget): number {
  return Math.max(budget.min, budget.min + Math.round((value - budget.min) / budget.step) * budget.step);
}

/** Grenzen des Wochenbudgets für eine Ziehung; `null` = in der App nicht planbar. */
export function budgetBounds(
  model: BudgetModel,
  budget: RegionBudget,
  supermarket: string,
  mealId: string,
  persons: number,
  restriction: string,
): BudgetBounds | null {
  const pair = model.costs[mealId]?.[restriction]?.[persons - 1];
  const storeFactor = model.storeFactors[supermarket];
  if (!pair || storeFactor === undefined) return null;

  const scale = (persons * storeFactor) / 100;
  const threshold = pair[0] * scale;
  const unlimited = pair[1] * scale;

  const min = roundUpToGrid(threshold * (1 + STORE_TOLERANCE), budget);
  // Der Regler reicht bis zum 1,5-Fachen der Untergrenze (App: `sliderHeadroomFactor`).
  const max = Math.max(budget.max, roundUpToGrid(roundUpToGrid(threshold * (1 - STORE_TOLERANCE), budget) * 1.5, budget));
  const typical = Math.min(max, Math.max(min, roundUpToGrid(unlimited, budget)));
  return { min, max, typical };
}

/**
 * Wochenbudget für den Budget-Screen der App, dessen Anteil für die Tage nicht
 * über `amount` liegt (abgerundet auf das Raster ab dem Minimum der Region).
 */
export function weeklyForAmount(amount: number, days: number, budget: RegionBudget): number {
  if (days >= 7) return amount;
  const value = (amount * 7) / days;
  return Math.max(budget.min, budget.min + Math.floor((value - budget.min) / budget.step + 1e-9) * budget.step);
}

/** Auf Vielfache der Schrittweite runden, mindestens eine Stufe (Beträge für einzelne Tage). */
export function roundToStep(value: number, step: number): number {
  return Math.max(step, Math.round(value / step) * step);
}

export interface ChallengeBudget {
  /** Betrag für die gezogenen Tage — steht im Video. */
  amount: number;
  /** Wochenbudget für den Budget-Screen der App (bei 7 Tagen = `amount`). */
  weekly: number;
}

/**
 * Die App rechnet immer mit einem Wochenbudget und plant bei 3 oder 5 Tagen
 * anteilig (Wochenbudget × Tage / 7); so zeigt es danach auch ihre
 * Budget-Karte. Im Video steht deshalb der Betrag für die gezogenen Tage —
 * „3× Abendessen für 95 €" wäre kein realistischer Einkauf. Das Wochenbudget
 * für die App ist das größte im Raster, dessen Anteil nicht über diesem Betrag
 * liegt: Der Plan in der App bleibt so sicher unter dem Betrag aus dem Video.
 * Ohne `bounds` (fest eingestelltes Budget) gilt nur das Minimum der Region.
 */
export function budgetForDays(
  weekly: number,
  days: number,
  budget: RegionBudget,
  bounds: BudgetBounds | null,
): ChallengeBudget {
  if (days >= 7) return { amount: weekly, weekly };

  let amount = roundToStep((weekly * days) / 7, budget.step);
  let appWeekly = weeklyForAmount(amount, days, budget);
  const min = bounds?.min ?? budget.min;
  if (appWeekly < min) {
    appWeekly = min;
    amount = Math.ceil((min * days) / 7 / budget.step - 1e-9) * budget.step;
  }
  if (bounds && appWeekly > bounds.max) appWeekly = bounds.max;
  return { amount, weekly: appWeekly };
}

/** Zieht ein Wochenbudget im Rahmen der Grenzen (App: `drawBudget`). */
export function drawBudget(
  bounds: BudgetBounds,
  budget: RegionBudget,
  realisticFactor: number,
  [low, high]: readonly [number, number],
  random: () => number,
): number {
  const target = bounds.typical * realisticFactor * (low + (high - low) * random());
  return Math.min(bounds.max, Math.max(bounds.min, roundToGrid(target, budget)));
}
