import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FlugRootLayout, flugMetadata, flugViewport } from "@/components/flug/FlugRootLayout";
import { intlLocale } from "@/content/flug/i18n";
import { MARKET_CODES, MARKETS, isMarketCode } from "@/content/flug/markets";

/**
 * Root-Layout der Länder-Links `/flug/de`, `/flug/at`, `/flug/ch` … — eine
 * statische Seite je Land (`generateStaticParams`), alles andere wird eine
 * 404. `<html lang>` trägt die Sprache des Landes.
 */

export async function generateStaticParams() {
  return MARKET_CODES.map((land) => ({ land }));
}

export const dynamicParams = false;

export const viewport = flugViewport;

export async function generateMetadata({ params }: LayoutProps<"/flug/[land]">): Promise<Metadata> {
  const { land } = await params;
  if (!isMarketCode(land)) return {};
  return flugMetadata({ manifest: `/flug/${land}/manifest.webmanifest`, suffix: land.toUpperCase() });
}

export default async function FlugLandLayout({ children, params }: LayoutProps<"/flug/[land]">) {
  const { land } = await params;
  if (!isMarketCode(land)) notFound();
  return <FlugRootLayout lang={intlLocale(MARKETS[land].lang)}>{children}</FlugRootLayout>;
}
