import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Container } from "@/components/Container";
import {
  lumi,
  lumiCounterpart,
  lumiLabels,
  lumiLegalLinks,
  otherLumiLocale,
  type LumiLocale,
  type LumiPage,
} from "@/config/lumi";

/**
 * Rahmen aller Lumi-Seiten: Kopf mit Wortmarke, Datenschutz, Nutzungs-
 * bedingungen und Sprachumschalter, darunter der Rechtstext, unten alle
 * Rechtslinks und die E-Mail-Adresse.
 *
 * Auf der Hilfeseite steht die Wortmarke groß über dem Text statt klein im
 * Kopf. Kein JavaScript, keine externen Anfragen.
 */

const WORDMARK_RATIO = 900 / 427;
const HEADER_HEIGHT = 30;
const HERO_HEIGHT = 92;

export function LumiShell({
  locale,
  page,
  children,
}: {
  locale: LumiLocale;
  page: LumiPage;
  children: ReactNode;
}) {
  const labels = lumiLabels[locale];
  const paths = lumi.paths[locale];
  const other = otherLumiLocale(locale);
  const isHelp = page === "help";

  return (
    <>
      <header className="lumi-header">
        <Container
          size="prose"
          className="flex min-h-16 flex-wrap items-center gap-x-5 gap-y-1 py-3"
        >
          {isHelp ? null : (
            <Link
              href={paths.help}
              className="inline-flex min-h-11 items-center"
              aria-label={`${lumi.name} – ${labels.help}`}
            >
              <Image
                src="/brand/lumi-wordmark.png"
                alt={lumi.name}
                width={Math.round(HEADER_HEIGHT * WORDMARK_RATIO)}
                height={HEADER_HEIGHT}
                priority
              />
            </Link>
          )}
          {/* Schmal: Wortmarke und Sprache in der ersten Zeile, die Links darunter. */}
          <a
            href={lumiCounterpart(locale, page)}
            hrefLang={lumi.htmlLang[other]}
            lang={lumi.htmlLang[other]}
            title={labels.otherLanguageHint}
            className="lumi-lang-switch ml-auto text-[14px] sm:order-last sm:ml-0"
          >
            {labels.otherLanguage}
          </a>
          <nav
            aria-label={labels.legalNav}
            className="w-full sm:ml-auto sm:w-auto"
          >
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px]">
              <li>
                <Link
                  href={paths.privacy}
                  className="lumi-nav-link"
                  aria-current={page === "privacy" ? "page" : undefined}
                >
                  {labels.privacy}
                </Link>
              </li>
              <li>
                <Link
                  href={paths.terms}
                  className="lumi-nav-link"
                  aria-current={page === "terms" ? "page" : undefined}
                >
                  {labels.terms}
                </Link>
              </li>
            </ul>
          </nav>
        </Container>
      </header>

      <main id="content" className="lumi-legal">
        {isHelp ? (
          <Container size="prose" className="pt-12 sm:pt-16">
            <Image
              src="/brand/lumi-wordmark.png"
              alt={lumi.name}
              width={Math.round(HERO_HEIGHT * WORDMARK_RATIO)}
              height={HERO_HEIGHT}
              className="lumi-wordmark-hero h-auto max-w-full"
              priority
            />
          </Container>
        ) : null}
        {children}
      </main>

      <footer className="lumi-footer py-10">
        <Container size="prose">
          <nav aria-label={labels.legalNav}>
            <ul className="-ml-1 flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
              {lumiLegalLinks(locale).map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="lumi-nav-link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <p className="mt-3 text-[15px]">
            <a href={`mailto:${lumi.contactEmail}`} className="lumi-mail">
              {lumi.contactEmail}
            </a>
          </p>
        </Container>
      </footer>
    </>
  );
}
