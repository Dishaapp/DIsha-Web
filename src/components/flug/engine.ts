import {
  MIN_FLIGHT_KM,
  destinationByCode,
  destinations,
  distanceKm,
  rangeOf,
  ranges,
  type Destination,
  type RangeId,
} from "@/content/flug/destinations";
import { defaultOrigin, isFlugLang, videoText, type FlugLang } from "@/content/flug/i18n";
import type { Market } from "@/content/flug/markets";

import type { SpinSpeed } from "./globe";

/**
 * Zustand und Regeln der Flug-Challenge — ohne React, ohne DOM.
 * Einstellungen und Verlauf liegen im localStorage, die laufende Reise nicht:
 * Wer die Seite verlässt oder neu lädt, fängt wieder beim Globus an.
 * Preise und Ergebnis gehören nicht hierher — die macht das Video woanders.
 */

const SETTINGS_KEY = "disha-flug-settings-v1";
const TRIP_KEY = "disha-flug-trip-v1";
const HISTORY_KEY = "disha-flug-history-v1";

/**
 * Speicherplätze — jeder Länder-Link hat eigene, damit z. B. `/flug/at` und
 * `/flug/de` auf demselben Gerät nicht gegenseitig Sprache, Flughafen und
 * Verlauf überschreiben. `oldTrip` hielt früher die laufende Reise; sie wird
 * nicht mehr gespeichert (Seite verlassen = neu anfangen), der Platz nur noch
 * geleert.
 */
export function storageKeys(market?: string) {
  const suffix = market ? `:${market}` : "";
  return { settings: SETTINGS_KEY + suffix, history: HISTORY_KEY + suffix, oldTrip: TRIP_KEY + suffix };
}

/* -------------------------------------------------------------------------- */
/* Einstellungen                                                              */
/* -------------------------------------------------------------------------- */

export interface Settings {
  /** Sprache im Video (Überschrift, Tafel, Ticket, Städte, Länder). */
  lang: FlugLang;
  origin: string;
  /**
   * Eingeschaltete Streckenarten. Ab Werk Kurz- und Mittelstrecke —
   * Langstrecke muss man im Panel bewusst einschalten. (Gespeichert unter
   * neuem Namen: Alte Stände hatten alle drei als Standard und sollen nicht
   * automatisch Langstrecke behalten.)
   */
  distances: RangeId[];
  /** Eigene Überschrift; „…“ wird durch das Ziel ersetzt. Leer = Standard der Sprache. */
  headline: string;
  /** Name auf dem Ticket. Leer = Standard der Sprache. */
  passenger: string;
  speed: SpinSpeed;
  sound: boolean;
  volume: number;
  /** Ziel aus den Kommentaren — gilt nur für den nächsten Dreh. */
  nextDest: string | null;
}

/** Video-Sprache für neue Geräte: Browsersprache, falls Disha sie kann, sonst Englisch. */
export function langFromBrowser(): FlugLang {
  const tags = typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language]);
  for (const raw of tags) {
    const tag = raw.toLowerCase();
    if (tag === "pt-br") return "pt-BR";
    const base = tag.split("-")[0];
    if (base === "nb" || base === "nn") return "no";
    if (isFlugLang(base)) return base;
  }
  return "en";
}

export const defaultSettings: Settings = {
  lang: "de",
  origin: "BER",
  distances: ["short", "medium"],
  headline: "",
  passenger: "",
  speed: "normal",
  sound: true,
  volume: 0.85,
  nextDest: null,
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

export function sanitizeSettings(
  raw: unknown,
  fallbackLang: FlugLang = defaultSettings.lang,
  fallbackOrigin?: string,
): Settings {
  const s = isObject(raw) ? raw : {};
  const lang = isFlugLang(s.lang) ? s.lang : fallbackLang;
  const origin =
    typeof s.origin === "string" && destinationByCode[s.origin] ? s.origin : (fallbackOrigin ?? defaultOrigin[lang]);
  const rangeIds = ranges.map((r) => r.id);
  const picked = Array.isArray(s.distances)
    ? rangeIds.filter((id) => (s.distances as unknown[]).includes(id))
    : [];
  // Alte Speicherstände: der deutsche Standardtext war fest eingetragen.
  const headline = typeof s.headline === "string" ? s.headline.slice(0, 140) : "";
  const passenger = typeof s.passenger === "string" ? s.passenger.slice(0, 24) : "";
  return {
    lang,
    origin,
    distances: picked.length ? picked : defaultSettings.distances,
    headline: headline === videoText.de.headline ? "" : headline,
    passenger: passenger === videoText.de.defaultPassenger ? "" : passenger,
    speed: s.speed === "fast" || s.speed === "dramatic" ? s.speed : "normal",
    sound: typeof s.sound === "boolean" ? s.sound : true,
    volume: typeof s.volume === "number" && s.volume >= 0 && s.volume <= 1 ? s.volume : defaultSettings.volume,
    nextDest:
      typeof s.nextDest === "string" && destinationByCode[s.nextDest] && !destinationByCode[s.nextDest].originOnly
        ? s.nextDest
        : null,
  };
}

/**
 * Link-Parameter wie beim Randomizer: `?sprache=fr` stellt die Video-Sprache
 * um (und den Heimatflughafen auf den der Sprache), `?ab=CDG` den
 * Heimatflughafen.
 */
export function applyUrlParams(settings: Settings, search: string, keepOrigin = false): Settings {
  const params = new URLSearchParams(search);
  const next = { ...settings };
  const lang = params.get("sprache") ?? params.get("lang");
  if (isFlugLang(lang) && lang !== next.lang) {
    next.lang = lang;
    if (!keepOrigin) next.origin = defaultOrigin[lang];
  }
  const from = params.get("ab")?.toUpperCase();
  if (from && destinationByCode[from]) next.origin = from;
  return next;
}

/** „…“ (oder „...“) teilt die Überschrift in Text davor und danach. */
export function splitHeadline(text: string): { before: string; after: string; slot: boolean } {
  const match = /…|\.\.\./.exec(text);
  if (!match) return { before: text, after: "", slot: false };
  return { before: text.slice(0, match.index), after: text.slice(match.index + match[0].length), slot: true };
}

/* -------------------------------------------------------------------------- */
/* Reise                                                                      */
/* -------------------------------------------------------------------------- */

export interface Trip {
  id: number;
  origin: string;
  dest: string;
  flight: string;
  gate: string;
  seat: string;
  boarding: string;
  /** Ticket abgerissen — Markierung im Verlauf (Name aus der Zeit mit Flug-Animation, alte Verläufe bleiben gültig) */
  flown?: boolean;
}

export function sanitizeTrip(raw: unknown): Trip | null {
  if (!isObject(raw)) return null;
  const { id, origin, dest } = raw;
  if (typeof id !== "number" || typeof origin !== "string" || typeof dest !== "string") return null;
  if (!destinationByCode[origin] || !destinationByCode[dest]) return null;
  const str = (v: unknown, fallback: string) => (typeof v === "string" ? v.slice(0, 16) : fallback);
  return {
    id,
    origin,
    dest,
    flight: str(raw.flight, "DA 100"),
    gate: str(raw.gate, "A1"),
    seat: str(raw.seat, "12A"),
    boarding: str(raw.boarding, "12:00"),
    ...(raw.flown === true ? { flown: true } : {}),
  };
}

export function sanitizeHistory(raw: unknown): Trip[] {
  return Array.isArray(raw) ? raw.map(sanitizeTrip).filter((t): t is Trip => t !== null).slice(0, 60) : [];
}

const randInt = (n: number) => Math.floor(Math.random() * n);

const clock = (ms: number) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** Ticket-Details: Flugnummer, Gate, Sitz, Boarding in 40 Minuten. */
export function makeTrip(origin: Destination, dest: Destination): Trip {
  return {
    id: Date.now(),
    origin: origin.code,
    dest: dest.code,
    flight: `DA ${100 + randInt(9900)}`,
    gate: `${"ABCDEFG"[randInt(7)]}${1 + randInt(48)}`,
    seat: `${1 + randInt(38)}${"ABCDEF"[randInt(6)]}`,
    boarding: clock(Date.now() + 40 * 60_000),
  };
}

/** Abflug = Boarding + 30 Minuten. */
export function departureOf(boarding: string): string {
  const [h, m] = boarding.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return boarding;
  const total = (h * 60 + m + 30) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/* -------------------------------------------------------------------------- */
/* Ziehung                                                                    */
/* -------------------------------------------------------------------------- */

/** Alle Ziele, die ab `origin` erreichbar sind, je Streckenart. */
export function poolByRange(origin: Destination): Record<RangeId, Destination[]> {
  const out: Record<RangeId, Destination[]> = { short: [], medium: [], long: [] };
  for (const d of destinations) {
    if (d.originOnly || d.code === origin.code) continue;
    const km = distanceKm(origin, d);
    if (km < MIN_FLIGHT_KM) continue;
    out[rangeOf(km)].push(d);
  }
  return out;
}

/**
 * Erst die Streckenart (gleich verteilt — sonst gewönne Europa fast immer),
 * dann ein Ziel daraus. Die letzten Ziele kommen erst wieder dran, wenn
 * sonst nichts mehr übrig ist.
 */
export function pickDestination(origin: Destination, enabled: RangeId[], recent: string[]): Destination {
  const pools = poolByRange(origin);
  const usable = enabled.filter((r) => pools[r].length > 0);
  const choices = usable.length ? usable : (Object.keys(pools) as RangeId[]).filter((r) => pools[r].length);
  const range = choices[randInt(choices.length)];
  const pool = pools[range];
  const recentSet = new Set(recent.slice(0, 25));
  const fresh = pool.filter((d) => !recentSet.has(d.code));
  const list = fresh.length ? fresh : pool;
  return list[randInt(list.length)];
}

/* -------------------------------------------------------------------------- */
/* Anzeige                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Google Flights mit vorbelegter Strecke (nur Hinflug), Oberfläche in der
 * Video-Sprache. Bei einem Länder-Link auch Land und Währung (Preise in CHF,
 * SEK …); ohne Land nimmt Google die des Ortes, von dem aus gesucht wird.
 */
export function flightSearchUrl(origin: Destination, dest: Destination, lang: FlugLang, market?: Market): string {
  const q = `Flights from ${origin.code} to ${dest.code} one way`;
  const params = new URLSearchParams({ q, hl: lang });
  if (market) {
    params.set("gl", market.region);
    params.set("curr", market.currency);
  }
  return `https://www.google.com/travel/flights?${params.toString().replaceAll("+", "%20")}`;
}
