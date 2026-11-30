/**
 * Budget-Tabelle des TikTok-Randomizers — mit dem Seed-Planer der App vorgerechnet.
 * Wird von `sync-randomizer-data.mjs` aufgerufen, nicht direkt.
 *
 * Der Randomizer der App (`features/onboarding/randomizer.ts`) prüft jede Ziehung
 * mit dem Planer. Die Website kann das nicht live, deshalb hier vorab: je Land,
 * Mahlzeiten-Option, Ernährung und Personenzahl
 *   - die planbare Untergrenze (Schwelle, ab der kein `budget-too-low` mehr kommt),
 *   - die typischen Kosten (Plan ohne Budgetgrenze),
 * beides als Wochenbudget je Person auf Ladenfaktor 1. Die Kombinationen werden
 * genau so gebaut wie im Randomizer der App (`buildRandomizerConfig` +
 * `buildOnboardingPlanInput`). Gemessen wird am ersten Laden der Region; die
 * übrigen skalieren mit ihrem Preisfaktor (geprüft: < 1 % Abweichung). Die
 * Personenzahl skaliert dagegen nicht linear (Rezepte haben `persons_min/max`),
 * deshalb wird jede einzeln gerechnet.
 *
 * Danach eine Stichprobe je Land gegen die exakten Grenzen der App
 * (`computeBudgetBounds`) und ein echter Planlauf mit dem knappsten Budget, das
 * die Website ziehen kann. Weicht etwas ab, bricht der Sync ab.
 *
 * Der Planer wird mit dem esbuild des App-Repos gebündelt (wie `npm run
 * verify:randomizer` dort) und rechnet in Worker-Threads, eine Region je Auftrag.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

/* ------------------------------------------------------------------------ */
/* Bündeln                                                                  */
/* ------------------------------------------------------------------------ */

async function bundleAppPlanner(appRoot, budgetMathFile) {
  let esbuild;
  try {
    esbuild = createRequire(path.join(appRoot, "package.json"))("esbuild");
  } catch {
    throw new Error(`esbuild im App-Repo nicht gefunden – dort einmal \`npm install\` ausführen (${appRoot})`);
  }

  const entry = `
    export { buildRandomizerConfig, randomizerRestrictions, realisticCostFactor } from './features/onboarding/randomizer';
    export { buildOnboardingPlanInput } from './features/onboarding/plan-input';
    export { Regions } from './src/constants/regions';
    export { computeBudgetBounds } from './src/plans/budgetBounds';
    export { parsePlanConflict } from './src/plans/planConflict';
    export { buildSeedPlan, getSupermarketCostMultiplier, SeedPlanUnavailableError } from './src/seed/seedPlanBuilder';
    export * as budgetMath from ${JSON.stringify(budgetMathFile)};
  `;
  const stub = (name) => path.join(appRoot, "scripts", "_stubs", `${name}.js`);
  const result = await esbuild.build({
    stdin: { contents: entry, resolveDir: appRoot, sourcefile: "randomizer-budgets-entry.ts", loader: "ts" },
    absWorkingDir: appRoot,
    bundle: true,
    platform: "node",
    format: "cjs",
    write: false,
    logLevel: "error",
    define: { __DEV__: "false" },
    loader: { ".json": "json" },
    alias: {
      "react-native": stub("react-native"),
      "react-native-mmkv": stub("react-native-mmkv"),
      "expo-localization": stub("expo-localization"),
      "expo-notifications": stub("expo-notifications"),
    },
  });

  const file = path.join(os.tmpdir(), `disha-randomizer-planner-${process.pid}.cjs`);
  fs.writeFileSync(file, result.outputFiles[0].text);
  return file;
}

/* ------------------------------------------------------------------------ */
/* Rechnen (im Worker)                                                      */
/* ------------------------------------------------------------------------ */

/** Fester Zufall wie in `budgetBounds.ts`: dieselben Vorgaben ergeben dieselben Kosten. */
const deterministicRandom = () => 0.5;

function createPlanner(app, region, language) {
  const appRestrictions = new Set(app.randomizerRestrictions);

  const input = (supermarket, meal, persons, diet) => {
    if (!appRestrictions.has(diet) && diet !== "halal") {
      throw new Error(`„${diet}“ kennt der Randomizer der App nicht – Abbildung in randomizer-budgets.mjs ergänzen`);
    }
    const combination = { supermarket, meals: meal, persons, restriction: diet };
    const config = app.buildRandomizerConfig(region, combination);
    // Halal zieht der Randomizer der App nicht; in der App ist es eine Ernährungsweise.
    if (diet === "halal") config.dietStyle = "halal";
    return app.buildOnboardingPlanInput(config, language, meal.types);
  };

  /** Planlauf mit Wochenbudget; 0 = ohne Budgetgrenze. `null` = keine Rezepte. */
  const run = (planInput, budgetWeekly) => {
    try {
      const { planData } = app.buildSeedPlan({ ...planInput, budgetWeekly }, deterministicRandom);
      return { cost: planData.totalEstimate ?? 0, conflict: app.parsePlanConflict(String(planData.rawJson)) };
    } catch (error) {
      if (error instanceof app.SeedPlanUnavailableError) return null;
      throw error;
    }
  };

  return { input, run };
}

/** Untergrenze und typische Kosten einer Kombination als Wochenbudget; `null` = nicht planbar. */
function measure(planner, planInput, days) {
  const unlimited = planner.run(planInput, 0);
  if (!unlimited || unlimited.conflict) return null; // ohne Budget nur `meal-types-unavailable` möglich
  const weekly = (cost) => (cost * 7) / days;
  const feasible = (budgetWeekly) => !planner.run(planInput, budgetWeekly).conflict?.reasons.includes("budget-too-low");

  // Ein viel zu knapper Lauf liefert eine günstige Auswahl – deren Kosten reichen fast immer.
  let high = weekly(planner.run(planInput, 1).cost);
  for (let guard = 0; !feasible(high); guard += 1) {
    if (guard > 20) throw new Error("Keine planbare Obergrenze gefunden");
    high = Math.max(high * 1.25, weekly(unlimited.cost));
  }
  let low = 0;
  for (let i = 0; i < 12; i += 1) {
    const mid = (low + high) / 2;
    if (feasible(mid)) high = mid;
    else low = mid;
  }
  return { threshold: high, unlimited: weekly(unlimited.cost) };
}

function computeRegion(app, { region, language, meals, diets, maxPersons }) {
  const planner = createPlanner(app, region, language);
  const stores = app.Regions[region].supermarkets;
  const reference = stores[0];
  const referenceFactor = app.getSupermarketCostMultiplier(reference, region);

  const storeFactors = {};
  for (const store of stores) storeFactors[store] = app.getSupermarketCostMultiplier(store, region);

  const costs = {};
  for (const meal of meals) {
    costs[meal.id] = {};
    for (const diet of diets) {
      const row = [];
      for (let persons = 1; persons <= maxPersons; persons += 1) {
        const result = measure(planner, planner.input(reference, meal, persons, diet), meal.count);
        const perPerson = (value) => Math.round((value / (persons * referenceFactor)) * 100);
        row.push(result ? [perPerson(result.threshold), perPerson(result.unlimited)] : null);
      }
      costs[meal.id][diet] = row.some(Boolean) ? row : null;
    }
  }

  return {
    realisticFactor: Math.round(app.realisticCostFactor(region, language) * 10000) / 10000,
    storeFactors,
    costs,
  };
}

function mulberry32(seed) {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stichprobe: Grenzen der Website gegen die exakten der App, knappstes Budget gegen den Planer. */
function selfCheck(app, model, { region, language, meals, diets, maxPersons, samples }) {
  const planner = createPlanner(app, region, language);
  const { budgetMath } = app;
  const regionBudget = app.Regions[region].budget;
  const stores = Object.keys(model.storeFactors);
  const random = mulberry32([...region].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7));
  const pick = (list) => list[Math.floor(random() * list.length)];
  const [hardLow] = budgetMath.budgetFactorRange.hard;
  const [, easyHigh] = budgetMath.budgetFactorRange.easy;

  const problems = [];
  let checked = 0;
  let exactMin = 0;
  let exactMax = 0;
  for (let i = 0; i < samples; i += 1) {
    const store = pick(stores);
    const meal = pick(meals);
    const persons = 1 + Math.floor(random() * maxPersons);
    const diet = pick(diets);
    const label = `${region} ${store} ${meal.id} ${persons}P ${diet}`;
    const bounds = budgetMath.budgetBounds(model, regionBudget, store, meal.id, persons, diet);
    if (!bounds) continue;

    const planInput = planner.input(store, meal, persons, diet);
    const exact = app.computeBudgetBounds(planInput, regionBudget);
    checked += 1;
    if (exact.minFeasible === null) {
      problems.push(`${label}: Tabelle planbar, App nicht`);
      continue;
    }
    if (bounds.min < exact.sliderMin) problems.push(`${label}: Untergrenze ${bounds.min} < App ${exact.sliderMin}`);
    if (bounds.max > exact.sliderMax) problems.push(`${label}: Obergrenze ${bounds.max} > App ${exact.sliderMax}`);
    if (bounds.min === exact.sliderMin) exactMin += 1;
    if (bounds.max === exact.sliderMax) exactMax += 1;

    // Knappste und großzügigste Ziehung: in der App planbar, Plan nie über dem Betrag im Video.
    for (const factor of [[hardLow, hardLow], [easyHigh, easyHigh]]) {
      const drawn = budgetMath.drawBudget(bounds, regionBudget, model.realisticFactor, factor, () => 0);
      const { amount, weekly } = budgetMath.budgetForDays(drawn, meal.count, regionBudget, bounds);
      const result = planner.run(planInput, weekly);
      if (!result || result.conflict) problems.push(`${label}: Wochenbudget ${weekly} nicht planbar`);
      else if (result.cost > amount) problems.push(`${label}: Plan ${result.cost} über Betrag ${amount}`);
    }
  }
  return { checked, exactMin, exactMax, problems };
}

if (!isMainThread) {
  const app = createRequire(workerData.bundleFile)(workerData.bundleFile);
  parentPort.on("message", (job) => {
    try {
      const model = computeRegion(app, { ...workerData.options, ...job });
      const check = selfCheck(app, model, { ...workerData.options, ...job });
      parentPort.postMessage({ region: job.region, model, check });
    } catch (error) {
      parentPort.postMessage({ region: job.region, error: error?.stack ?? String(error) });
    }
  });
}

/* ------------------------------------------------------------------------ */
/* Steuerung (Haupt-Thread)                                                 */
/* ------------------------------------------------------------------------ */

/**
 * @param {object} options
 * @param {string} options.appRoot
 * @param {string} options.budgetMathFile  src/components/randomizer/budget.ts der Website
 * @param {string[]} options.regions
 * @param {Record<string, string>} options.languageByRegion
 * @param {{id: string, count: number, types: string[]}[]} options.meals
 * @param {string[]} options.diets
 * @param {number} options.maxPersons
 */
export async function computeRandomizerBudgets({ appRoot, budgetMathFile, regions, languageByRegion, meals, diets, maxPersons }) {
  const bundleFile = await bundleAppPlanner(appRoot, budgetMathFile);
  const workerCount = Math.max(1, Math.min(regions.length, 8, os.availableParallelism() - 1));
  const queue = [...regions];
  const models = {};
  const checks = [];
  const started = Date.now();

  try {
    await new Promise((resolve, reject) => {
      let running = 0;
      let failed = false;
      const workers = [];
      const next = (worker) => {
        const region = queue.shift();
        if (!region) {
          void worker.terminate();
          running -= 1;
          if (running === 0) resolve();
          return;
        }
        worker.postMessage({ region, language: languageByRegion[region] });
      };

      for (let i = 0; i < workerCount; i += 1) {
        const worker = new Worker(new URL(import.meta.url), {
          workerData: { bundleFile, options: { meals, diets, maxPersons, samples: 40 } },
        });
        workers.push(worker);
        running += 1;
        worker.on("message", (message) => {
          if (failed) return;
          if (message.error) {
            failed = true;
            for (const w of workers) void w.terminate();
            reject(new Error(`Budget-Tabelle ${message.region}:\n${message.error}`));
            return;
          }
          models[message.region] = message.model;
          checks.push({ region: message.region, ...message.check });
          const done = Object.keys(models).length;
          process.stdout.write(`\r  Budget-Tabelle: ${done}/${regions.length} Länder (${Math.round((Date.now() - started) / 1000)} s)`);
          next(worker);
        });
        worker.on("error", (error) => {
          if (failed) return;
          failed = true;
          for (const w of workers) void w.terminate();
          reject(error);
        });
        next(worker);
      }
    });
  } finally {
    fs.rmSync(bundleFile, { force: true });
  }
  process.stdout.write("\n");

  const problems = checks.flatMap((check) => check.problems);
  const checked = checks.reduce((sum, check) => sum + check.checked, 0);
  const exactMin = checks.reduce((sum, check) => sum + check.exactMin, 0);
  const exactMax = checks.reduce((sum, check) => sum + check.exactMax, 0);
  if (problems.length > 0) {
    throw new Error(`Stichprobe gegen die App: ${problems.length} Abweichungen\n  ${problems.slice(0, 30).join("\n  ")}`);
  }

  // In der Reihenfolge der Regionen schreiben, nicht in der Reihenfolge der Worker.
  const ordered = {};
  for (const region of regions) ordered[region] = models[region];
  return {
    models: ordered,
    summary: `${checked} Stichproben gegen die App ohne Abweichung (Untergrenze exakt: ${Math.round((exactMin / checked) * 100)} %, Obergrenze exakt: ${Math.round((exactMax / checked) * 100)} %)`,
  };
}
