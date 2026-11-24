import type { Metadata } from "next";

import { LegalMarkdown } from "@/components/legal/LegalMarkdown";
import { LumiShell } from "@/components/lumi/LumiShell";
import { lumiAlternates } from "@/config/lumi";
import { loadLegalDocument } from "@/lib/legal-markdown";

/**
 * Nutzungsbedingungen der App Lumi auf Englisch. Deutsch: `/Lumi/nutzungsbedingungen`.
 *
 * Der Text steht in `legal/lumi-terms-of-use.en.md` und wird unverändert gerendert. Er kommt
 * aus `LumiApp/lumi-web/legal/` — Änderungen dort machen und neu kopieren,
 * nicht hier. Die App verlinkt genau diese URL (/Lumi/terms).
 */

const doc = loadLegalDocument("lumi-terms-of-use.en.md");

export const metadata: Metadata = {
  title: doc.title,
  description:
    "Terms for using the Lumi app and the Lumi Plus subscription, in addition to Apple’s standard EULA.",
  alternates: lumiAlternates("en", "terms"),
};

export default function LumiTermsPage() {
  return (
    <LumiShell locale="en" page="terms">
      <LegalMarkdown doc={doc} />
    </LumiShell>
  );
}
