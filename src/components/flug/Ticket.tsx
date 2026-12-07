"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";

import type { Destination } from "@/content/flug/destinations";
import { formatDate, formatDurationShort, videoText, type FlugLang } from "@/content/flug/i18n";

import { departureOf, type Trip } from "./engine";
import { Barcode, PlaneIcon } from "./parts";

/**
 * Gemeinsame Perforationskante: Hauptteil unten und Abschnitt oben folgen
 * derselben Zickzacklinie (der Abschnitt überlappt um die Zahnhöhe), so
 * greifen beide lückenlos ineinander und zeigen beim Abreißen echte Zacken.
 */
const TEETH = 44;
const TOOTH = "0.9cqw";
const MAIN_CLIP = `polygon(0 0, 100% 0, ${Array.from({ length: TEETH + 1 }, (_, i) => {
  const k = TEETH - i;
  return `${(k / TEETH) * 100}% ${k % 2 ? `calc(100% - ${TOOTH})` : "100%"}`;
}).join(", ")})`;
const STUB_CLIP = `polygon(${Array.from(
  { length: TEETH + 1 },
  (_, i) => `${(i / TEETH) * 100}% ${i % 2 ? "0" : TOOTH}`,
).join(", ")}, 100% 100%, 0 100%)`;

/**
 * Ticket von „Disha Air“. Der Abschnitt unten wird an der Perforation
 * abgerissen — mit dem Finger nach unten ziehen (er reißt von links nach
 * rechts auf und fällt ab), oder per Knopf/Leertaste (`autoTear` hochzählen).
 * Erst danach geht der Flug los.
 */
export function Ticket({
  trip,
  origin,
  dest,
  lang,
  passenger,
  minutes,
  instant,
  autoTear,
  onTearProgress,
  onTorn,
  onTouch,
}: {
  trip: Trip;
  origin: Destination;
  dest: Destination;
  /** Sprache im Video */
  lang: FlugLang;
  /** Eingetragener Name; leer = Standard der Sprache */
  passenger: string;
  /** Geschätzte Flugzeit */
  minutes: number;
  /** Nach dem Neuladen: ohne Druck-Animation */
  instant: boolean;
  autoTear: number;
  onTearProgress: (pull: number) => void;
  onTorn: () => void;
  /** Fingertipp auf den Abschnitt — am iPhone darf Ton nur nach einer Geste starten */
  onTouch?: () => void;
}) {
  const t = videoText[lang];
  const [pull, setPull] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [torn, setTorn] = useState(false);
  const stubRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const tornRef = useRef(false);

  const tearOff = () => {
    if (tornRef.current) return;
    tornRef.current = true;
    drag.current = null;
    setDragging(false);
    setTorn(true);
    onTorn();
  };

  const applyPull = (p: number) => {
    setPull(p);
    onTearProgress(p);
    if (p >= 1) tearOff();
  };

  const autoPull = useEffectEvent((p: number) => applyPull(p));

  // Abreißen per Knopf: Abschnitt zieht sich in einer halben Sekunde ab.
  useEffect(() => {
    if (!autoTear || tornRef.current) return;
    let raf = 0;
    const start = performance.now();
    const step = (t: number) => {
      const u = Math.min(1, (t - start) / 520);
      autoPull(u * u);
      if (u < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [autoTear]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (tornRef.current) return;
    onTouch?.();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    setDragging(true);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || tornRef.current) return;
    const height = stubRef.current?.offsetHeight ?? 120;
    const dy = Math.max(0, e.clientY - d.y);
    const dx = Math.abs(e.clientX - d.x);
    applyPull(Math.min(1, (dy + dx * 0.35) / (height * 0.8)));
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
    onTouch?.();
    if (!tornRef.current) setPull(0);
  };

  return (
    <article
      className="fl-ticket"
      data-instant={instant ? "true" : undefined}
      data-torn={torn ? "true" : undefined}
      aria-label={`${t.boardingPass} ${origin.code} → ${dest.code}`}
    >
      <div className="fl-ticket-main" style={{ clipPath: MAIN_CLIP }}>
        <header className="fl-pass-head">
          <span className="fl-pass-brand">
            <PlaneIcon />
            Disha Air
          </span>
          <span className="fl-pass-kind">{t.boardingPass} · Economy</span>
        </header>

        <div className="fl-pass-route">
          <div className="fl-pass-port">
            <b>{origin.code}</b>
            <small>{origin.airport}</small>
          </div>
          <div className="fl-pass-path" aria-hidden="true">
            <i />
            <PlaneIcon />
            <i />
          </div>
          <div className="fl-pass-port fl-pass-port--to">
            <b>{dest.code}</b>
            <small>{dest.airport}</small>
          </div>
        </div>

        <dl className="fl-pass-fields">
          <div className="fl-pass-field--wide">
            <dt>{t.passenger}</dt>
            <dd>{passenger.trim() || t.defaultPassenger}</dd>
          </div>
          <div>
            <dt>{t.flight}</dt>
            <dd>{trip.flight}</dd>
          </div>
          <div>
            <dt>{t.date}</dt>
            <dd>{formatDate(trip.id, lang)}</dd>
          </div>
          <div>
            <dt>{t.departs}</dt>
            <dd>{departureOf(trip.boarding)}</dd>
          </div>
          <div>
            <dt>{t.duration}</dt>
            <dd>{formatDurationShort(minutes, lang)}</dd>
          </div>
        </dl>
      </div>

      <div
        ref={stubRef}
        className="fl-ticket-stub"
        style={{ "--pull": pull, clipPath: STUB_CLIP } as CSSProperties}
        data-dragging={dragging ? "true" : undefined}
        data-idle={!dragging && pull === 0 && !torn ? "true" : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="fl-ticket-stub-in">
          <div className="fl-ticket-stub-info">
            <span className="fl-pass-label">{t.boarding}</span>
            <strong>{trip.boarding}</strong>
            <span className="fl-ticket-stub-row">
              <span>
                {t.gate} <b>{trip.gate}</b>
              </span>
              <span>
                {t.seat} <b>{trip.seat}</b>
              </span>
              <span>
                {t.destination} <b>{dest.code}</b>
              </span>
            </span>
          </div>
          <Barcode seed={`${trip.flight}${trip.dest}${trip.id}`} />
        </div>
        <span className="fl-ticket-hint" aria-hidden="true">
          {t.tearHint}
          <svg viewBox="0 0 12 12">
            <path d="M6 2v8M2.5 6.5 6 10l3.5-3.5" />
          </svg>
        </span>
      </div>
    </article>
  );
}
