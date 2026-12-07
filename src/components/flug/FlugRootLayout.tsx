import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "@/app/globals.css";
import "@/components/randomizer/randomizer.css";
import "./flug.css";

import { site } from "@/config/site";

/**
 * Gemeinsamer Inhalt der Root-Layouts der Flug-Challenge: `/flug` (alle
 * Sprachen) und `/flug/[land]` (Länder-Links für die Creatorinnen). Eigene
 * Root-Layouts, damit `<html lang>` zur Video-Sprache passt.
 *
 * Internes Produktionswerkzeug wie der Randomizer: kein Header, kein Footer,
 * nicht indexiert. randomizer.css liefert die Panel-Stile (`.rzp-*`).
 * Vollbild ohne Adresszeile am iPhone über „Zum Home-Bildschirm“ — jede
 * Ausgabe hat ihr eigenes Manifest, damit das Icon genau ihren Link öffnet.
 */

export function flugMetadata({ manifest, suffix }: { manifest: string; suffix?: string }): Metadata {
  return {
    metadataBase: new URL(site.url),
    title: suffix ? `Disha Flug-Challenge · ${suffix}` : "Disha Flug-Challenge",
    description: "Globus-Randomizer für Disha-TikTok-Videos: Wocheneinkauf zum Preis eines Flugs.",
    applicationName: "Disha Flug-Challenge",
    robots: { index: false, follow: false },
    manifest,
    icons: {
      icon: "/randomizer/icon-192.png",
      apple: "/randomizer/icon-180.png",
    },
    appleWebApp: {
      capable: true,
      title: suffix ? `Flug ${suffix}` : "Flug-Challenge",
      statusBarStyle: "black-translucent",
    },
  };
}

export const flugViewport: Viewport = {
  themeColor: "#040907",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  // Kein Zoom per Doppeltipp, während vor der Kamera getippt wird.
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export function FlugRootLayout({ lang, children }: { lang: string; children: ReactNode }) {
  return (
    <html lang={lang} className="fl-html">
      <body className="bg-[#040907] antialiased">{children}</body>
    </html>
  );
}
