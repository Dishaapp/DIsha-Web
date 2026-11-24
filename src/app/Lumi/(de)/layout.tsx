import type { ReactNode } from "react";

import {
  LumiRootLayout,
  lumiMetadata,
  lumiViewport,
} from "@/components/lumi/LumiRootLayout";

/**
 * Root-Layout der deutschen Lumi-Seiten (/Lumi/hilfe, /Lumi/datenschutz, /Lumi/nutzungsbedingungen), `<html lang="de-DE">`.
 * Gegenstück: `src/app/Lumi/(en)/layout.tsx`. Der statische Ordner `Lumi`
 * hat Vorrang vor `[locale]`; die Route Group `(de)` erscheint nicht in der URL.
 */

export const metadata = lumiMetadata;
export const viewport = lumiViewport;

export default function LumiDeLayout({ children }: { children: ReactNode }) {
  return <LumiRootLayout locale="de">{children}</LumiRootLayout>;
}
