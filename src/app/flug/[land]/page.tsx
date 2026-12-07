import { notFound } from "next/navigation";

import { FlugApp } from "@/components/flug/FlugApp";
import { isMarketCode } from "@/content/flug/markets";

/**
 * Länder-Link der Flug-Challenge, z. B. `/flug/at`: Sprache, Heimatflughafen
 * und Google-Flights-Markt des Landes sind vorbelegt (`content/flug/markets.ts`),
 * Einstellungen und Verlauf liegen getrennt von anderen Ländern.
 */
export default async function FlugLandPage({ params }: PageProps<"/flug/[land]">) {
  const { land } = await params;
  if (!isMarketCode(land)) notFound();
  return <FlugApp market={land} />;
}
