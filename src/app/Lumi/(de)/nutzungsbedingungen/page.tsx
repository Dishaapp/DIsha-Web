import type { Metadata } from "next";

import { LegalMarkdown } from "@/components/legal/LegalMarkdown";
import { LumiShell } from "@/components/lumi/LumiShell";
import { lumiAlternates } from "@/config/lumi";
import { loadLegalDocument } from "@/lib/legal-markdown";

/**
 * Nutzungsbedingungen der App Lumi auf Deutsch. Englisch: `/Lumi/terms`.
 *
 * Der Text steht in `legal/lumi-nutzungsbedingungen.de.md` und wird unverändert gerendert. Er kommt
 * aus `LumiApp/lumi-web/legal/` — Änderungen dort machen und neu kopieren,
 * nicht hier. Die App verlinkt genau diese URL (/Lumi/nutzungsbedingungen).
 */

const doc = loadLegalDocument("lumi-nutzungsbedingungen.de.md");

export const metadata: Metadata = {
  title: doc.title,
  description:
    "Bedingungen für die Nutzung der App Lumi und des Abos Lumi Plus, ergänzend zu Apples Standard-Lizenzvertrag.",
  alternates: lumiAlternates("de", "terms"),
};

export default function LumiNutzungsbedingungenPage() {
  return (
    <LumiShell locale="de" page="terms">
      <LegalMarkdown doc={doc} />
    </LumiShell>
  );
}
