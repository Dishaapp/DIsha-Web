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
 *   src/locales/*.json                  Kettennamen, Diäten, Geräte, Mahlzeiten …
 *
 * Geschrieben wird:
 *   src/content/randomizer/app-data.generated.json
 *   public/randomizer/logos/<kette>.<ext>   (nur Logos, die die App referenziert)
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

const websiteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appRoot = path.resolve(
  process.argv[2] ??
    process.env.DISHA_APP_DIR ??
    path.join(websiteRoot, "..", "dishaapp", "dishaapp"),
);

const outJson = path.join(websiteRoot, "src", "content", "randomizer", "app-data.generated.json");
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

const STYLE_PREFERENCES = ["high-protein", "quick-meals", "meal-prep", "comfort-food", "exotic-dishes"];

/**
 * Landesklassiker je Region („Deutsche Klassiker“ nur in DE …). Steht in
 * configStore.ts, das zustand/MMKV importiert und sich deshalb nicht in der
 * Sandbox ausführen lässt — das Objekt-Literal wird direkt gelesen.
 */
const classicsByRegion = (() => {
  const source = fs.readFileSync(path.join(appRoot, "src", "store", "configStore.ts"), "utf8");
  const block = source.match(/export const regionClassicsPreference[^=]*=\s*\{([\s\S]*?)\};/);
  if (!block) throw new Error("regionClassicsPreference nicht gefunden (configStore.ts)");
  const out = {};
  for (const [, region, value] of block[1].matchAll(/([A-Z]{2}):\s*'([a-z-]+)'/g)) out[region] = value;
  return out;
})();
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

  // Vorlieben, die als Einschränkung im Randomizer taugen (+ alle Landesklassiker).
  const preferenceOptions = onboarding.food_preference_options;
  const preferences = {};
  for (const key of [...STYLE_PREFERENCES, ...Object.values(classicsByRegion)]) {
    if (preferenceOptions[key]) preferences[key] = preferenceOptions[key];
  }

  texts[lang] = {
    languageName: locale.profile.language_options[lang] ?? lang,
    regionNames: locale.profile.region_options,
    supermarkets: chainNames,
    mealTypes: locale.common.meal_types,
    persons,
    diets: onboarding.diet_options,
    equipment: onboarding.kitchen_equipment_options,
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
  classicsByRegion,
  regions,
  supermarkets,
  languages,
  texts,
};

fs.mkdirSync(path.dirname(outJson), { recursive: true });
fs.writeFileSync(outJson, `${JSON.stringify(data, null, 1)}\n`);

const withoutLogo = Object.entries(supermarkets)
  .filter(([, value]) => !value.logo)
  .map(([key]) => key);

console.log(`✓ ${regionValues.length} Länder, ${usedChains.size} Ketten, ${languages.length} Sprachen`);
console.log(`✓ ${copied} Logos nach public/randomizer/logos kopiert`);
console.log(`  ${withoutLogo.length} Ketten ohne Logo (Namenskachel): ${withoutLogo.join(", ")}`);
console.log(`✓ ${path.relative(websiteRoot, outJson)}`);
