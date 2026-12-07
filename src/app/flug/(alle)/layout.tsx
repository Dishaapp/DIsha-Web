import type { ReactNode } from "react";

import { FlugRootLayout, flugMetadata, flugViewport } from "@/components/flug/FlugRootLayout";

/**
 * Root-Layout von `/flug` — die Ausgabe mit allen Sprachen (Video-Sprache aus
 * dem Browser, umstellbar im Panel oder per `?sprache=`). Gegenstück für die
 * Länder-Links: `src/app/flug/[land]/layout.tsx`. Die Route Group `(alle)`
 * erscheint nicht in der URL.
 */

export const metadata = flugMetadata({ manifest: "/flug/manifest.webmanifest" });
export const viewport = flugViewport;

export default function FlugLayout({ children }: { children: ReactNode }) {
  return <FlugRootLayout lang="de">{children}</FlugRootLayout>;
}
