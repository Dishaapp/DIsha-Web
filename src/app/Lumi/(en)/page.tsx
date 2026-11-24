import type { Metadata } from "next";

import { LegalMarkdown } from "@/components/legal/LegalMarkdown";
import { LumiShell } from "@/components/lumi/LumiShell";
import { lumiAlternates } from "@/config/lumi";
import { loadLegalDocument } from "@/lib/legal-markdown";

/**
 * Hilfe und Kontakt zur App Lumi auf Englisch – Startseite von /Lumi und Support-URL im App Store. Deutsch: `/Lumi/hilfe`.
 *
 * Der Text steht in `legal/lumi-support.en.md` und wird unverändert gerendert. Er kommt
 * aus `LumiApp/lumi-web/legal/` — Änderungen dort machen und neu kopieren,
 * nicht hier. Die App verlinkt genau diese URL (/Lumi).
 */

const doc = loadLegalDocument("lumi-support.en.md");

export const metadata: Metadata = {
  title: doc.title,
  description:
    "Help and contact for the Lumi app: the emergency exit for locks, restoring purchases and cancelling Lumi Plus.",
  alternates: lumiAlternates("en", "help"),
};

export default function LumiHelpPage() {
  return (
    <LumiShell locale="en" page="help">
      <LegalMarkdown doc={doc} />
    </LumiShell>
  );
}
