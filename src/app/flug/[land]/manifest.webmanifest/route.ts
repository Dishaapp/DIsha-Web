import { MARKET_CODES, isMarketCode } from "@/content/flug/markets";

/**
 * Manifest je Länder-Link — „Zum Home-Bildschirm“ öffnet dann genau
 * `/flug/at` usw. Zur Build-Zeit für alle Länder statisch erzeugt.
 */

export async function generateStaticParams() {
  return MARKET_CODES.map((land) => ({ land }));
}

export const dynamicParams = false;

export async function GET(_request: Request, { params }: RouteContext<"/flug/[land]/manifest.webmanifest">) {
  const { land } = await params;
  if (!isMarketCode(land)) return new Response("Not found", { status: 404 });
  const path = `/flug/${land}`;
  const manifest = {
    name: `Disha Flug-Challenge ${land.toUpperCase()}`,
    short_name: `Flug ${land.toUpperCase()}`,
    description: "Globus-Randomizer für Disha-TikTok-Videos",
    id: path,
    start_url: path,
    scope: path,
    display: "fullscreen",
    display_override: ["fullscreen", "standalone"],
    orientation: "any",
    background_color: "#040907",
    theme_color: "#040907",
    icons: [
      { src: "/randomizer/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/randomizer/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/randomizer/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8" },
  });
}
