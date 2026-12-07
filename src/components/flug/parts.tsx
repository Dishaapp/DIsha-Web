import type { SVGProps } from "react";

/* -------------------------------------------------------------------------- */
/* Barcode                                                                    */
/* -------------------------------------------------------------------------- */

/** Striche (x, Breite) und Gesamtbreite — aus `seed` reproduzierbar (FNV-1a + xorshift). */
function barcodeBars(seed: string): { bars: Array<[number, number]>; width: number } {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const bars: Array<[number, number]> = [];
  let x = 0;
  for (let i = 0; i < 92; i += 1) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const r = (h >>> 0) / 4294967296;
    if (i % 2 === 0) {
      const w = 1 + Math.floor(r * 3);
      if (i % 4 === 0) bars.push([x, w]);
      x += w;
    } else if (r < 0.3) {
      x += 1;
    }
  }
  return { bars, width: x };
}

/** Dekorativer Barcode. */
export function Barcode({ seed }: { seed: string }) {
  const { bars, width: x } = barcodeBars(seed);
  return (
    <svg className="fl-barcode" viewBox={`0 0 ${x} 40`} preserveAspectRatio="none" aria-hidden="true">
      {bars.map(([bx, w], i) => (
        <rect key={i} x={bx} y="0" width={w} height="40" />
      ))}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Icons (24 × 24)                                                            */
/* -------------------------------------------------------------------------- */

const line: SVGProps<SVGSVGElement> = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.1,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

/** Dieselbe Silhouette wie das Flugzeug auf dem Globus, Nase nach rechts. */
export const PlaneIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    strokeWidth={0.9}
    strokeLinejoin="round"
    aria-hidden="true"
    {...props}
  >
    <path d="M22 12 20.6 11.25 14.2 11.05 10.6 4H8.7L10.6 11H6L4.2 8.3H2.7L3.4 11.4 2.3 11.7V12.3L3.4 12.6 2.7 15.7H4.2L6 13H10.6L8.7 20H10.6L14.2 12.95 20.6 12.75Z" />
  </svg>
);

export const GlobeIcon = () => (
  <svg {...line}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
  </svg>
);

export const GearIcon = () => (
  <svg {...line}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
  </svg>
);

export const ResetIcon = () => (
  <svg {...line}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const SoundIcon = ({ muted }: { muted: boolean }) => (
  <svg {...line}>
    <path d="M11 5 6 9H3v6h3l5 4V5Z" />
    {muted ? (
      <path d="m16 9 5 6m0-6-5 6" />
    ) : (
      <>
        <path d="M15.5 8.5a5 5 0 0 1 0 7" />
        <path d="M18.5 5.5a9 9 0 0 1 0 13" />
      </>
    )}
  </svg>
);

export const FullscreenIcon = () => (
  <svg {...line}>
    <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" />
  </svg>
);


export const ExternalIcon = () => (
  <svg {...line}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </svg>
);

export const CloseIcon = () => (
  <svg {...line}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

