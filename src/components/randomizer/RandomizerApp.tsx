"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { appData, defaultLanguageForRegion, mealOptions, restrictionIds, ui, type RestrictionId } from "@/content/randomizer";

import {
  HISTORY_KEY,
  STORAGE_KEY,
  applyUrlParams,
  budgetRange,
  drawResult,
  formatBudget,
  isRestrictionAvailable,
  mealLabel,
  mealPool,
  personsLabel,
  personsPool,
  randomInRange,
  regionSupermarkets,
  restrictionLabel,
  restrictionPool,
  sanitizeHistory,
  sanitizeSettings,
  supermarketName,
  supermarketPool,
  type HistoryEntry,
  type Locks,
  type Result,
  type Settings,
  type Speed,
} from "./engine";
import { FullscreenIcon, GearIcon, ResetIcon, SoundIcon, SupermarketTile } from "./parts";
import { SettingsPanel } from "./SettingsPanel";
import { slotAudio } from "./sound";

/**
 * Bewusst schlicht: einfarbiger Hintergrund, fünf zentrierte Zeilen, ein
 * kleiner Start-Button unten rechts. Nach dem Tippen mischt jede Zeile kurz
 * durch zufällige Werte und rastet dann ein — eine nach der anderen.
 */

type Phase = "idle" | "running" | "paused" | "done";

interface Line {
  key: string;
  settled: boolean;
}

const LINE_COUNT = 5;
const EMPTY_LINES: Array<Line | null> = Array.from({ length: LINE_COUNT }, () => null);

/** Wie lange eine Zeile durchmischt, bevor sie einrastet (ms). */
const SHUFFLE_MS: Record<Speed, number> = { fast: 800, normal: 1400, dramatic: 2200 };
/** Kurze Pause zwischen zwei Zeilen (ms). */
const PAUSE_MS: Record<Speed, number> = { fast: 150, normal: 300, dramatic: 450 };

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/* -------------------------------------------------------------------------- */
/* Hilfen                                                                     */
/* -------------------------------------------------------------------------- */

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
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* privater Modus o. Ä. — dann eben ohne Speichern */
  }
}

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

const lineKeys = (r: Result) => [r.supermarket, r.meals.id, String(r.persons), r.restriction, String(r.budget)];

/* -------------------------------------------------------------------------- */
/* Einstieg                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Rendert erst im Browser: Einstellungen und Verlauf liegen im localStorage —
 * das darf nicht in einen Hydration-Mismatch laufen.
 */
export function RandomizerApp() {
  const isClient = useSyncExternalStore(subscribeNoop, () => true, () => false);
  if (!isClient) return <div className="rz-root" />;
  return <Randomizer />;
}

function Randomizer() {
  const [settings, setSettings] = useState<Settings>(() =>
    applyUrlParams(sanitizeSettings(readJson(STORAGE_KEY)), window.location.search),
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() => sanitizeHistory(readJson(HISTORY_KEY)));
  const [result, setResult] = useState<Result | null>(null);
  const [lines, setLines] = useState<Array<Line | null>>(EMPTY_LINES);
  const [revealed, setRevealed] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [locks, setLocks] = useState<Locks>({});
  const [creator, setCreator] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const generation = useRef(0);
  const enteredFullscreen = useRef(false);
  const lastHotspotTap = useRef(0);

  const { region, lang } = settings;

  /* ---------------------------- Persistenz -------------------------------- */

  // Immer oben starten — der Browser würde sonst nach dem Neuladen die
  // Scrollposition wiederherstellen und die Knöpfe ins Bild holen.
  useEffect(() => {
    window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => writeJson(STORAGE_KEY, settings), [settings]);
  useEffect(() => writeJson(HISTORY_KEY, history), [history]);

  useEffect(() => {
    document.documentElement.lang = lang;
    const url = new URL(window.location.href);
    url.searchParams.set("land", region);
    url.searchParams.set("sprache", lang);
    url.searchParams.delete("country");
    url.searchParams.delete("lang");
    window.history.replaceState(null, "", url);
  }, [region, lang]);

  useEffect(() => {
    slotAudio.enabled = settings.sound;
    slotAudio.setVolume(settings.volume);
  }, [settings.sound, settings.volume]);

  // Logos des Landes vorladen, damit beim Durchmischen kein Logo nachlädt.
  useEffect(() => {
    if (settings.chainDisplay !== "logo") return;
    for (const key of regionSupermarkets(region)) {
      const logo = appData.supermarkets[key]?.logo;
      if (logo) {
        const img = new window.Image();
        img.decoding = "async";
        img.src = logo;
      }
    }
  }, [region, settings.chainDisplay]);

  /* ---------------------------- Zeileninhalt ------------------------------ */

  /** Werte, durch die eine Zeile vor dem Einrasten mischt. */
  const fillers = useMemo(() => {
    const atLeast = <T,>(pool: T[], all: T[]) => (pool.length >= 3 ? pool : all);
    return [
      atLeast(supermarketPool(settings), regionSupermarkets(region)),
      atLeast(
        mealPool(settings).map((m) => m.id),
        mealOptions.map((m) => m.id),
      ),
      atLeast(personsPool(settings), [1, 2, 3, 4, 5, 6]).map(String),
      atLeast<RestrictionId>(
        restrictionPool(settings),
        restrictionIds.filter((id) => isRestrictionAvailable(id, region)),
      ),
    ];
  }, [settings, region]);

  const renderLine = (index: number, key: string) => {
    switch (index) {
      case 0:
        return settings.chainDisplay === "logo" ? (
          <SupermarketTile id={key} lang={lang} />
        ) : (
          <span>{supermarketName(key, lang)}</span>
        );
      case 1: {
        const meal = mealOptions.find((m) => m.id === key);
        return meal ? <span>{`${meal.count}× ${mealLabel(meal, lang)}`}</span> : null;
      }
      case 2:
        return <span>{personsLabel(Number(key), lang, region)}</span>;
      case 3:
        return <span>{restrictionLabel(key as RestrictionId, lang, region)}</span>;
      default:
        return <span>{formatBudget(Number(key), region, lang)}</span>;
    }
  };

  /* ------------------------------ Ablauf ---------------------------------- */

  const setLine = (index: number, line: Line | null) =>
    setLines((current) => current.map((value, i) => (i === index ? line : value)));

  const reset = () => {
    generation.current += 1;
    busy.current = false;
    setLines(EMPTY_LINES);
    setResult(null);
    setRevealed(0);
    setPhase("idle");
  };

  /**
   * Mischt eine Zeile durch und lässt sie auf `target` einrasten. Die Wechsel
   * werden zum Ende hin langsamer — wie eine auslaufende Walze.
   */
  const shuffleLine = async (index: number, target: string, gen: number): Promise<boolean> => {
    const speed = settings.speed;
    const duration = SHUFFLE_MS[speed] + (speed === "dramatic" && index === LINE_COUNT - 1 ? 800 : 0);
    const range = budgetRange(settings);

    const nextKey = (previous: string) => {
      for (let guard = 0; guard < 8; guard += 1) {
        let candidate: string;
        if (index === LINE_COUNT - 1) {
          // Budget: zufällige Beträge aus dem eingestellten Bereich.
          candidate = String(randomInRange(range));
        } else {
          const pool = fillers[index];
          candidate = pool[Math.floor(Math.random() * pool.length)];
        }
        if (candidate !== previous) return candidate;
      }
      return previous;
    };

    const start = performance.now();
    let current = nextKey(target);
    setLine(index, { key: current, settled: false });
    slotAudio.tick();

    for (;;) {
      const t = (performance.now() - start) / duration;
      if (t >= 1) break;
      await sleep(55 + 240 * t * t);
      if (gen !== generation.current) return false;
      current = nextKey(current);
      setLine(index, { key: current, settled: false });
      slotAudio.tick();
    }

    setLine(index, { key: target, settled: true });
    slotAudio.stop(index);
    return true;
  };

  const spin = async () => {
    if (busy.current) return;
    busy.current = true;
    slotAudio.unlock();

    const stepMode = settings.reveal === "step";
    let target = result;
    let from = revealed;
    if (!stepMode || !target || phase === "idle" || phase === "done") {
      target = drawResult(
        settings,
        history.map((entry) => entry.result),
        locks,
      );
      setLocks({});
      setResult(target);
      setLines(EMPTY_LINES);
      from = 0;
    }

    const gen = generation.current;
    const keys = lineKeys(target);
    const until = stepMode ? from + 1 : LINE_COUNT;
    setPhase("running");
    slotAudio.start();

    for (let i = from; i < until; i += 1) {
      if (i > from) await sleep(PAUSE_MS[settings.speed]);
      if (gen !== generation.current) return;
      if (!(await shuffleLine(i, keys[i], gen))) return;
    }

    setRevealed(until);
    busy.current = false;
    if (until < LINE_COUNT) {
      setPhase("paused");
      return;
    }
    setPhase("done");
    slotAudio.success();
    const finished = target;
    setHistory((h) => [{ at: Date.now(), region, lang, result: finished }, ...h].slice(0, 50));
  };

  const updateSettings = (patch: Partial<Settings>) => {
    if (patch.region && patch.region !== settings.region) {
      reset();
      setLocks({});
      patch = { lang: defaultLanguageForRegion[patch.region], ...patch };
    }
    setSettings((s) => ({ ...s, ...patch }));
  };

  /* --------------------------- Creator-Modus ------------------------------ */

  const showToast = (text: string) => setToast({ id: Date.now(), text });

  const enterCreator = async () => {
    setPanelOpen(false);
    setCreator(true);
    window.scrollTo(0, 0);
    slotAudio.unlock();
    const el = document.documentElement as FullscreenEl;
    if (fullscreenSupported()) {
      try {
        if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" });
        else el.webkitRequestFullscreen?.();
        enteredFullscreen.current = true;
      } catch {
        enteredFullscreen.current = false;
      }
      showToast("Creator-Modus · Beenden: Esc oder 2× oben links tippen");
    } else {
      showToast("Echtes Vollbild am iPhone: Teilen → „Zum Home-Bildschirm“ und von dort öffnen");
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

  // Vollbild per Browser (Esc, Wischgeste) verlassen → Creator-Modus auch beenden.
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

  // Bildschirm im Creator-Modus wach halten.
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

  // Mauszeiger im Creator-Modus nach kurzer Ruhe ausblenden.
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
    // Leertaste/Enter auf einem fokussierten Button löst ihn ohnehin aus —
    // sonst würde nach einem Klick auf „Drehen“ doppelt gestartet.
    const onButton = Boolean(target?.closest("button"));

    switch (event.key) {
      case " ":
      case "Enter":
        if (onButton) break;
        event.preventDefault();
        void spin();
        break;
      case "ArrowRight":
      case "PageDown":
        event.preventDefault();
        void spin();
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
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ------------------------------- Ansicht -------------------------------- */

  const title = settings.titleOverride.trim();

  return (
    <div ref={rootRef} className="rz-root" data-phase={phase} data-creator={creator ? "true" : undefined}>
      <main className="rz-stage">
        {title && <p className="rz-title">{title}</p>}
        <div className="rz-lines" data-chain={settings.chainDisplay} aria-live="polite">
          {lines.map((line, i) => (
            <div
              key={i}
              className="rz-line"
              data-index={i}
              data-state={line ? (line.settled ? "settled" : "shuffling") : "empty"}
            >
              {line ? renderLine(i, line.key) : null}
            </div>
          ))}
        </div>

        <button
          type="button"
          className="rz-start"
          onClick={() => void spin()}
          aria-disabled={phase === "running"}
          data-busy={phase === "running" ? "true" : undefined}
        >
          {ui[lang].spin}
        </button>
      </main>

      {/* Bewusst unterhalb des ersten Bildschirms: Im Video ist nur „Drehen“
          zu sehen, die übrigen Knöpfe erreicht man durch kurzes Runterscrollen. */}
      {!creator && (
        <nav className="rz-toolbar" aria-label="Steuerung">
          <button type="button" className="rz-tool" onClick={() => setPanelOpen(true)}>
            {appData.texts.de.regionNames[region]} · {appData.texts[lang].languageName}
          </button>
          <button
            type="button"
            className="rz-tool"
            onClick={() => updateSettings({ sound: !settings.sound })}
            title="Taste M"
          >
            <SoundIcon muted={!settings.sound} />
            <span>{settings.sound ? "Ton an" : "Ton aus"}</span>
          </button>
          <button type="button" className="rz-tool" onClick={reset} title="Taste R">
            <ResetIcon />
            <span>Zurücksetzen</span>
          </button>
          <button type="button" className="rz-tool" onClick={() => setPanelOpen(true)} title="Taste S">
            <GearIcon />
            <span>Einstellungen</span>
          </button>
          <button type="button" className="rz-tool rz-tool--primary" onClick={() => void enterCreator()} title="Taste F">
            <FullscreenIcon />
            <span>Creator-Modus</span>
          </button>
        </nav>
      )}

      {creator && (
        <button
          type="button"
          className="rz-exit-hotspot"
          aria-label="Creator-Modus beenden (doppelt tippen)"
          onPointerUp={() => {
            const now = performance.now();
            if (now - lastHotspotTap.current < 450) exitCreator();
            lastHotspotTap.current = now;
          }}
        />
      )}

      {toast && (
        <div key={toast.id} className="rz-toast" role="status">
          {toast.text}
        </div>
      )}

      {panelOpen && !creator && (
        <SettingsPanel
          settings={settings}
          onChange={updateSettings}
          locks={locks}
          onLocksChange={setLocks}
          history={history}
          onClearHistory={() => setHistory([])}
          current={result && phase === "done" ? result : null}
          onClose={() => setPanelOpen(false)}
          onCreator={() => void enterCreator()}
          notify={showToast}
        />
      )}
    </div>
  );
}
