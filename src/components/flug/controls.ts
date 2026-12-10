import type { DestinationGroup, RangeId } from "@/content/flug/destinations";

/**
 * Sprache der Bedienung (Panel, Leiste unter dem Video, Hinweise) — getrennt
 * von der Video-Sprache: Wer ein französisches Video vorbereitet, behält
 * seine gewohnte Oberfläche. Gewählt nach der Browsersprache: Deutsch,
 * Schwedisch (wie beim Randomizer), sonst Englisch.
 */

export type ControlsLang = "de" | "sv" | "en";

export interface ControlsText {
  departureButton: (city: string, code: string) => string;
  flights: (from: string, to: string) => string;
  soundOn: string;
  soundOff: string;
  newTrip: string;
  settings: string;
  creator: string;
  exitCreator: string;
  creatorToast: string;
  iphoneToast: string;
  controls: string;
  globe: string;
  keyHint: (key: string) => string;
  title: string;
  close: string;
  videoLanguage: string;
  videoLanguageHint: string;
  departure: string;
  homeAirport: string;
  homeAirportHint: string;
  destinations: string;
  rangeLabels: Record<RangeId, string>;
  rangesHint: string;
  nextDest: string;
  nextDestField: string;
  nextDestPlaceholder: string;
  noResults: string;
  remove: string;
  nextDestHint: string;
  video: string;
  headline: string;
  headlineHint: string;
  passenger: string;
  speed: string;
  speeds: { fast: string; normal: string; dramatic: string };
  sound: string;
  volume: string;
  current: string;
  searchFlight: string;
  history: string;
  flown: string;
  clearHistory: string;
  noHistory: string;
  keyboard: string;
  keys: Array<[string, string]>;
  touchHint: string;
  done: string;
  groups: Record<DestinationGroup, string>;
  market: (country: string, currency: string) => string;
  creatorLinks: string;
  creatorLinksHint: string;
  copyLink: string;
  copied: string;
  open: string;
}

const de: ControlsText = {
  departureButton: (city, code) => `Abflug ${city} (${code})`,
  flights: (from, to) => `Google Flights: ${from} → ${to}`,
  soundOn: "Ton an",
  soundOff: "Ton aus",
  newTrip: "Neue Reise",
  settings: "Einstellungen",
  creator: "Creator-Modus",
  exitCreator: "Creator-Modus beenden",
  creatorToast: "Creator-Modus · Beenden mit Esc oder Doppeltipp oben links",
  iphoneToast: "Am iPhone: Teilen → Zum Home-Bildschirm, dann von dort starten",
  controls: "Steuerung",
  globe: "Globus",
  keyHint: (key) => `Taste ${key}`,
  title: "Flug-Challenge",
  close: "Schließen",
  videoLanguage: "Sprache im Video",
  videoLanguageHint:
    "Überschrift, Tafel, Knöpfe und Ticket — Städte und Länder heißen dann wie in dieser Sprache.",
  departure: "Abflug",
  homeAirport: "Heimatflughafen",
  homeAirportHint: "Von hier geht die Strecke los (Ticket, Google Flights), und danach richtet sich, was Kurz- oder Langstrecke ist.",
  destinations: "Ziele",
  rangeLabels: { short: "Kurzstrecke", medium: "Mittelstrecke", long: "Langstrecke" },
  rangesHint:
    "Ab Werk Kurz- und Mittelstrecke; Langstrecke nur, wenn du sie einschaltest. Jede eingeschaltete Streckenart kommt gleich oft dran, egal wie viele Ziele sie hat. Ziele unter 350 km (kein Linienflug) und die letzten 25 Ziele werden übersprungen.",
  nextDest: "Nächstes Ziel aus den Kommentaren",
  nextDestField: "Stadt, Insel, Land oder Flughafencode",
  nextDestPlaceholder: "z. B. Lissabon, Thailand, JFK …",
  noResults: "Kein Ziel gefunden — oder zu nah am Heimatflughafen.",
  remove: "Entfernen",
  nextDestHint: "Gilt nur für den nächsten Dreh, danach wieder Zufall.",
  video: "Video",
  headline: "Überschrift („…“ wird zum Ziel)",
  headlineHint: "Leer lassen = Standardtext der Video-Sprache.",
  passenger: "Name auf dem Ticket",
  speed: "Tempo des Globus",
  speeds: { fast: "Schnell", normal: "Normal", dramatic: "Dramatisch" },
  sound: "Ton",
  volume: "Lautstärke",
  current: "Aktuelle Reise",
  searchFlight: "Günstigsten Flug auf Google Flights suchen",
  history: "Verlauf",
  flown: "geflogen ✓",
  clearHistory: "Verlauf löschen",
  noHistory: "Noch keine Reise.",
  keyboard: "Tastatur",
  keys: [
    ["Leertaste / Enter / →", "Nächster Schritt (drehen, Ticket abreißen)"],
    ["F", "Creator-Modus"],
    ["M", "Ton an/aus"],
    ["R", "Neue Reise (zurücksetzen)"],
    ["S", "Einstellungen"],
  ],
  touchHint:
    "Den Globus kann man auch mit dem Finger anschubsen — kräftig wischen, und er dreht los. Das Ticket reißt man ab, indem man den unteren Abschnitt nach unten zieht.",
  done: "Fertig",
  market: (country, currency) => `Land: ${country} · Google Flights in ${currency}`,
  creatorLinks: "Links für Creator",
  creatorLinksHint:
    "Jeder Länder-Link startet in der Sprache des Landes, mit dessen Heimatflughafen und Google Flights in der Landeswährung.",
  copyLink: "Link kopieren",
  copied: "Link kopiert",
  open: "Öffnen",
  groups: {
    de: "Deutschland",
    dach: "Österreich & Schweiz",
    europa: "Europa",
    nahost: "Nahost & Nordafrika",
    afrika: "Afrika",
    asien: "Asien",
    nordamerika: "Nordamerika",
    lateinamerika: "Mittel- & Südamerika",
    ozeanien: "Ozeanien",
  },
};

const en: ControlsText = {
  departureButton: (city, code) => `Departure ${city} (${code})`,
  flights: (from, to) => `Google Flights: ${from} → ${to}`,
  soundOn: "Sound on",
  soundOff: "Sound off",
  newTrip: "New trip",
  settings: "Settings",
  creator: "Creator mode",
  exitCreator: "Exit creator mode",
  creatorToast: "Creator mode · exit with Esc or a double tap top left",
  iphoneToast: "On iPhone: Share → Add to Home Screen, then start from there",
  controls: "Controls",
  globe: "Globe",
  keyHint: (key) => `Key ${key}`,
  title: "Flight challenge",
  close: "Close",
  videoLanguage: "Video language",
  videoLanguageHint:
    "Headline, board, buttons and ticket — cities and countries are named as in this language.",
  departure: "Departure",
  homeAirport: "Home airport",
  homeAirportHint: "The route starts here (ticket, Google Flights), and short or long haul is measured from here.",
  destinations: "Destinations",
  rangeLabels: { short: "Short haul", medium: "Medium haul", long: "Long haul" },
  rangesHint:
    "Short and medium haul by default; long haul only if you switch it on. Each enabled range comes up equally often, however many destinations it has. Destinations under 350 km (no scheduled flights) and the last 25 destinations are skipped.",
  nextDest: "Next destination from the comments",
  nextDestField: "City, island, country or airport code",
  nextDestPlaceholder: "e.g. Lisbon, Thailand, JFK …",
  noResults: "No destination found — or too close to the home airport.",
  remove: "Remove",
  nextDestHint: "Only for the next spin, random again afterwards.",
  video: "Video",
  headline: "Headline (“…” becomes the destination)",
  headlineHint: "Leave empty = default text of the video language.",
  passenger: "Name on the ticket",
  speed: "Globe speed",
  speeds: { fast: "Fast", normal: "Normal", dramatic: "Dramatic" },
  sound: "Sound",
  volume: "Volume",
  current: "Current trip",
  searchFlight: "Find the cheapest flight on Google Flights",
  history: "History",
  flown: "flown ✓",
  clearHistory: "Clear history",
  noHistory: "No trips yet.",
  keyboard: "Keyboard",
  keys: [
    ["Space / Enter / →", "Next step (spin, tear off ticket)"],
    ["F", "Creator mode"],
    ["M", "Sound on/off"],
    ["R", "New trip (reset)"],
    ["S", "Settings"],
  ],
  touchHint:
    "You can also flick the globe with your finger — swipe hard and it starts spinning. To tear off the ticket, pull the bottom stub down.",
  done: "Done",
  market: (country, currency) => `Country: ${country} · Google Flights in ${currency}`,
  creatorLinks: "Links for creators",
  creatorLinksHint:
    "Each country link starts in the country's language, with its home airport and Google Flights in the local currency.",
  copyLink: "Copy link",
  copied: "Link copied",
  open: "Open",
  groups: {
    de: "Germany",
    dach: "Austria & Switzerland",
    europa: "Europe",
    nahost: "Middle East & North Africa",
    afrika: "Africa",
    asien: "Asia",
    nordamerika: "North America",
    lateinamerika: "Central & South America",
    ozeanien: "Oceania",
  },
};

const sv: ControlsText = {
  departureButton: (city, code) => `Avgång ${city} (${code})`,
  flights: (from, to) => `Google Flights: ${from} → ${to}`,
  soundOn: "Ljud på",
  soundOff: "Ljud av",
  newTrip: "Ny resa",
  settings: "Inställningar",
  creator: "Creator-läge",
  exitCreator: "Avsluta creator-läge",
  creatorToast: "Creator-läge · avsluta med Esc eller dubbeltryck uppe till vänster",
  iphoneToast: "På iPhone: Dela → Lägg till på hemskärmen och starta därifrån",
  controls: "Kontroller",
  globe: "Jordglob",
  keyHint: (key) => `Tangent ${key}`,
  title: "Flyg-utmaningen",
  close: "Stäng",
  videoLanguage: "Språk i videon",
  videoLanguageHint:
    "Rubrik, tavla, knappar och biljett — städer och länder heter som på det här språket.",
  departure: "Avgång",
  homeAirport: "Hemflygplats",
  homeAirportHint: "Här börjar resan (biljett, Google Flights), och härifrån räknas kort- och långdistans.",
  destinations: "Resmål",
  rangeLabels: { short: "Kortdistans", medium: "Mellandistans", long: "Långdistans" },
  rangesHint:
    "Från början kort- och mellandistans; långdistans bara om du slår på den. Varje vald distans kommer lika ofta, oavsett hur många resmål den har. Resmål under 350 km (inga reguljära flyg) och de senaste 25 resmålen hoppas över.",
  nextDest: "Nästa resmål från kommentarerna",
  nextDestField: "Stad, ö, land eller flygplatskod",
  nextDestPlaceholder: "t.ex. Lissabon, Thailand, JFK …",
  noResults: "Inget resmål hittades — eller för nära hemflygplatsen.",
  remove: "Ta bort",
  nextDestHint: "Gäller bara nästa snurr, sedan slump igen.",
  video: "Video",
  headline: "Rubrik (”…” blir resmålet)",
  headlineHint: "Lämna tomt = standardtext för videons språk.",
  passenger: "Namn på biljetten",
  speed: "Jordglobens tempo",
  speeds: { fast: "Snabbt", normal: "Normalt", dramatic: "Dramatiskt" },
  sound: "Ljud",
  volume: "Volym",
  current: "Aktuell resa",
  searchFlight: "Sök billigaste flyget på Google Flights",
  history: "Historik",
  flown: "flugit ✓",
  clearHistory: "Rensa historik",
  noHistory: "Inga resor än.",
  keyboard: "Tangentbord",
  keys: [
    ["Mellanslag / Enter / →", "Nästa steg (snurra, riv av biljetten)"],
    ["F", "Creator-läge"],
    ["M", "Ljud på/av"],
    ["R", "Ny resa (återställ)"],
    ["S", "Inställningar"],
  ],
  touchHint:
    "Du kan också knuffa jordgloben med fingret — svep kraftigt så börjar den snurra. Biljetten river du av genom att dra ner den nedre delen.",
  done: "Klar",
  market: (country, currency) => `Land: ${country} · Google Flights i ${currency}`,
  creatorLinks: "Länkar för creators",
  creatorLinksHint:
    "Varje landslänk startar på landets språk, med dess hemflygplats och Google Flights i landets valuta.",
  copyLink: "Kopiera länk",
  copied: "Länken kopierad",
  open: "Öppna",
  groups: {
    de: "Tyskland",
    dach: "Österrike & Schweiz",
    europa: "Europa",
    nahost: "Mellanöstern & Nordafrika",
    afrika: "Afrika",
    asien: "Asien",
    nordamerika: "Nordamerika",
    lateinamerika: "Central- & Sydamerika",
    ozeanien: "Oceanien",
  },
};

export const controlsText: Record<ControlsLang, ControlsText> = { de, en, sv };

/** Bedienungssprache aus der Browsersprache. */
export function controlsLangFromBrowser(): ControlsLang {
  const tags = typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language]);
  for (const tag of tags) {
    const base = tag.toLowerCase().split("-")[0];
    if (base === "de") return "de";
    if (base === "sv") return "sv";
    if (base === "en") return "en";
  }
  return "en";
}
