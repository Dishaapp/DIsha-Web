import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "@/app/globals.css";
import "./randomizer.css";

import { site } from "@/config/site";

/**
 * Gemeinsamer Inhalt der beiden Randomizer-Root-Layouts: `/randomizer/(de)`
 * (alle Länder, Bedienung auf Deutsch) und `/randomizer/(sv)` (nur Schweden,
 * Bedienung auf Schwedisch). Zwei Root-Layouts, damit `<html lang>` passt —
 * sonst bietet Chrome der Creatorin mitten in der Aufnahme an, die Seite aus
 * dem Deutschen zu übersetzen.
 *
 * Internes Produktionswerkzeug, keine Marketingseite: kein Header, kein
 * Footer, nicht indexiert und nicht in der Sitemap. Der statische Ordner hat
 * wie `/Kalia` Vorrang vor `[locale]`.
 *
 * Vollbild ohne Adresszeile: Desktop, Android und iPad über die Fullscreen-API
 * (Creator-Modus). Das iPhone kennt die API für Seiten nicht — dort über
 * „Zum Home-Bildschirm“, dafür sorgen Manifest (`display: fullscreen`) und
 * `appleWebApp`. Jede Ausgabe hat ihr eigenes Manifest, damit das Icon auf dem
 * Home-Bildschirm genau ihre Seite öffnet.
 */

export const randomizerMetadata: Metadata = {
  metadataBase: new URL(site.url),
  title: "Disha Challenge Randomizer",
  description: "Randomizer für Disha-TikTok-Videos.",
  applicationName: "Disha Randomizer",
  robots: { index: false, follow: false },
  manifest: "/randomizer/manifest.webmanifest",
  icons: {
    icon: "/randomizer/icon-192.png",
    apple: "/randomizer/icon-180.png",
  },
  appleWebApp: {
    capable: true,
    title: "Randomizer",
    statusBarStyle: "default",
  },
};

export const randomizerViewport: Viewport = {
  themeColor: "#f5f0e6",
  width: "device-width",
  initialScale: 1,
  // Kein Zoom per Doppeltipp, während vor der Kamera getippt wird.
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export function RandomizerRootLayout({ lang, children }: { lang: string; children: ReactNode }) {
  return (
    <html lang={lang} className="rz-html">
      <body className="bg-[#f5f0e6] antialiased">{children}</body>
    </html>
  );
}
