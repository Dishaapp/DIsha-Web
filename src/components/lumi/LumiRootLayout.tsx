import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "@/app/globals.css";
import "./lumi.css";

import { lumi, lumiLabels, type LumiLocale } from "@/config/lumi";
import { site } from "@/config/site";

/**
 * Gemeinsamer Inhalt der beiden Lumi-Root-Layouts (`/Lumi/(en)` und
 * `/Lumi/(de)`). Zwei Root-Layouts, damit `<html lang>` auf jeder Seite zur
 * Sprache passt: `en-US` für /Lumi, /Lumi/privacy und /Lumi/terms, `de-DE` für
 * /Lumi/hilfe, /Lumi/datenschutz und /Lumi/nutzungsbedingungen.
 *
 * Lumi ist eine von Disha getrennte App: kein Disha-Header oder -Footer, kein
 * Smart-App-Banner. Abschnitt 10 der Lumi-Datenschutzerklärung sagt für alle
 * Seiten unter /Lumi zu: keine Cookies, keine Analyse-Werkzeuge, keine
 * externen Schriften, keine eingebetteten Medien, kein Kontaktformular (nur
 * `mailto:`). Wer hier etwas ergänzt, muss das einhalten oder vorher Tim
 * fragen — sonst stimmt die Datenschutzerklärung nicht mehr.
 */

export const lumiMetadata: Metadata = {
  metadataBase: new URL(site.url),
  applicationName: lumi.name,
  icons: {
    icon: { url: "/brand/lumi-favicon.png", type: "image/png", sizes: "48x48" },
    apple: { url: "/brand/lumi-apple-touch-icon.png", sizes: "180x180" },
  },
  robots: { index: true, follow: true },
};

export const lumiViewport: Viewport = {
  themeColor: "#0e0a1f",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export function LumiRootLayout({
  locale,
  children,
}: {
  locale: LumiLocale;
  children: ReactNode;
}) {
  return (
    <html lang={lumi.htmlLang[locale]}>
      <body className="lumi antialiased">
        <a
          href="#content"
          className="lumi-skip sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-pill focus:px-5 focus:py-3 focus:text-[15px] focus:font-semibold"
        >
          {lumiLabels[locale].skip}
        </a>
        {children}
      </body>
    </html>
  );
}
