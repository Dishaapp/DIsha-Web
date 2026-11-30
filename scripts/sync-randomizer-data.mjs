#!/usr/bin/env node
/**
 * Übernimmt die Markt-Daten der Disha-App in den TikTok-Randomizer (/randomizer).
 *
 *   node scripts/sync-randomizer-data.mjs [Pfad-zum-App-Repo]
 *
 * Standard-Pfad: ../dishaapp/dishaapp (Desktop-Struktur), alternativ per
 * Argument oder Umgebungsvariable DISHA_APP_DIR.
 *
 * Gelesen werden genau die Dateien, die auch die App selbst nutzt — damit
 * Länder, Währungen, Budgets, Supermärkte, Logos und Übersetzungen nie
 * auseinanderlaufen:
 *   src/constants/regions.ts            Länder, Währung, Budget-Rahmen, Ketten
 *   src/constants/supermarket-logos.ts  Logo-Dateien + Kachelfarbe
 *   src/constants/option-icons.ts       Monogramm + Markenfarben (Fallback)
 *   src/locales/*.json                  Kettennamen, Ernährung, Mahlzeiten …
 *   Seed-Planer + Randomizer der App    Budget-Tabelle (siehe randomizer-budgets.mjs)
 *
 * Geschrieben wird:
 *   src/content/randomizer/app-data.generated.json
 *   src/content/randomizer/budgets.generated.json
 *   public/randomizer/logos/<kette>.<ext>   (nur Logos, die die App referenziert)
 *
 * Die Budget-Tabelle rechnet der Planer der App vor (2–3 Minuten) und prüft
 * sie danach stichprobenartig gegen die exakten Werte der App.
 *
 * Die TS-Dateien der App werden mit dem TypeScript-Compiler der Website
 * transpiliert und in einer Sandbox ausgeführt. `require()` auf Bilddateien
 * liefert dabei den absoluten Dateipfad zurück statt eines Metro-Assets.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import ts from "typescript";

import { computeRandomizerBudgets } from "./randomizer-budgets.mjs";

const websiteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appRoot = path.resolve(
  process.argv[2] ??
    process.env.DISHA_APP_DIR ??
    path.join(websiteRoot, "..", "dishaapp", "dishaapp"),
);

const contentDir = path.join(websiteRoot, "src", "content", "randomizer");
const outJson = path.join(contentDir, "app-data.generated.json");
const outBudgets = path.join(contentDir, "budgets.generated.json");
const outLogos = path.join(websiteRoot, "public", "randomizer", "logos");
const publicLogoBase = "/randomizer/logos";

if (!fs.existsSync(path.join(appRoot, "src", "constants", "regions.ts"))) {
  console.error(`✗ App-Repo nicht gefunden: ${appRoot}`);
  console.error("  Pfad als Argument übergeben: node scripts/sync-randomizer-data.mjs <pfad>");
  process.exit(1);
}

/* ------------------------------------------------------------------------ */
/* Mini-Modul-Loader für die TS-Konstanten der App                          */
/* ------------------------------------------------------------------------ */

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg)$/i;
const moduleCache = new Map();

function loadTsModule(file) {
  if (moduleCache.has(file)) return moduleCache.get(file).exports;

  const source = fs.readFileSync(file, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: file,
  });

  const mod = { exports: {} };
  moduleCache.set(file, mod);

  const localRequire = (specifier) => {
    if (specifier.startsWith(".")) {
      const resolved = path.resolve(path.dirname(file), specifier);
      if (IMAGE_EXT.test(resolved)) return resolved; // Asset → Dateipfad
      for (const candidate of [resolved, `${resolved}.ts`, `${resolved}.tsx`]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return loadTsModule(candidate);
        }
      }
      throw new Error(`Import nicht auflösbar: ${specifier} (in ${file})`);
    }
    // Externe Pakete (react-native …) werden nur als Typ gebraucht.
    return {};
  };

  vm.runInNewContext(outputText, {
    module: mod,
    exports: mod.exports,
    require: localRequire,
    console,
  });
  return mod.exports;
}

const constantsDir = path.join(appRoot, "src", "constants");
const { regionValues, Regions } = loadTsModule(path.join(constantsDir, "regions.ts"));
const { supermarketLogos } = loadTsModule(path.join(constantsDir, "supermarket-logos.ts"));
const { supermarketMonograms, supermarketColors, householdSizeRange } = loadTsModule(
  path.join(constantsDir, "option-icons.ts"),
);
// Mahlzeiten, Ernährung und Sprache je Land des Randomizers (ohne Imports, siehe Datei).
const catalog = loadTsModule(path.join(contentDir, "catalog.ts"));

const missingRegions = regionValues.filter((region) => !catalog.defaultLanguageForRegion[region]);
if (missingRegions.length > 0) {
  console.error(`✗ Neue Länder in der App: ${missingRegions.join(", ")}`);
  console.error("  In src/content/randomizer/catalog.ts bei RegionCode und defaultLanguageForRegion ergänzen.");
  process.exit(1);
}

/* ------------------------------------------------------------------------ */
/* Regionen + Supermärkte                                                   */
/* ------------------------------------------------------------------------ */

const regions = {};
const usedChains = new Set();
for (const region of regionValues) {
  const config = Regions[region];
  regions[region] = {
    currency: config.currency,
    budget: { ...config.budget },
    supermarkets: [...config.supermarkets],
  };
  for (const chain of config.supermarkets) usedChains.add(chain);
}

fs.rmSync(outLogos, { recursive: true, force: true });
fs.mkdirSync(outLogos, { recursive: true });

const supermarkets = {};
let copied = 0;
for (const chain of [...usedChains].sort()) {
  const logo = supermarketLogos[chain];
  let logoUrl = null;
  if (logo) {
    const ext = path.extname(logo.source).toLowerCase();
    fs.copyFileSync(logo.source, path.join(outLogos, `${chain}${ext}`));
    logoUrl = `${publicLogoBase}/${chain}${ext}`;
    copied += 1;
  }
  const brand = supermarketColors[chain] ?? { background: "#1A3A2A", foreground: "#FFFFFF" };
  supermarkets[chain] = {
    logo: logoUrl,
    tile: logo?.background ?? brand.background,
    brand,
    monogram: supermarketMonograms[chain] ?? chain.slice(0, 1).toUpperCase(),
  };
}

/* ------------------------------------------------------------------------ */
/* Übersetzungen                                                            */
/* ------------------------------------------------------------------------ */

const localesDir = path.join(appRoot, "src", "locales");
const languages = fs
  .readdirSync(localesDir)
  .filter((name) => name.endsWith(".json"))
  .map((name) => name.replace(/\.json$/, ""))
  .sort((a, b) => (a === "de" ? -1 : b === "de" ? 1 : a === "en" ? -1 : b === "en" ? 1 : a.localeCompare(b)));

const readLocale = (lang) => JSON.parse(fs.readFileSync(path.join(localesDir, `${lang}.json`), "utf8"));

/** Ernährung, die in der App eine Vorliebe ist und keine Ernährungsweise. */
const PREFERENCE_DIETS = ["high-protein"];

const en = readLocale("en");
const enChains = en.onboarding.supermarket_options;

const texts = {};
for (const lang of languages) {
  const locale = readLocale(lang);
  const onboarding = locale.onboarding;

  // Kettennamen sind meist sprachunabhängig – nur Abweichungen von EN speichern.
  const chainNames = {};
  for (const chain of usedChains) {
    const name = onboarding.supermarket_options?.[chain] ?? enChains[chain];
    if (lang === "en" || name !== enChains[chain]) chainNames[chain] = name;
  }

  const persons = {};
  for (const [key, value] of Object.entries(locale.today ?? {})) {
    if (key.startsWith("persons_")) persons[key.slice("persons_".length)] = value;
  }

  const preferenceOptions = onboarding.food_preference_options;
  const preferences = {};
  for (const key of PREFERENCE_DIETS) {
    if (preferenceOptions[key]) preferences[key] = preferenceOptions[key];
  }

  texts[lang] = {
    languageName: locale.profile.language_options[lang] ?? lang,
    regionNames: locale.profile.region_options,
    supermarkets: chainNames,
    mealTypes: locale.common.meal_types,
    persons,
    diets: onboarding.diet_options,
    preferences,
  };
}

/* ------------------------------------------------------------------------ */
/* Schreiben                                                                */
/* ------------------------------------------------------------------------ */

const data = {
  $comment:
    "GENERIERT von scripts/sync-randomizer-data.mjs aus dem App-Repo – nicht von Hand bearbeiten.",
  householdSizeRange: { ...householdSizeRange },
  regions,
  supermarkets,
  languages,
  texts,
};

// Jede Ernährung des Randomizers braucht eine Beschriftung aus der App.
for (const lang of languages) {
  const missing = catalog.restrictionIds.filter((id) => !texts[lang].diets[id] && !texts[lang].preferences[id]);
  if (missing.length > 0) {
    console.error(`✗ Keine App-Beschriftung für ${missing.join(", ")} (${lang}.json)`);
    process.exit(1);
  }
}

fs.mkdirSync(path.dirname(outJson), { recursive: true });
fs.writeFileSync(outJson, `${JSON.stringify(data, null, 1)}\n`);

/* ------------------------------------------------------------------------ */
/* Budget-Tabelle                                                           */
/* ------------------------------------------------------------------------ */

const budgets = await computeRandomizerBudgets({
  appRoot,
  budgetMathFile: path.join(websiteRoot, "src", "components", "randomizer", "budget.ts"),
  regions: regionValues,
  languageByRegion: catalog.defaultLanguageForRegion,
  meals: catalog.mealOptions,
  diets: [...catalog.restrictionIds],
  maxPersons: householdSizeRange.max,
});

/** JSON mit Einrückung, die Personen-Reihe einer Ernährung aber auf einer Zeile. */
function formatBudgets(value) {
  const rows = new Map();
  const json = JSON.stringify(
    value,
    (key, entry) => {
      if (Array.isArray(entry) && entry.length > 0 && entry.every((item) => item === null || Array.isArray(item))) {
        const token = `__row_${rows.size}__`;
        rows.set(token, JSON.stringify(entry));
        return token;
      }
      return entry;
    },
    1,
  );
  return json.replace(/"(__row_\d+__)"/g, (_, token) => rows.get(token));
}

fs.writeFileSync(
  outBudgets,
  `${formatBudgets({
    $comment:
      "GENERIERT von scripts/sync-randomizer-data.mjs mit dem Seed-Planer der App – nicht von Hand bearbeiten. " +
      "costs: Mahlzeiten → Ernährung → je Personenzahl (ab 1) [planbare Untergrenze, typische Kosten] " +
      "als Wochenbudget je Person in Cent bei Ladenfaktor 1; null = in der App nicht planbar.",
    regions: budgets.models,
  })}\n`,
);

const withoutLogo = Object.entries(supermarkets)
  .filter(([, value]) => !value.logo)
  .map(([key]) => key);

console.log(`✓ ${regionValues.length} Länder, ${usedChains.size} Ketten, ${languages.length} Sprachen`);
console.log(`✓ ${copied} Logos nach public/randomizer/logos kopiert`);
console.log(`  ${withoutLogo.length} Ketten ohne Logo (Namenskachel): ${withoutLogo.join(", ")}`);
console.log(`✓ ${path.relative(websiteRoot, outJson)}`);
console.log(`✓ ${budgets.summary}`);
console.log(`✓ ${path.relative(websiteRoot, outBudgets)}`);
