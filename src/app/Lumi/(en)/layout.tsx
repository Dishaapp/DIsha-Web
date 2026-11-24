import type { ReactNode } from "react";

import {
  LumiRootLayout,
  lumiMetadata,
  lumiViewport,
} from "@/components/lumi/LumiRootLayout";

/**
 * Root-Layout der englischen Lumi-Seiten (/Lumi, /Lumi/privacy, /Lumi/terms), `<html lang="en-US">`.
 * Gegenstück: `src/app/Lumi/(de)/layout.tsx`. Der statische Ordner `Lumi`
 * hat Vorrang vor `[locale]`; die Route Group `(en)` erscheint nicht in der URL.
 */

export const metadata = lumiMetadata;
export const viewport = lumiViewport;

export default function LumiEnLayout({ children }: { children: ReactNode }) {
  return <LumiRootLayout locale="en">{children}</LumiRootLayout>;
}
