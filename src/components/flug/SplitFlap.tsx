"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Fallblatt-Anzeige wie an der Abflugtafel. Jede Zelle klappt einzeln um:
 * obere Hälfte des alten Zeichens fällt nach unten, untere Hälfte des neuen
 * klappt auf (reines CSS, siehe `.fl-flap` in flug.css).
 *
 *  - `static`    Text sofort, ohne Klappen (z. B. nach dem Neuladen)
 *  - `scramble`  alle Zellen klappern zufällig, bis ein anderer Modus kommt
 *  - `follow`    jede geänderte Zelle klappt genau einmal (Städte, die beim
 *                Auslaufen des Globus unter dem Fadenkreuz vorbeiziehen)
 *  - `settle`    großes Finale: jede Zelle rattert durch ein paar Zeichen und
 *                bleibt von links nach rechts auf dem Ziel stehen
 *
 * `seq` erzwingt einen neuen Durchlauf mit gleichem Text und Modus.
 */

export type FlapMode = "static" | "scramble" | "follow" | "settle";

interface Cell {
  char: string;
  prev: string;
  n: number;
}

const DRUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
/** Dauer einer halben Klappbewegung (ms) — muss zu `--fl-flip` in flug.css passen. */
const HALF_MS = 55;
const FLIP_MS = HALF_MS * 2;

const randomChar = (avoid: string) => {
  for (;;) {
    const c = DRUM[Math.floor(Math.random() * DRUM.length)];
    if (c !== avoid) return c;
  }
};

/** Mittig in `n` Zellen setzen — Großbuchstaben nach den Regeln der Sprache (Türkisch İ, Griechisch ohne Akzente). */
function layout(text: string, n: number, locale: string): string[] {
  const t = Array.from(text.toLocaleUpperCase(locale)).slice(0, n);
  const left = Math.floor((n - t.length) / 2);
  return Array.from({ length: n }, (_, i) => t[i - left] ?? " ");
}

export function SplitFlap({
  text,
  cells,
  locale = "de-DE",
  mode,
  seq = 0,
  onFlip,
  onSettled,
}: {
  text: string;
  cells: number;
  locale?: string;
  mode: FlapMode;
  seq?: number;
  onFlip?: () => void;
  onSettled?: () => void;
}) {
  const [view, setView] = useState<Cell[]>(() => layout(text, cells, locale).map((char) => ({ char, prev: char, n: 0 })));
  const work = useRef<Cell[]>(view);
  const queues = useRef<string[][]>([]);
  const due = useRef<number[]>([]);
  const scrambling = useRef(false);
  const settling = useRef(false);
  const raf = useRef(0);
  const callbacks = useRef({ onFlip, onSettled });

  useEffect(() => {
    callbacks.current = { onFlip, onSettled };
  });

  useEffect(() => {
    const target = layout(text, cells, locale);
    const now = performance.now();
    if (work.current.length !== cells) {
      work.current = target.map((char) => ({ char, prev: char, n: 0 }));
    }
    scrambling.current = mode === "scramble";
    settling.current = mode === "settle";
    queues.current = target.map(() => []);
    due.current = target.map((_, i) => now + i * (mode === "settle" ? 42 : mode === "follow" ? 16 : 22));

    if (mode === "static") {
      work.current = target.map((char) => ({ char, prev: char, n: 0 }));
    } else if (mode === "follow") {
      target.forEach((goal, i) => {
        if (work.current[i].char !== goal) queues.current[i] = [goal];
      });
    } else if (mode === "settle") {
      target.forEach((goal, i) => {
        const spins = goal === " " ? 1 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 3) + Math.floor(i / 3);
        let last = work.current[i].char;
        const q: string[] = [];
        for (let k = 0; k < spins; k += 1) {
          last = randomChar(last);
          q.push(last);
        }
        q.push(goal);
        queues.current[i] = q;
      });
    }

    let settleAt = 0;
    const step = () => {
      const t = performance.now();
      let changed = false;
      let pending = false;
      const next = work.current.slice();
      next.forEach((cell, i) => {
        const q = queues.current[i];
        if (t >= due.current[i]) {
          if (scrambling.current && q.length === 0) q.push(randomChar(cell.char));
          const char = q.shift();
          if (char !== undefined) {
            next[i] = { char, prev: cell.char, n: cell.n + 1 };
            due.current[i] = t + FLIP_MS + (scrambling.current ? Math.random() * 70 : 0);
            changed = true;
          }
        }
        if (q.length || scrambling.current) pending = true;
      });
      if (changed || mode === "static") {
        work.current = next;
        setView(next);
        if (changed) callbacks.current.onFlip?.();
      }
      if (pending) {
        raf.current = requestAnimationFrame(step);
        return;
      }
      if (settling.current) {
        // Letztes Blatt fertig umklappen lassen, dann melden.
        if (!settleAt) settleAt = t + FLIP_MS;
        if (t < settleAt) {
          raf.current = requestAnimationFrame(step);
          return;
        }
        settling.current = false;
        callbacks.current.onSettled?.();
      }
    };
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [text, cells, locale, mode, seq]);

  return (
    <div className="fl-flaps" style={{ "--fl-cells": cells } as CSSProperties} aria-hidden="true">
      {view.map((cell, i) => (
        <span className="fl-flap" key={i}>
          <span className="fl-flap-half fl-flap-top">
            <i>{cell.char}</i>
          </span>
          <span className="fl-flap-half fl-flap-bottom">
            <i>{cell.n ? cell.prev : cell.char}</i>
          </span>
          {cell.n > 0 && (
            <>
              <span key={`f${cell.n}`} className="fl-flap-half fl-flap-fold">
                <i>{cell.prev}</i>
              </span>
              <span key={`u${cell.n}`} className="fl-flap-half fl-flap-unfold">
                <i>{cell.char}</i>
              </span>
            </>
          )}
        </span>
      ))}
    </div>
  );
}
