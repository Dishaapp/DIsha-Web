import type { Metadata } from "next";

import { LegalMarkdown } from "@/components/legal/LegalMarkdown";
import { LumiShell } from "@/components/lumi/LumiShell";
import { lumiAlternates } from "@/config/lumi";
import { loadLegalDocument } from "@/lib/legal-markdown";

/**
 * Datenschutzerklärung der App Lumi auf Englisch. Deutsch: `/Lumi/datenschutz`.
 *
 * Der Text steht in `legal/lumi-privacy-policy.en.md` und wird unverändert gerendert. Er kommt
 * aus `LumiApp/lumi-web/legal/` — Änderungen dort machen und neu kopieren,
 * nicht hier. Die App verlinkt genau diese URL (/Lumi/privacy).
 */

const doc = loadLegalDocument("lumi-privacy-policy.en.md");

export const metadata: Metadata = {
  title: doc.title,
  description:
    "How the Lumi app and the Lumi pages on getdisha.app handle your data: no account, usage data stays on your iPhone, no tracking.",
  alternates: lumiAlternates("en", "privacy"),
};

export default function LumiPrivacyPage() {
  return (
    <LumiShell locale="en" page="privacy">
      <LegalMarkdown doc={doc} />
    </LumiShell>
  );
}
