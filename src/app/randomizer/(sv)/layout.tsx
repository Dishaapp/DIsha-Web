import type { Metadata } from "next";
import type { ReactNode } from "react";

import {
  RandomizerRootLayout,
  randomizerMetadata,
  randomizerViewport,
} from "@/components/randomizer/RandomizerRootLayout";

/**
 * Root-Layout des Schweden-Randomizers (/randomizer/sverige), `<html lang="sv">`.
 * Gegenstück: `src/app/randomizer/(de)/layout.tsx`. Die Route Group `(sv)`
 * erscheint nicht in der URL.
 */

export const metadata: Metadata = {
  ...randomizerMetadata,
  title: "Disha Randomizer Sverige",
  description: "Randomizer för Disha-videor på TikTok.",
  manifest: "/randomizer/manifest-sverige.webmanifest",
};
export const viewport = randomizerViewport;

export default function RandomizerSvLayout({ children }: { children: ReactNode }) {
  return <RandomizerRootLayout lang="sv">{children}</RandomizerRootLayout>;
}
