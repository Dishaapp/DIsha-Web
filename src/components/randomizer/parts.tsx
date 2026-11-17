import type { SVGProps } from "react";

import { appData, type LangCode } from "@/content/randomizer";

import { supermarketName } from "./engine";

/**
 * Original-Logo der Kette auf ihrer Kachel — wie `SupermarketLogo` in der App:
 * weiße Kachel für dunkle Logos, Markenfarbe für helle. Ketten ohne Logo-Datei
 * bekommen den Namen in Markenfarben statt eines Monogramms, damit im Video
 * immer klar ist, welcher Laden gezogen wurde.
 */
export function SupermarketTile({ id, lang }: { id: string; lang: LangCode }) {
  const data = appData.supermarkets[id];
  if (!data) return null;
  const name = supermarketName(id, lang);

  if (data.logo) {
    return (
      <span
        className="rz-tile"
        data-light={data.tile.toUpperCase() === "#FFFFFF" ? "true" : undefined}
        style={{ background: data.tile }}
      >
        {/* Bewusst <img>: Die Logos sind kleine statische Dateien, die beim
            Durchmischen sofort aus dem Cache kommen müssen — next/image würde
            jeden Wechsel durch den Optimierer schicken. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={data.logo} alt={name} draggable={false} decoding="async" />
      </span>
    );
  }

  return (
    <span
      className="rz-tile rz-tile--name"
      style={{ background: data.brand.background, color: data.brand.foreground }}
    >
      <span>{name}</span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Icons (24 × 24, Kontur)                                                    */
/* -------------------------------------------------------------------------- */

const base: SVGProps<SVGSVGElement> = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export const GearIcon = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
  </svg>
);

export const SoundIcon = ({ muted }: { muted: boolean }) => (
  <svg {...base}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
    {muted ? (
      <path d="m16 9.5 5 5m0-5-5 5" />
    ) : (
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    )}
  </svg>
);

export const ResetIcon = () => (
  <svg {...base}>
    <path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5" />
    <path d="M4 4v4.5h4.5" />
  </svg>
);

export const FullscreenIcon = () => (
  <svg {...base}>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </svg>
);

export const CloseIcon = () => (
  <svg {...base}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
