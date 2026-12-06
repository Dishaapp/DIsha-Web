import type { ReactNode } from "react";

import {
  RandomizerRootLayout,
  randomizerMetadata,
  randomizerViewport,
} from "@/components/randomizer/RandomizerRootLayout";

/**
 * Root-Layout des Haupt-Randomizers (/randomizer): alle Länder, Bedienung auf
 * Deutsch. Gegenstück: `src/app/randomizer/(sv)/layout.tsx`. Die Route Group
 * `(de)` erscheint nicht in der URL.
 */

export const metadata = randomizerMetadata;
export const viewport = randomizerViewport;

export default function RandomizerLayout({ children }: { children: ReactNode }) {
  return <RandomizerRootLayout lang="de">{children}</RandomizerRootLayout>;
}
