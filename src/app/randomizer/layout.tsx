import type { Metadata, Viewport } from "next";

import "@/app/globals.css";
import "@/components/randomizer/randomizer.css";

import { site } from "@/config/site";

/**
 * Eigenes Root-Layout für den TikTok-Randomizer.
 *
 * Internes Produktionswerkzeug, keine Marketingseite: kein Header, kein
 * Footer, nicht indexiert und nicht in der Sitemap. Der statische Ordner hat
 * wie `/Kalia` Vorrang vor `[locale]`.
 *
 * Vollbild ohne Adresszeile: Desktop, Android und iPad über die Fullscreen-API
 * (Creator-Modus). Das iPhone kennt die API für Seiten nicht — dort über
 * „Zum Home-Bildschirm“, dafür sorgen Manifest (`display: fullscreen`) und
 * `appleWebApp`.
 */

export const metadata: Metadata = {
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

export const viewport: Viewport = {
  themeColor: "#f5f0e6",
  width: "device-width",
  initialScale: 1,
  // Kein Zoom per Doppeltipp, während vor der Kamera getippt wird.
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RandomizerLayout({ children }: LayoutProps<"/randomizer">) {
  return (
    <html lang="de" className="rz-html">
      <body className="bg-[#f5f0e6] antialiased">{children}</body>
    </html>
  );
}
