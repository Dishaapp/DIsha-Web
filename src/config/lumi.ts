import { pathFor } from "@/i18n/locales";

/**
 * Lumi — eine eigenständige iOS-App, deren Seiten auf getdisha.app liegen.
 *
 * Die App, die Paywall und der App-Store-Eintrag verlinken genau diese Pfade
 * (mit großem L, siehe `lumiapp/src/constants/links.ts`). Nicht umbenennen und
 * nicht kleinschreiben, sonst zeigen die Links ins Leere.
 *
 * Lumi gibt es auf Deutsch und Englisch. Jede Seite hat ein Gegenstück in der
 * anderen Sprache; `/Lumi` selbst ist die englische Hilfeseite (Support-URL im
 * App Store), `/Lumi/hilfe` die deutsche.
 */

export type LumiLocale = "de" | "en";
export type LumiPage = "help" | "privacy" | "terms";

export const lumi = {
  name: "Lumi",
  contactEmail: "lumi@getdisha.app",
  paths: {
    en: {
      help: "/Lumi",
      privacy: "/Lumi/privacy",
      terms: "/Lumi/terms",
    },
    de: {
      help: "/Lumi/hilfe",
      privacy: "/Lumi/datenschutz",
      terms: "/Lumi/nutzungsbedingungen",
    },
  },
  /** BCP-47-Tags für `<html lang>` und `hreflang`. */
  htmlLang: { de: "de-DE", en: "en-US" },
} as const satisfies {
  name: string;
  contactEmail: string;
  paths: Record<LumiLocale, Record<LumiPage, string>>;
  htmlLang: Record<LumiLocale, string>;
};

/** Beschriftungen von Kopf und Fuß der Lumi-Seiten. */
export const lumiLabels = {
  de: {
    help: "Hilfe",
    privacy: "Datenschutz",
    privacyLong: "Datenschutzerklärung",
    terms: "Nutzungsbedingungen",
    imprint: "Impressum",
    skip: "Zum Inhalt springen",
    legalNav: "Rechtliches",
    otherLanguage: "English",
    otherLanguageHint: "Diese Seite auf Englisch",
  },
  en: {
    help: "Help",
    privacy: "Privacy",
    privacyLong: "Privacy Policy",
    terms: "Terms of Use",
    imprint: "Legal Notice",
    skip: "Skip to content",
    legalNav: "Legal",
    otherLanguage: "Deutsch",
    otherLanguageHint: "This page in German",
  },
} as const;

export function otherLumiLocale(locale: LumiLocale): LumiLocale {
  return locale === "de" ? "en" : "de";
}

/** Gegenstück einer Seite in der anderen Sprache, z. B. `/Lumi/privacy` → `/Lumi/datenschutz`. */
export function lumiCounterpart(locale: LumiLocale, page: LumiPage): string {
  return lumi.paths[otherLumiLocale(locale)][page];
}

/** Alle Rechtslinks einer Sprache für den Fuß. Das Impressum ist das der ganzen Website. */
export function lumiLegalLinks(locale: LumiLocale) {
  const labels = lumiLabels[locale];
  const paths = lumi.paths[locale];
  return [
    { href: paths.help, label: labels.help },
    { href: paths.privacy, label: labels.privacyLong },
    { href: paths.terms, label: labels.terms },
    { href: pathFor(locale, "imprint"), label: labels.imprint },
  ];
}

/** Metadaten-Alternates für eine Seite: canonical plus beide Sprachfassungen. */
export function lumiAlternates(locale: LumiLocale, page: LumiPage) {
  return {
    canonical: lumi.paths[locale][page],
    languages: {
      [lumi.htmlLang.de]: lumi.paths.de[page],
      [lumi.htmlLang.en]: lumi.paths.en[page],
    },
  };
}
