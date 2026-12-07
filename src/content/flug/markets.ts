import type { RegionCode } from "@/content/randomizer/catalog";

import type { FlugLang } from "./i18n";

/**
 * Länder-Links der Flug-Challenge: `/flug/de`, `/flug/at`, `/flug/ch` … —
 * dieselben 31 Länder wie im Disha-Randomizer. Jeder Link bringt Sprache,
 * Heimatflughafen und Google-Flights-Markt (Land, Währung) mit, damit die
 * Creatorin nichts einstellen muss. `/flug` ohne Land bleibt die Ausgabe mit
 * allen Sprachen (Sprache aus dem Browser).
 *
 * Mehrsprachige Länder (Schweiz, Belgien, Luxemburg, Kanada) starten in der
 * Sprache, die auch der Randomizer vorwählt; im Panel lässt sie sich
 * umstellen, der Heimatflughafen bleibt dann der des Landes.
 */

export interface Market {
  region: RegionCode;
  lang: FlugLang;
  /** Heimatflughafen (IATA) */
  origin: string;
  /** Währung für Google Flights */
  currency: string;
}

export const MARKETS = {
  de: { region: "DE", lang: "de", origin: "BER", currency: "EUR" },
  at: { region: "AT", lang: "de", origin: "VIE", currency: "EUR" },
  ch: { region: "CH", lang: "de", origin: "ZRH", currency: "CHF" },
  gb: { region: "GB", lang: "en", origin: "LHR", currency: "GBP" },
  us: { region: "US", lang: "en", origin: "JFK", currency: "USD" },
  ca: { region: "CA", lang: "en", origin: "YYZ", currency: "CAD" },
  au: { region: "AU", lang: "en", origin: "SYD", currency: "AUD" },
  nz: { region: "NZ", lang: "en", origin: "AKL", currency: "NZD" },
  is: { region: "IS", lang: "en", origin: "KEF", currency: "ISK" },
  ae: { region: "AE", lang: "en", origin: "DXB", currency: "AED" },
  es: { region: "ES", lang: "es", origin: "MAD", currency: "EUR" },
  it: { region: "IT", lang: "it", origin: "FCO", currency: "EUR" },
  pt: { region: "PT", lang: "pt", origin: "LIS", currency: "EUR" },
  br: { region: "BR", lang: "pt-BR", origin: "GRU", currency: "BRL" },
  fr: { region: "FR", lang: "fr", origin: "CDG", currency: "EUR" },
  lu: { region: "LU", lang: "fr", origin: "LUX", currency: "EUR" },
  nl: { region: "NL", lang: "nl", origin: "AMS", currency: "EUR" },
  be: { region: "BE", lang: "nl", origin: "BRU", currency: "EUR" },
  dk: { region: "DK", lang: "da", origin: "CPH", currency: "DKK" },
  no: { region: "NO", lang: "no", origin: "OSL", currency: "NOK" },
  se: { region: "SE", lang: "sv", origin: "ARN", currency: "SEK" },
  fi: { region: "FI", lang: "fi", origin: "HEL", currency: "EUR" },
  pl: { region: "PL", lang: "pl", origin: "WAW", currency: "PLN" },
  cz: { region: "CZ", lang: "cs", origin: "PRG", currency: "CZK" },
  sk: { region: "SK", lang: "sk", origin: "BTS", currency: "EUR" },
  hu: { region: "HU", lang: "hu", origin: "BUD", currency: "HUF" },
  si: { region: "SI", lang: "sl", origin: "LJU", currency: "EUR" },
  hr: { region: "HR", lang: "hr", origin: "ZAG", currency: "EUR" },
  gr: { region: "GR", lang: "el", origin: "ATH", currency: "EUR" },
  tr: { region: "TR", lang: "tr", origin: "IST", currency: "TRY" },
  jp: { region: "JP", lang: "ja", origin: "HND", currency: "JPY" },
} as const satisfies Record<string, Market>;

export type MarketCode = keyof typeof MARKETS;

export const MARKET_CODES = Object.keys(MARKETS) as MarketCode[];

export const isMarketCode = (v: unknown): v is MarketCode => typeof v === "string" && v in MARKETS;

export const marketOf = (code: MarketCode): Market => MARKETS[code];
