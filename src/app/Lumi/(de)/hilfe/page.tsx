import type { Metadata } from "next";

import { LegalMarkdown } from "@/components/legal/LegalMarkdown";
import { LumiShell } from "@/components/lumi/LumiShell";
import { lumiAlternates } from "@/config/lumi";
import { loadLegalDocument } from "@/lib/legal-markdown";

/**
 * Hilfe und Kontakt zur App Lumi auf Deutsch – Support-URL der deutschen Store-Seite. Englisch: `/Lumi`.
 *
 * Der Text steht in `legal/lumi-hilfe.de.md` und wird unverändert gerendert. Er kommt
 * aus `LumiApp/lumi-web/legal/` — Änderungen dort machen und neu kopieren,
 * nicht hier. Die App verlinkt genau diese URL (/Lumi/hilfe).
 */

const doc = loadLegalDocument("lumi-hilfe.de.md");

export const metadata: Metadata = {
  title: doc.title,
  description:
    "Hilfe und Kontakt zur App Lumi: Notausgang aus Sperren, Käufe wiederherstellen und Lumi Plus kündigen.",
  alternates: lumiAlternates("de", "help"),
};

export default function LumiHilfePage() {
  return (
    <LumiShell locale="de" page="help">
      <LegalMarkdown doc={doc} />
    </LumiShell>
  );
}
