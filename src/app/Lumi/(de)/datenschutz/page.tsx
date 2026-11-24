import type { Metadata } from "next";

import { LegalMarkdown } from "@/components/legal/LegalMarkdown";
import { LumiShell } from "@/components/lumi/LumiShell";
import { lumiAlternates } from "@/config/lumi";
import { loadLegalDocument } from "@/lib/legal-markdown";

/**
 * Datenschutzerklärung der App Lumi auf Deutsch. Englisch: `/Lumi/privacy`.
 *
 * Der Text steht in `legal/lumi-datenschutz.de.md` und wird unverändert gerendert. Er kommt
 * aus `LumiApp/lumi-web/legal/` — Änderungen dort machen und neu kopieren,
 * nicht hier. Die App verlinkt genau diese URL (/Lumi/datenschutz).
 */

const doc = loadLegalDocument("lumi-datenschutz.de.md");

export const metadata: Metadata = {
  title: doc.title,
  description:
    "Wie die App Lumi und die Lumi-Seiten auf getdisha.app mit deinen Daten umgehen: kein Konto, Nutzungsdaten bleiben auf deinem iPhone, kein Tracking.",
  alternates: lumiAlternates("de", "privacy"),
};

export default function LumiDatenschutzPage() {
  return (
    <LumiShell locale="de" page="privacy">
      <LegalMarkdown doc={doc} />
    </LumiShell>
  );
}
