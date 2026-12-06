import type { LangCode } from "@/content/randomizer";

/**
 * Texte der Bedienung: Leiste unter dem Bild, Hinweise und Einstellungen.
 * Nicht die Zeilen im Video — die kommen aus den App-Texten in der Sprache,
 * die im Panel unter „Sprache im Video“ steht.
 *
 * Deutsch für den Haupt-Randomizer, Schwedisch für /randomizer/sverige.
 */
export interface ControlsText {
  /** Sprache für Ketten, Mahlzeiten und Ernährung im Panel. */
  lang: LangCode;
  /** Für Datum und Uhrzeit im Verlauf. */
  dateLocale: string;

  /* Leiste und Hinweise */
  controls: string;
  soundOn: string;
  soundOff: string;
  reset: string;
  settings: string;
  creator: string;
  keyHint: (key: string) => string;
  creatorToast: string;
  iphoneToast: string;
  exitCreator: string;

  /* Panel allgemein */
  close: string;
  done: string;
  copied: string;
  copyFailed: string;
  decrease: (label: string) => string;
  increase: (label: string) => string;

  /* Land & Sprache */
  placeTitle: string;
  placeHint: string;
  region: string;
  videoLanguage: string;
  copyRegionLink: string;
  /** Hinweis, wenn der Link fest auf ein Land eingestellt ist. */
  fixedHint: (region: string) => string;
  copyLink: string;
  startCreator: string;

  /* Ablauf */
  flowTitle: string;
  reveal: string;
  revealAuto: string;
  revealStep: string;
  speed: string;
  speedFast: string;
  speedNormal: string;
  speedDramatic: string;
  sound: string;
  on: string;
  off: string;
  volume: string;

  /* Supermärkte */
  chainsTitle: (active: number, total: number) => string;
  chainsHint: string;
  chainDisplay: string;
  chainLogo: string;
  chainName: string;
  allChains: string;
  logoChains: string;

  /* Mahlzeiten, Personen, Ernährung */
  meals: string;
  persons: string;
  from: string;
  to: string;
  diet: string;
  dietHint: string;

  /* Budget */
  budgetTitle: (currency: string) => string;
  budgetHint: string;
  leeway: string;
  leewayEasy: string;
  leewayMedium: string;
  leewayHard: string;
  examples: (chain: string) => string;

  /* Nächste Ziehung festlegen */
  locksTitle: (count: number) => string;
  locksHint: string;
  supermarket: string;
  random: string;
  allRandom: string;

  /* Überschrift */
  headingTitle: string;
  headingHint: string;
  headingLabel: string;
  headingNone: string;

  /* Verlauf */
  historyTitle: string;
  historyHint: string;
  copyCurrent: string;
  appBudgetLead: string;
  perWeek: (amount: string) => string;
  appBudgetShare: (days: number, max: string) => string;
  noHistory: string;
  copy: string;
  clearHistory: string;

  /* Tastenkürzel */
  keysTitle: string;
  keys: Array<[key: string, action: string]>;
}

const de: ControlsText = {
  lang: "de",
  dateLocale: "de-DE",

  controls: "Steuerung",
  soundOn: "Ton an",
  soundOff: "Ton aus",
  reset: "Zurücksetzen",
  settings: "Einstellungen",
  creator: "Creator-Modus",
  keyHint: (key) => `Taste ${key}`,
  creatorToast: "Creator-Modus · Beenden: Esc oder 2× oben links tippen",
  iphoneToast: "Echtes Vollbild am iPhone: Teilen → „Zum Home-Bildschirm“ und von dort öffnen",
  exitCreator: "Creator-Modus beenden (doppelt tippen)",

  close: "Schließen",
  done: "Fertig",
  copied: "Kopiert",
  copyFailed: "Kopieren nicht möglich",
  decrease: (label) => `${label} verringern`,
  increase: (label) => `${label} erhöhen`,

  placeTitle: "Land & Sprache",
  placeHint: "Land bestimmt Supermärkte, Währung und Budget-Rahmen — wie in der App.",
  region: "Land",
  videoLanguage: "Sprache im Video",
  copyRegionLink: "Link für dieses Land kopieren",
  fixedHint: (region) =>
    `Dieser Link ist fest auf ${region} eingestellt — Supermärkte, Währung und Budget wie in der App.`,
  copyLink: "Link kopieren",
  startCreator: "Creator-Modus starten",

  flowTitle: "Ablauf",
  reveal: "Aufdecken",
  revealAuto: "Alle nacheinander",
  revealStep: "Pro Tipp eine Zeile",
  speed: "Tempo",
  speedFast: "Schnell",
  speedNormal: "Normal",
  speedDramatic: "Dramatisch",
  sound: "Sound",
  on: "An",
  off: "Aus",
  volume: "Lautstärke",

  chainsTitle: (active, total) => `Supermärkte · ${active} von ${total}`,
  chainsHint: "Antippen zum (De-)Aktivieren. Ketten ohne Logo-Datei erscheinen als Namenskachel.",
  chainDisplay: "Anzeige im Video",
  chainLogo: "Logo",
  chainName: "Name",
  allChains: "Alle",
  logoChains: "Nur mit Logo",

  meals: "Mahlzeiten",
  persons: "Personen",
  from: "von",
  to: "bis",
  diet: "Ernährung",
  dietHint: "Nur Ernährungsweisen, die es genau so in der App gibt. Halal ist standardmäßig aus.",

  budgetTitle: (currency) => `Budget (${currency})`,
  budgetHint:
    "Der echte Einkauf für Laden, Personen, Mahlzeiten und Ernährung, vorgerechnet mit dem Planer der App — " +
    "mal knapp, mal entspannt, aber jede Ziehung lässt sich dort planen. Bei 3× oder 5× steht im Video der " +
    "Betrag für diese Tage; im Budget-Screen der App stellt man das Wochenbudget ein (steht nach der Ziehung " +
    "unten bei „Verlauf“).",
  leeway: "Spielraum",
  leewayEasy: "Großzügig",
  leewayMedium: "Realistisch",
  leewayHard: "Knapp",
  examples: (chain) => `Beispiele bei ${chain}:`,

  locksTitle: (count) => `Nächste Ziehung festlegen${count ? ` · ${count} fest` : ""}`,
  locksHint:
    "Gilt nur für die nächste Ziehung — die Zeilen mischen trotzdem ganz normal durch. Praktisch für geplante Serien.",
  supermarket: "Supermarkt",
  random: "Zufall",
  allRandom: "Alles auf Zufall",

  headingTitle: "Überschrift (optional)",
  headingHint: "Kleine Zeile über der Ziehung, z. B. „Wochenplan-Challenge“. Leer lassen = keine.",
  headingLabel: "Text",
  headingNone: "keine",

  historyTitle: "Verlauf",
  historyHint: "Für Caption und Planung — die letzten 50 Ziehungen bleiben in diesem Browser gespeichert.",
  copyCurrent: "Aktuelles Ergebnis kopieren",
  appBudgetLead: "In der App im Budget-Screen einstellen:",
  perWeek: (amount) => `${amount} pro Woche`,
  appBudgetShare: (days, max) => ` — die App plant davon ${days}/7 für die ${days} Tage, also höchstens ${max}.`,
  noHistory: "Noch keine Ziehungen.",
  copy: "Kopieren",
  clearHistory: "Verlauf löschen",

  keysTitle: "Tastenkürzel",
  keys: [
    ["Leertaste / Enter / →", "Drehen (auch Bluetooth-Presenter)"],
    ["F", "Creator-Modus an/aus"],
    ["M", "Ton an/aus"],
    ["R", "Zurücksetzen"],
    ["S", "Einstellungen"],
    ["Esc", "Panel schließen / Creator-Modus beenden"],
  ],
};

const sv: ControlsText = {
  lang: "sv",
  dateLocale: "sv-SE",

  controls: "Kontroller",
  soundOn: "Ljud på",
  soundOff: "Ljud av",
  reset: "Återställ",
  settings: "Inställningar",
  creator: "Creator-läge",
  keyHint: (key) => `Tangent ${key}`,
  creatorToast: "Creator-läge · Avsluta: Esc eller tryck 2× uppe till vänster",
  iphoneToast: "Riktig helskärm på iPhone: Dela → ”Lägg till på hemskärmen” och öppna därifrån",
  exitCreator: "Avsluta Creator-läge (dubbeltryck)",

  close: "Stäng",
  done: "Klar",
  copied: "Kopierat",
  copyFailed: "Det gick inte att kopiera",
  decrease: (label) => `Minska ${label}`,
  increase: (label) => `Öka ${label}`,

  placeTitle: "Land & språk",
  placeHint: "Landet styr butiker, valuta och budgetram – som i appen.",
  region: "Land",
  videoLanguage: "Språk i videon",
  copyRegionLink: "Kopiera länk för det här landet",
  fixedHint: (region) =>
    `Den här länken är alltid inställd på ${region} – butiker, valuta och budget som i appen.`,
  copyLink: "Kopiera länk",
  startCreator: "Starta Creator-läge",

  flowTitle: "Förlopp",
  reveal: "Visa rader",
  revealAuto: "Alla i följd",
  revealStep: "En rad per tryck",
  speed: "Tempo",
  speedFast: "Snabbt",
  speedNormal: "Normalt",
  speedDramatic: "Dramatiskt",
  sound: "Ljud",
  on: "På",
  off: "Av",
  volume: "Volym",

  chainsTitle: (active, total) => `Butiker · ${active} av ${total}`,
  chainsHint: "Tryck för att slå på eller av. Kedjor utan logotypfil visas med sitt namn.",
  chainDisplay: "Visas i videon",
  chainLogo: "Logotyp",
  chainName: "Namn",
  allChains: "Alla",
  logoChains: "Bara med logotyp",

  meals: "Måltider",
  persons: "Personer",
  from: "från",
  to: "till",
  diet: "Kost",
  dietHint: "Bara kostval som finns exakt så i appen. Halal är avstängt som standard.",

  budgetTitle: (currency) => `Budget (${currency})`,
  budgetHint:
    "Den riktiga matkassen för butik, personer, måltider och kost, förberäknad med appens planerare – " +
    "ibland snålt, ibland gott om utrymme, men varje dragning går att planera i appen. Vid 3× eller 5× visar " +
    "videon beloppet för de dagarna; i appens budgetvy ställer man in veckobudgeten (den står under " +
    "”Historik” efter dragningen).",
  leeway: "Marginal",
  leewayEasy: "Generös",
  leewayMedium: "Realistisk",
  leewayHard: "Snål",
  examples: (chain) => `Exempel på ${chain}:`,

  locksTitle: (count) => `Lås nästa dragning${count ? ` · ${count} låsta` : ""}`,
  locksHint: "Gäller bara nästa dragning – raderna snurrar ändå som vanligt. Praktiskt för planerade serier.",
  supermarket: "Butik",
  random: "Slump",
  allRandom: "Allt på slump",

  headingTitle: "Rubrik (valfri)",
  headingHint: "Liten rad ovanför dragningen, t.ex. ”Veckomeny-utmaningen”. Lämna tomt = ingen.",
  headingLabel: "Text",
  headingNone: "ingen",

  historyTitle: "Historik",
  historyHint: "För bildtext och planering – de senaste 50 dragningarna sparas i den här webbläsaren.",
  copyCurrent: "Kopiera aktuellt resultat",
  appBudgetLead: "Ställ in i appens budgetvy:",
  perWeek: (amount) => `${amount} per vecka`,
  appBudgetShare: (days, max) => ` – appen planerar ${days}/7 av det för de ${days} dagarna, alltså högst ${max}.`,
  noHistory: "Inga dragningar än.",
  copy: "Kopiera",
  clearHistory: "Rensa historik",

  keysTitle: "Kortkommandon",
  keys: [
    ["Mellanslag / Enter / →", "Snurra (även med Bluetooth-fjärrkontroll)"],
    ["F", "Creator-läge på/av"],
    ["M", "Ljud på/av"],
    ["R", "Återställ"],
    ["S", "Inställningar"],
    ["Esc", "Stäng panelen / avsluta Creator-läge"],
  ],
};

export const controlsText = { de, sv };
