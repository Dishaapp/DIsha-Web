"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";

import { destinationByCode, destinations, distanceKm, flightMinutes } from "@/content/flug/destinations";
import {
  boardCells,
  countryName,
  destName,
  formatDuration,
  formatKm,
  formatKmh,
  formatMeters,
  intlLocale,
  videoText,
} from "@/content/flug/i18n";

import { MARKETS, type MarketCode } from "@/content/flug/markets";

import {
  applyUrlParams,
  flightSearchUrl,
  langFromBrowser,
  makeTrip,
  pickDestination,
  sanitizeHistory,
  sanitizeSettings,
  sanitizeTrip,
  splitHeadline,
  storageKeys,
  type Settings,
  type Trip,
} from "./engine";
import { controlsLangFromBrowser, controlsText } from "./controls";
import type { FlightFrame, FlightStage } from "./flight";
import { Globe } from "./globe";
import { ExternalIcon, FullscreenIcon, GearIcon, GlobeIcon, PlaneIcon, ResetIcon, SoundIcon } from "./parts";
import { SettingsPanel } from "./SettingsPanel";
import { flightAudio } from "./sound";
import { SplitFlap, type FlapMode } from "./SplitFlap";
import { Ticket } from "./Ticket";

/**
 * Flug-Challenge: „Wir kaufen diese Woche für so viel ein, wie der Flug nach
 * … kostet.“ Preis und Einkauf passieren im Video woanders — die Seite liefert
 * die Show:
 *
 *  1. idle      Globus dreht sich langsam im All, Tafel fragt „WOHIN?“
 *  2. spinning  Globus wird angeschubst und läuft aus; die Fallblatt-Tafel
 *               zeigt, welcher Flughafen gerade unter dem Fadenkreuz vorbeizieht
 *  3. landing   Einrasten genau auf dem ausgelosten Flughafen: Lichtstrahl,
 *               Stecknadel, das Land leuchtet, Gong
 *  4. ticket    Ticket wird gedruckt — Abschnitt abreißen
 *  5. flying    Startbahn, Abheben, Reiseflug über den Globus, Landung auf
 *               der Bahn des ausgelosten Flughafens. Ab dem Abheben steht
 *               mittig der Knopf „Flugpreis checken“ — er öffnet Google
 *               Flights in einem neuen Tab (ein angetippter Link wird nie
 *               geblockt, und der Flug läuft hier weiter).
 *  6. arrived   Ganze Strecke im Überblick
 *
 * Die laufende Reise bleibt im localStorage (Ticket bzw. gelandet). Jeder
 * Länder-Link (`/flug/at` …) hat eigene Speicherplätze.
 */

type Phase = "idle" | "spinning" | "landing" | "ticket" | "flying" | "arrived";


const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const subscribeNoop = () => () => {};

function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* privater Modus o. Ä. */
  }
}

const vibrate = (pattern: number | number[]) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* nicht unterstützt */
  }
};

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
  webkitFullscreenEnabled?: boolean;
};
type FullscreenEl = HTMLElement & { webkitRequestFullscreen?: () => void };

const fullscreenElement = () =>
  document.fullscreenElement ?? (document as FullscreenDoc).webkitFullscreenElement ?? null;
const fullscreenSupported = () =>
  Boolean(document.fullscreenEnabled || (document as FullscreenDoc).webkitFullscreenEnabled);

/** Reiseflughöhe und -tempo fürs Flug-Display, je nach Strecke. */
const cruiseOf = (km: number) =>
  km < 700
    ? { altitude: 7600, speed: 720 }
    : km < 2500
      ? { altitude: 10360, speed: 830 }
      : { altitude: 11280, speed: 905 };

/* -------------------------------------------------------------------------- */
/* Einstieg                                                                   */
/* -------------------------------------------------------------------------- */

/** Rendert erst im Browser: Einstellungen und Reise liegen im localStorage. */
export function FlugApp({ market }: { market?: MarketCode }) {
  const isClient = useSyncExternalStore(subscribeNoop, () => true, () => false);
  if (!isClient) return <div className="fl-root" />;
  return <FlightChallenge market={market ?? null} />;
}

function FlightChallenge({ market }: { market: MarketCode | null }) {
  const marketData = market ? MARKETS[market] : undefined;
  const keys = storageKeys(market ?? undefined);
  const [initial] = useState(() => {
    const trip = sanitizeTrip(readJson(keys.trip));
    const phase: Phase = !trip ? "idle" : trip.flown ? "arrived" : "ticket";
    return { trip, phase };
  });
  const [settings, setSettings] = useState<Settings>(() =>
    applyUrlParams(
      sanitizeSettings(readJson(keys.settings), marketData?.lang ?? langFromBrowser(), marketData?.origin),
      window.location.search,
      Boolean(marketData),
    ),
  );
  /** Bedienung (Panel, Leiste) in der Sprache des Browsers — unabhängig vom Video. */
  const [ctlLang] = useState(controlsLangFromBrowser);
  const ctl = controlsText[ctlLang];
  const [history, setHistory] = useState<Trip[]>(() => sanitizeHistory(readJson(keys.history)));

  const [trip, setTrip] = useState<Trip | null>(initial.trip);
  const [phase, setPhase] = useState<Phase>(initial.phase);
  const [ticketShown, setTicketShown] = useState(initial.phase === "ticket");
  /** Ticket ohne Druck-Animation, solange es aus dem Speicher kommt. */
  const [instantTicket, setInstantTicket] = useState(initial.phase === "ticket");
  const [autoTear, setAutoTear] = useState(0);
  /** Knopf „Flugpreis checken“ — sichtbar vom Abheben bis zur Ankunft */
  const [priceShown, setPriceShown] = useState(false);
  const [board, setBoard] = useState<{ text: string; mode: FlapMode; seq: number }>(() => {
    const dest = initial.trip ? destinationByCode[initial.trip.dest] : null;
    return dest
      ? { text: destName(dest, settings.lang), mode: "static", seq: 0 }
      : { text: videoText[settings.lang].where, mode: "settle", seq: 0 };
  });
  const [creator, setCreator] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLCanvasElement>(null);
  const dotsRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const hudPlaneRef = useRef<HTMLSpanElement>(null);
  const hudFillRef = useRef<HTMLElement>(null);
  const altRef = useRef<HTMLElement>(null);
  const speedRef = useRef<HTMLElement>(null);
  const remainRef = useRef<HTMLElement>(null);
  const globeRef = useRef<Globe | null>(null);
  const busy = useRef(false);
  const generation = useRef(0);
  const chimeOnSettle = useRef(false);
  const timers = useRef<number[]>([]);
  const enteredFullscreen = useRef(false);
  const lastHotspotTap = useRef(0);

  const origin = destinationByCode[settings.origin] ?? destinationByCode.BER;
  const dest = trip ? destinationByCode[trip.dest] : null;
  const tripOrigin = trip ? (destinationByCode[trip.origin] ?? origin) : origin;
  const km = dest ? distanceKm(tripOrigin, dest) : 0;
  const minutes = flightMinutes(km);
  const lang = settings.lang;
  const video = videoText[lang];
  const locale = intlLocale(lang);
  const cells = useMemo(() => boardCells(lang), [lang]);

  /* ---------------------------- Persistenz -------------------------------- */

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => writeJson(keys.settings, settings), [keys.settings, settings]);
  useEffect(() => writeJson(keys.history, history), [keys.history, history]);
  useEffect(() => writeJson(keys.trip, trip), [keys.trip, trip]);

  // Seiten-Sprache = Video-Sprache (sonst bietet Chrome mitten im Dreh eine
  // Übersetzung an); der Link merkt sich die Sprache wie beim Randomizer.
  useEffect(() => {
    document.documentElement.lang = locale;
    const url = new URL(window.location.href);
    // Länder-Link in der Sprache des Landes bleibt kurz: /flug/at statt /flug/at?sprache=de
    if (marketData && lang === marketData.lang) url.searchParams.delete("sprache");
    else url.searchParams.set("sprache", lang);
    window.history.replaceState(null, "", url);
  }, [lang, locale, marketData]);

  // Tab im Hintergrund (z. B. nach „Flugpreis checken“): Ton anhalten, damit
  // das Triebwerk nicht hinter Google Flights weiterdröhnt.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flightAudio.pause();
      else flightAudio.resume();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // iPhone/iPad: Ton darf erst nach einer Berührung starten — bei jeder
  // Berührung freischalten (auch wenn nach dem Neuladen zuerst das Ticket
  // gezogen wird). Pinch-Zoom sperren, damit beim Filmen nichts verrutscht.
  useEffect(() => {
    const unlock = () => flightAudio.unlock();
    const noPinch = (event: Event) => event.preventDefault();
    window.addEventListener("pointerup", unlock);
    window.addEventListener("touchend", unlock);
    window.addEventListener("keydown", unlock);
    document.addEventListener("gesturestart", noPinch);
    return () => {
      window.removeEventListener("pointerup", unlock);
      window.removeEventListener("touchend", unlock);
      window.removeEventListener("keydown", unlock);
      document.removeEventListener("gesturestart", noPinch);
    };
  }, []);

  useEffect(() => {
    flightAudio.enabled = settings.sound;
    flightAudio.setVolume(settings.volume);
  }, [settings.sound, settings.volume]);

  const later = (ms: number, fn: () => void) => {
    const gen = generation.current;
    timers.current.push(
      window.setTimeout(() => {
        if (gen === generation.current) fn();
      }, ms),
    );
  };

  /* ------------------------------ Ablauf ---------------------------------- */

  const spin = async (dir: 1 | -1 = -1) => {
    const globe = globeRef.current;
    if (busy.current || !globe) return;
    busy.current = true;
    flightAudio.unlock();
    generation.current += 1;
    const gen = generation.current;

    const from = origin;
    const forced = settings.nextDest ? destinationByCode[settings.nextDest] : undefined;
    const target =
      forced && forced.code !== from.code
        ? forced
        : pickDestination(
            from,
            settings.distances,
            history.map((h) => h.dest),
          );
    if (settings.nextDest) setSettings((s) => ({ ...s, nextDest: null }));
    const next = makeTrip(from, target);

    globe.setOrigin(from);
    setTrip(null);
    setTicketShown(false);
    setPriceShown(false);
    setPhase("spinning");
    setBoard((b) => ({ text: "", mode: "scramble", seq: b.seq + 1 }));
    flightAudio.spinStart();

    await globe.spin(target, settings.speed, dir);
    if (gen !== generation.current) return;

    // Einrasten auf dem ausgelosten Flughafen
    flightAudio.spinStop();
    flightAudio.thump();
    vibrate(35);
    chimeOnSettle.current = true;
    setTrip(next);
    setHistory((h) => [next, ...h.filter((t) => t.id !== next.id)].slice(0, 60));
    setPhase("landing");
    setBoard((b) => ({ text: destName(target, lang), mode: "settle", seq: b.seq + 1 }));
    await globe.lock(target);
    if (gen !== generation.current) return;
    await sleep(700);
    if (gen !== generation.current) return;

    // Ticket drucken
    setInstantTicket(false);
    setTicketShown(true);
    setPhase("ticket");
    flightAudio.whoosh();
    later(150, () => flightAudio.print(0.8));
    busy.current = false;
  };

  /** Ticket ist ab — der Flug geht los. */
  const takeOff = async () => {
    const globe = globeRef.current;
    if (busy.current || !globe || !trip || !dest) return;
    busy.current = true;
    generation.current += 1;
    const gen = generation.current;
    const current = trip;
    flightAudio.unlock();
    flightAudio.rip();
    vibrate([20, 30, 40]);
    later(1500, () => setTicketShown(false));
    setPhase("flying");

    await globe.fly(tripOrigin, dest);
    flightAudio.engineStop(0.6);
    if (gen !== generation.current) return;
    setTrip((t) => (t && t.id === current.id ? { ...t, flown: true } : t));
    setHistory((h) => h.map((t) => (t.id === current.id ? { ...t, flown: true } : t)));
    setPriceShown(false);
    setPhase("arrived");
    busy.current = false;
  };

  const reset = () => {
    generation.current += 1;
    busy.current = false;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current.length = 0;
    flightAudio.spinStop();
    flightAudio.engineStop(0.3);
    globeRef.current?.reset();
    globeRef.current?.setOrigin(origin);
    setTrip(null);
    setTicketShown(false);
    setPriceShown(false);
    setPhase("idle");
    setBoard((b) => ({ text: video.where, mode: "settle", seq: b.seq + 1 }));
  };

  /** Großer Knopf / Leertaste: immer der nächste Schritt. */
  const advance = () => {
    flightAudio.unlock();
    if (phase === "idle" || phase === "arrived") void spin();
    else if (phase === "ticket") setAutoTear((n) => n + 1);
  };

  const updateSettings = (patch: Partial<Settings>) => {
    // Neue Video-Sprache: Tafel klappt sofort auf den Namen in der neuen Sprache um.
    if (patch.lang && patch.lang !== settings.lang) {
      const next = patch.lang;
      setBoard((b) => ({ text: dest ? destName(dest, next) : videoText[next].where, mode: "settle", seq: b.seq + 1 }));
    }
    setSettings((s) => ({ ...s, ...patch }));
  };

  /* -------------------------- Globus anlegen ------------------------------ */

  const onCity = useEffectEvent((code: string | null) => {
    if (!code || phase !== "spinning") return;
    const d = destinationByCode[code];
    if (d) setBoard((b) => ({ text: destName(d, lang), mode: "follow", seq: b.seq + 1 }));
  });

  const onFling = useEffectEvent((dir: 1 | -1) => {
    if (phase === "idle" && !panelOpen) void spin(dir);
  });

  const onFlightStage = useEffectEvent((stage: FlightStage) => {
    switch (stage) {
      case "glide":
        flightAudio.engineStart();
        break;
      case "climb":
        flightAudio.liftoff();
        vibrate(25);
        setPriceShown(true);
        break;
      case "descent":
        flightAudio.gearDown();
        break;
      case "rollout":
        flightAudio.touchdown();
        vibrate(30);
        break;
      case "parked":
        // Gelandet und steht: Turbinen laufen kurz aus, Pling — danach Ruhe.
        flightAudio.engineStop(1.4);
        flightAudio.cabin();
        break;
    }
  });

  const onFlight = useEffectEvent((f: FlightFrame) => {
    if (f.stage === "parked" || f.stage === "outro") {
      // Steht schon im Schlussbild (Flug ist übersprungen worden): sofort still.
      flightAudio.engineStop(f.stage === "outro" ? 0.2 : 1.4);
      return;
    }
    flightAudio.engineLevel({
      power: f.power,
      speed: f.speed,
      ground: f.stage === "roll" || f.stage === "rollout",
      reverse: f.stage === "rollout" ? f.power : 0,
      drag: f.stage === "descent" ? 0.55 + 0.45 * (1 - f.altitude) : f.stage === "climb" ? 0.4 * (1 - f.altitude) : 0,
    });
    const cruise = cruiseOf(km);
    if (hudPlaneRef.current) hudPlaneRef.current.style.left = `${f.progress * 100}%`;
    if (hudFillRef.current) hudFillRef.current.style.transform = `scaleX(${f.progress})`;
    if (altRef.current) altRef.current.textContent = formatMeters(Math.round((f.altitude * cruise.altitude) / 10) * 10, lang);
    if (speedRef.current) speedRef.current.textContent = formatKmh(Math.round(f.speed * cruise.speed), lang);
    if (remainRef.current) remainRef.current.textContent = formatKm(Math.round(km * (1 - f.progress)), lang);
  });

  useEffect(() => {
    const globe = new Globe(
      {
        stage: stageRef.current!,
        slot: slotRef.current!,
        sky: skyRef.current!,
        dots: dotsRef.current!,
        fx: fxRef.current!,
      },
      {
        onCity: (code) => onCity(code),
        onSpeed: (s) => flightAudio.spinSpeed(s),
        onFling: (dir) => onFling(dir),
        onFlightStage: (stage) => onFlightStage(stage),
        onFlight: (f) => onFlight(f),
      },
    );
    globe.setPlaces(destinations);
    globeRef.current = globe;
    const restored = initial.trip;
    const restoredOrigin = restored ? destinationByCode[restored.origin] : null;
    const restoredDest = restored ? destinationByCode[restored.dest] : null;
    if (restoredOrigin) globe.setOrigin(restoredOrigin);
    void globe
      .load("/flug/globe.json")
      .then(() => {
        if (!restored || !restoredOrigin || !restoredDest || globeRef.current !== globe) return;
        if (restored.flown) globe.showRoute(restoredOrigin, restoredDest);
        else globe.showTarget(restoredDest);
      })
      .catch(() => {
        /* ohne Punkte bleibt die Kugel trotzdem stehen */
      });
    const pending = timers.current;
    return () => {
      globe.destroy();
      globeRef.current = null;
      pending.forEach((id) => window.clearTimeout(id));
    };
  }, [initial.trip]);

  // Erst nach dem Anlegen des Globus (Effekte laufen in dieser Reihenfolge).
  // Heimatflughafen auf dem Globus, solange keine Reise läuft.
  useEffect(() => {
    if (!trip) globeRef.current?.setOrigin(origin);
  }, [origin, trip]);

  // Layout wechselt je Phase (Ticket braucht Platz) → Globus gleitet mit.
  useEffect(() => {
    globeRef.current?.relayout(true);
  }, [phase]);

  /* --------------------------- Creator-Modus ------------------------------ */

  const showToast = (text: string) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text }));

  const enterCreator = async () => {
    setPanelOpen(false);
    setCreator(true);
    window.scrollTo(0, 0);
    flightAudio.unlock();
    const el = document.documentElement as FullscreenEl;
    if (fullscreenSupported()) {
      try {
        if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" });
        else el.webkitRequestFullscreen?.();
        enteredFullscreen.current = true;
      } catch {
        enteredFullscreen.current = false;
      }
      showToast(ctl.creatorToast);
    } else {
      showToast(ctl.iphoneToast);
    }
  };

  const exitCreator = () => {
    setCreator(false);
    if (fullscreenElement()) {
      enteredFullscreen.current = false;
      const doc = document as FullscreenDoc;
      if (document.exitFullscreen) void document.exitFullscreen().catch(() => {});
      else doc.webkitExitFullscreen?.();
    }
  };

  useEffect(() => {
    const onChange = () => {
      if (!fullscreenElement() && enteredFullscreen.current) {
        enteredFullscreen.current = false;
        setCreator(false);
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, []);

  useEffect(() => {
    if (!creator || !("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let disposed = false;
    const request = async () => {
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (disposed) void lock.release();
        else sentinel = lock;
      } catch {
        /* z. B. Energiesparmodus */
      }
    };
    void request();
    const onVisible = () => {
      if (document.visibilityState === "visible") void request();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisible);
      void sentinel?.release();
    };
  }, [creator]);

  useEffect(() => {
    const root = rootRef.current;
    if (!creator || !root) return;
    let timer = 0;
    const wake = () => {
      root.dataset.cursor = "on";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        root.dataset.cursor = "off";
      }, 1500);
    };
    wake();
    window.addEventListener("pointermove", wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", wake);
      delete root.dataset.cursor;
    };
  }, [creator]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  /* ------------------------------ Tastatur -------------------------------- */

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, select, textarea, [contenteditable]")) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const onButton = Boolean(target?.closest("button, a"));
    switch (event.key) {
      case " ":
      case "Enter":
        if (onButton) break;
        event.preventDefault();
        advance();
        break;
      case "ArrowRight":
      case "PageDown":
        event.preventDefault();
        advance();
        break;
      case "Escape":
        if (panelOpen) setPanelOpen(false);
        else if (creator) exitCreator();
        break;
      case "f":
      case "F":
        if (creator) exitCreator();
        else void enterCreator();
        break;
      case "m":
      case "M":
        updateSettings({ sound: !settings.sound });
        break;
      case "r":
      case "R":
        reset();
        break;
      case "s":
      case "S":
        if (!creator) setPanelOpen((open) => !open);
        break;
    }
  });

  useEffect(() => {
    const handler = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  /* ------------------------------- Ansicht -------------------------------- */

  const headline = splitHeadline(settings.headline.trim() || video.headline);
  const showName = Boolean(dest) && phase !== "spinning";
  const running = phase === "spinning" || phase === "landing" || phase === "flying";
  const startLabel =
    phase === "ticket"
      ? video.tear
      : phase === "flying"
        ? video.goodFlight
        : phase === "arrived"
          ? video.newTrip
          : video.spin;
  const boardLabel =
    phase === "flying" && trip
      ? `${video.flight} ${trip.flight} · ${tripOrigin.code} → ${dest?.code ?? ""}`
      : phase === "arrived" && dest
        ? `${video.landed} · ${dest.airport}`
        : `${video.departure} ${destName(tripOrigin, lang)} · ${tripOrigin.code}`;
  const destLabel = dest ? destName(dest, lang) : "";
  const searchUrl = dest ? flightSearchUrl(tripOrigin, dest, lang, marketData) : null;

  return (
    <div ref={rootRef} className="fl-root" data-phase={phase} data-creator={creator ? "true" : undefined}>
      <main ref={stageRef} className="fl-stage">
        <canvas ref={skyRef} className="fl-canvas" aria-hidden="true" />
        <canvas ref={dotsRef} className="fl-canvas" aria-hidden="true" />
        <canvas ref={fxRef} className="fl-canvas" aria-hidden="true" />
        <div className="fl-vignette" aria-hidden="true" />

        <h1 className="fl-headline">
          {headline.before}
          {headline.slot && (
            <span className="fl-slot" data-state={showName ? "name" : phase === "spinning" ? "search" : "empty"}>
              {showName && dest ? (
                <span key={dest.code} className="fl-slot-name">
                  {Array.from(destLabel).map((ch, i) => (
                    <span key={i} style={{ "--i": i } as CSSProperties}>
                      {ch}
                    </span>
                  ))}
                </span>
              ) : (
                <span className="fl-slot-dots">
                  <i />
                  <i />
                  <i />
                </span>
              )}
            </span>
          )}
          {headline.after}
        </h1>

        <div ref={slotRef} className="fl-globe" aria-label={ctl.globe} role="img" />

        <section className="fl-board" aria-live="polite">
          <div className="fl-board-top">
            <span>
              <PlaneIcon className="fl-board-plane" />
              {boardLabel}
            </span>
            <span>{phase === "arrived" ? "" : video.destination}</span>
          </div>
          <SplitFlap
            text={board.text}
            cells={cells}
            locale={locale}
            mode={board.mode}
            seq={board.seq}
            onFlip={() => flightAudio.flap()}
            onSettled={() => {
              if (!chimeOnSettle.current) return;
              chimeOnSettle.current = false;
              flightAudio.chime();
            }}
          />
          <p className="fl-sr">{dest ? `${destLabel}, ${dest.code} ${dest.airport}, ${countryName(dest, lang)}` : ""}</p>

          {dest && (phase === "landing" || phase === "arrived") && (
            <div key={`${trip?.id}-${phase}`} className="fl-info">
              <span className="fl-chip">{countryName(dest, lang)}</span>
              <span className="fl-chip fl-chip--code">
                {dest.code} · {dest.airport}
              </span>
              {phase === "arrived" && (
                <>
                  <span className="fl-chip fl-chip--num">{formatKm(Math.round(km), lang)}</span>
                  <span className="fl-chip">{formatDuration(minutes, lang)}</span>
                </>
              )}
            </div>
          )}
        </section>

        {dest && phase === "flying" && (
          <div className="fl-hud">
            <div className="fl-hud-track">
              <b>{tripOrigin.code}</b>
              <span className="fl-hud-line">
                <i ref={hudFillRef} />
                <span ref={hudPlaneRef} className="fl-hud-plane">
                  <PlaneIcon />
                </span>
              </span>
              <b>{dest.code}</b>
            </div>
            <div className="fl-hud-data">
              <span>
                <small>{video.altitude}</small>
                <b ref={altRef}>0 m</b>
              </span>
              <span>
                <small>{video.speed}</small>
                <b ref={speedRef}>0 km/h</b>
              </span>
              <span>
                <small>{video.remaining}</small>
                <b ref={remainRef}>{formatKm(Math.round(km), lang)}</b>
              </span>
            </div>
          </div>
        )}


        {phase === "flying" && priceShown && searchUrl && (
          <a
            className="fl-price"
            href={searchUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => vibrate(20)}
          >
            <PlaneIcon />
            <span>{video.checkPrice}</span>
            <ExternalIcon />
          </a>
        )}

        {ticketShown && trip && dest && (
          <Ticket
            key={trip.id}
            trip={trip}
            origin={tripOrigin}
            dest={dest}
            lang={lang}
            passenger={settings.passenger}
            minutes={minutes}
            instant={instantTicket}
            autoTear={autoTear}
            onTearProgress={(p) => flightAudio.tear(p)}
            onTorn={() => void takeOff()}
            onTouch={() => flightAudio.unlock()}
          />
        )}

        <button
          type="button"
          className="fl-start"
          onClick={advance}
          aria-disabled={running}
          data-busy={running ? "true" : undefined}
          data-attention={phase === "ticket" ? "true" : undefined}
        >
          {phase === "ticket" || phase === "flying" ? <PlaneIcon /> : <GlobeIcon />}
          <span>{startLabel}</span>
        </button>
      </main>

      {!creator && (
        <nav className="fl-toolbar" aria-label={ctl.controls}>
          {dest && (
            <a
              className="fl-tool fl-tool--flights"
              href={searchUrl ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalIcon />
              <span>{ctl.flights(tripOrigin.code, dest.code)}</span>
            </a>
          )}
          <button type="button" className="fl-tool" onClick={() => setPanelOpen(true)}>
            <PlaneIcon />
            <span>{ctl.departureButton(destName(origin, lang), origin.code)}</span>
          </button>
          <button
            type="button"
            className="fl-tool"
            onClick={() => updateSettings({ sound: !settings.sound })}
            title={ctl.keyHint("M")}
          >
            <SoundIcon muted={!settings.sound} />
            <span>{settings.sound ? ctl.soundOn : ctl.soundOff}</span>
          </button>
          <button type="button" className="fl-tool" onClick={reset} title={ctl.keyHint("R")}>
            <ResetIcon />
            <span>{ctl.newTrip}</span>
          </button>
          <button type="button" className="fl-tool" onClick={() => setPanelOpen(true)} title={ctl.keyHint("S")}>
            <GearIcon />
            <span>{ctl.settings}</span>
          </button>
          <button
            type="button"
            className="fl-tool fl-tool--primary"
            onClick={() => void enterCreator()}
            title={ctl.keyHint("F")}
          >
            <FullscreenIcon />
            <span>{ctl.creator}</span>
          </button>
        </nav>
      )}

      {creator && (
        <button
          type="button"
          className="fl-exit-hotspot"
          aria-label={ctl.exitCreator}
          onPointerUp={() => {
            const now = performance.now();
            if (now - lastHotspotTap.current < 450) exitCreator();
            lastHotspotTap.current = now;
          }}
        />
      )}

      {toast && (
        <div key={toast.id} className="fl-toast" role="status">
          {toast.text}
        </div>
      )}

      {panelOpen && !creator && (
        <SettingsPanel
          t={ctl}
          controlsLang={ctlLang}
          market={market}
          settings={settings}
          onChange={updateSettings}
          history={history}
          onClearHistory={() => setHistory([])}
          current={trip}
          onClose={() => setPanelOpen(false)}
          onCreator={() => void enterCreator()}
        />
      )}
    </div>
  );
}
