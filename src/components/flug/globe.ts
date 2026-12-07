import { highlightCountry, type Destination } from "@/content/flug/destinations";

import {
  altitudeAt,
  drawAirliner,
  drawAirport,
  drawContrails,
  drawPlaneShadow,
  drawPuffs,
  dynamicsAt,
  makeCloudSprites,
  planFlight,
  progressAt,
  smooth as smoothstep,
  spawnCloud,
  stageAt,
  zoomAt,
  type Cloud,
  type FlightFrame,
  type FlightPlan,
  type FlightStage,
  type Puff,
  type RunwayGeom,
} from "./flight";

/**
 * Der Globus der Flug-Challenge — drei übereinanderliegende Canvas-Ebenen:
 *
 *  1. sky  (2D)     Sternenhimmel, Atmosphäre, Ozean-Kugel, Gradnetz
 *  2. dots (WebGL)  ~48.000 Landpunkte aus `public/flug/globe.json`. Die
 *                   Drehung rechnet der Vertex-Shader; beim schnellen Drehen
 *                   bleiben die letzten Frames kurz stehen (Bewegungsunschärfe).
 *                   Beim Landen läuft eine Welle über die Kugel und das Zielland
 *                   leuchtet auf.
 *  3. fx   (2D)     Flughäfen, Fadenkreuz, Lichtstrahl, Stecknadel, Wellen,
 *                   Flugroute; im Flug Flughafen-Nahaufnahme, Flugzeug, Wolken
 *
 * Der Flug (`fly`) ist eine Verfolgerkamera: Sie hängt über dem Flugzeug und
 * dreht den Globus so, dass es immer nach oben fliegt. Plan und Zeichnungen
 * dazu stehen in `flight.ts`.
 *
 * Projektion: orthografisch (wie ein echter Globus von außen). Die Kamera ist
 * Länge/Breite des Bildmittelpunkts plus Rollwinkel, Zoom und Versatz. Alle
 * Ebenen rechnen mit derselben Matrix, deshalb bleiben sie deckungsgleich.
 *
 * Ohne WebGL zeichnet die sky-Ebene eine gröbere Punktwolke selbst.
 */

export interface GlobeData {
  step: number;
  rows: number[][];
  extra: number[];
  countries: string[];
}

export interface GlobeEvents {
  /** Während des Auslaufens: Ziel unter dem Fadenkreuz (für die Fallblatt-Tafel). */
  onCity?(code: string | null): void;
  /** Drehgeschwindigkeit 0…1 (für den Wind). */
  onSpeed?(speed: number): void;
  /** Globus mit dem Finger angeschubst: Drehrichtung der Längengrade. */
  onFling?(dir: 1 | -1): void;
  /** Neuer Abschnitt des Flugs (Startlauf, Abheben, Aufsetzen …) — für den Ton. */
  onFlightStage?(stage: FlightStage): void;
  /** Jedes Frame während des Flugs: Strecke, Höhe, Tempo, Schub. */
  onFlight?(frame: FlightFrame): void;
}

export type SpinSpeed = "fast" | "normal" | "dramatic";

type V3 = [number, number, number];
type Ease = (t: number) => number;
type Mode = "idle" | "spin" | "locked" | "route" | "flight";

interface Cam {
  lon: number;
  lat: number;
  roll: number;
  zoom: number;
  /** Versatz des Kugelmittelpunkts in Kugelradien (für die Flugroute). */
  ox: number;
  oy: number;
}

interface Track {
  key: keyof Cam;
  from?: number;
  to: number;
  ease: Ease;
}

interface Tween {
  start: number;
  dur: number;
  tracks: Track[];
  started: boolean;
  resolve?: () => void;
}

interface Frame {
  cx: number;
  cy: number;
  r: number;
  w: number;
  h: number;
}

interface Place {
  d: Destination;
  v: V3;
}

interface Flight {
  plan: FlightPlan;
  o: V3;
  d: V3;
  pts: V3[];
  start: number;
  from: Cam;
  fromVec: V3;
  zMid: number;
  stage: FlightStage;
  clouds: Cloud[];
  puffs: Puff[];
  resolve: () => void;
}

interface Star {
  x: number;
  y: number;
  z: number;
  r: number;
  ph: number;
  sp: number;
}

/* -------------------------------------------------------------------------- */
/* Mathe                                                                      */
/* -------------------------------------------------------------------------- */

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const TAU = Math.PI * 2;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export const toVec = (lat: number, lon: number): V3 => {
  const la = lat * D2R;
  const lo = lon * D2R;
  return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
};

const toLatLon = (v: V3) => ({ lat: Math.asin(clamp(v[2], -1, 1)) * R2D, lon: Math.atan2(v[1], v[0]) * R2D });

const easeInOutCubic: Ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOutCubic: Ease = (t) => 1 - (1 - t) ** 3;
const easeInOutSine: Ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const easeOutBack: Ease = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const easeOutBounce: Ease = (t) => {
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};

/**
 * Drehprofil eines angeschubsten Globus: in 7 % der Zeit auf volle Fahrt,
 * dann lange auslaufen. Als Tabelle integriert, damit der Globus exakt auf
 * dem Ziel stehen bleibt.
 */
const spinEase: Ease = (() => {
  const N = 600;
  const lut = new Float32Array(N + 1);
  let acc = 0;
  for (let i = 1; i <= N; i += 1) {
    const t = i / N;
    acc += smooth(0, 0.07, t) * (1 - t) ** 2.1;
    lut[i] = acc;
  }
  for (let i = 1; i <= N; i += 1) lut[i] /= acc;
  return (t: number) => {
    const x = clamp(t, 0, 1) * N;
    const i = Math.floor(x);
    return i >= N ? 1 : lut[i] + (lut[i + 1] - lut[i]) * (x - i);
  };
})();

const SPIN: Record<SpinSpeed, { dur: number; turns: number }> = {
  fast: { dur: 3.4, turns: 1.5 },
  normal: { dur: 5.4, turns: 2.4 },
  dramatic: { dur: 8, turns: 3.2 },
};

const IDLE_CAM: Cam = { lon: -10, lat: 24, roll: -9, zoom: 1, ox: 0, oy: 0 };
const LOCK_ZOOM = 2.05;

/* -------------------------------------------------------------------------- */
/* Farben                                                                     */
/* -------------------------------------------------------------------------- */

const AMBER = "255 191 77";
const CREAM = "245 240 230";
const MINT = "169 199 178";

/* -------------------------------------------------------------------------- */
/* Shader                                                                     */
/* -------------------------------------------------------------------------- */

const DOT_VERT = `
precision highp float;
attribute vec3 aPos;
attribute vec3 aInfo; // Land, Detailstufe, Zufall
uniform mat3 uM;
uniform vec2 uCenter;
uniform vec2 uView;
uniform float uRadius;
uniform vec3 uLod;
uniform float uSize;
uniform vec3 uLight;
uniform float uTime;
uniform float uIntro;
uniform vec3 uIntroDir;
uniform float uHiCountry;
uniform float uHiT;
uniform float uHiAlpha;
uniform vec3 uHiDir;
varying vec4 vColor;

const vec3 LAND = vec3(0.93, 0.91, 0.85);
const vec3 HOT = vec3(1.0, 0.75, 0.30);
const vec3 FLASH = vec3(1.0, 0.95, 0.82);

void main() {
  float lod = aInfo.y;
  float lodAlpha = lod < 0.5 ? uLod.x : (lod < 1.5 ? uLod.y : uLod.z);
  vec3 p = uM * aPos;
  if (p.z <= 0.0 || lodAlpha < 0.01) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vColor = vec4(0.0);
    return;
  }
  vec2 px = uCenter + vec2(p.x, -p.y) * uRadius;
  vec2 clip = px / uView * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);

  float limb = smoothstep(0.0, 0.5, p.z);
  float light = 0.36 + 0.64 * max(dot(p, uLight), 0.0);
  float shimmer = 0.86 + 0.14 * sin(uTime * 1.6 + aInfo.z * 61.0);
  float intro = clamp((uIntro * 1.7 - acos(clamp(dot(aPos, uIntroDir), -1.0, 1.0))) / 0.45, 0.0, 1.0);

  float hot = 0.0;
  float flash = 0.0;
  if (uHiT >= 0.0) {
    float d = acos(clamp(dot(aPos, uHiDir), -1.0, 1.0));
    float front = uHiT * 1.25;
    float reached = clamp((front - d) / 0.08, 0.0, 1.0);
    float mine = abs(aInfo.x - uHiCountry) < 0.5 ? 1.0 : 0.0;
    float near = 1.0 - smoothstep(0.012, 0.05, d);
    hot = max(mine, near) * reached * uHiAlpha;
    flash = exp(-pow((d - front) / 0.05, 2.0)) * (1.0 - smoothstep(0.4, 2.2, uHiT)) * uHiAlpha;
  }

  float a = light * limb * shimmer * intro * lodAlpha;
  a = max(a, hot * (0.62 + 0.38 * limb) * lodAlpha);
  a = clamp(a + flash * 0.9 * limb, 0.0, 1.0);
  vec3 col = mix(LAND, HOT, hot);
  col = mix(col, FLASH, clamp(flash, 0.0, 1.0));
  vColor = vec4(col * a, a);
  gl_PointSize = uSize * (0.55 + 0.45 * limb) * (1.0 + 0.28 * hot + 0.9 * flash) * (0.35 + 0.65 * intro);
}
`;

const DOT_FRAG = `
precision mediump float;
varying vec4 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float m = 1.0 - smoothstep(0.28, 0.5, length(c));
  gl_FragColor = vColor * m;
}
`;

const FADE_VERT = `
attribute vec2 aXY;
void main() { gl_Position = vec4(aXY, 0.0, 1.0); }
`;

const FADE_FRAG = `
precision mediump float;
uniform float uK;
void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, uK); }
`;

/* -------------------------------------------------------------------------- */
/* Globus                                                                     */
/* -------------------------------------------------------------------------- */

interface DotBuffers {
  count: number;
  positions: Float32Array;
  info: Float32Array;
  countries: string[];
}

export class Globe {
  private readonly stage: HTMLElement;
  private readonly slot: HTMLElement;
  private readonly sky: HTMLCanvasElement;
  private readonly dotsCanvas: HTMLCanvasElement;
  private readonly fx: HTMLCanvasElement;
  private readonly skyCtx: CanvasRenderingContext2D;
  private readonly fxCtx: CanvasRenderingContext2D;
  private readonly events: GlobeEvents;

  private gl: WebGLRenderingContext | null = null;
  private glState: {
    dot: WebGLProgram;
    fade: WebGLProgram;
    posBuf: WebGLBuffer | null;
    infoBuf: WebGLBuffer | null;
    quadBuf: WebGLBuffer;
    u: Record<string, WebGLUniformLocation | null>;
    aPos: number;
    aInfo: number;
    aXY: number;
    uK: WebGLUniformLocation | null;
  } | null = null;

  private data: DotBuffers | null = null;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private frame: Frame = { cx: 0, cy: 0, r: 100, w: 200, h: 200 };
  private frameTween: { from: Frame; to: Frame; start: number; dur: number } | null = null;
  private cam: Cam = { ...IDLE_CAM };
  private tweens: Tween[] = [];
  private readonly m = new Float32Array(9);
  private readonly mCol = new Float32Array(9);
  private cx = 0;
  private cy = 0;
  private rz = 100;

  private mode: Mode = "idle";
  private places: Place[] = [];
  private origin: Place | null = null;
  private target: (Place & { country: number }) | null = null;
  private route: {
    o: V3;
    d: V3;
    pts: V3[];
    start: number;
    dur: number;
    done: boolean;
    resolve?: () => void;
  } | null = null;

  private now = 0;
  private lastFrame = 0;
  private introT = -1;
  /** Zeitpunkt des Einrastens bzw. der Welle; null = kein Ziel. */
  private lockT: number | null = null;
  private hiT: number | null = null;
  private hiAlpha = 0;
  private hiAlphaTarget = 0;
  private spinStart = -1;
  private speed = 0;
  private prevLon = IDLE_CAM.lon;
  /** +1: Oberfläche läuft nach rechts (Längen nehmen ab), −1: nach links. */
  private surfaceDir: 1 | -1 = 1;
  private inertia = 0;
  private lastCity: string | null = null;
  private blips: Array<{ v: V3; t: number }> = [];
  private shakeT = -1;
  private shooting: { x: number; y: number; vx: number; vy: number; t: number } | null = null;
  private nextShooting = 6;
  private readonly stars: Star[];
  private drag: { id: number; x: number; y: number; samples: Array<[number, number, number]> } | null = null;
  private flight: Flight | null = null;
  private cloudSprites: HTMLCanvasElement[] = [];
  private lastDt = 1 / 60;

  private raf = 0;
  private readonly ro: ResizeObserver;
  private destroyed = false;

  constructor(
    els: { stage: HTMLElement; slot: HTMLElement; sky: HTMLCanvasElement; dots: HTMLCanvasElement; fx: HTMLCanvasElement },
    events: GlobeEvents = {},
  ) {
    this.stage = els.stage;
    this.slot = els.slot;
    this.sky = els.sky;
    this.dotsCanvas = els.dots;
    this.fx = els.fx;
    this.events = events;
    this.skyCtx = this.sky.getContext("2d")!;
    this.fxCtx = this.fx.getContext("2d")!;

    this.stars = Array.from({ length: 240 }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: 0.15 + Math.random() ** 2 * 0.85,
      r: 0.35 + Math.random() ** 3 * 1.3,
      ph: Math.random() * TAU,
      sp: 0.6 + Math.random() * 2.2,
    }));

    this.initGl();
    this.dotsCanvas.addEventListener("webglcontextlost", this.onContextLost);
    this.dotsCanvas.addEventListener("webglcontextrestored", this.onContextRestored);

    this.slot.addEventListener("pointerdown", this.onPointerDown);
    this.slot.addEventListener("pointermove", this.onPointerMove);
    this.slot.addEventListener("pointerup", this.onPointerUp);
    this.slot.addEventListener("pointercancel", this.onPointerUp);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.stage);
    this.resize();

    this.raf = requestAnimationFrame(this.tick);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.slot.removeEventListener("pointerdown", this.onPointerDown);
    this.slot.removeEventListener("pointermove", this.onPointerMove);
    this.slot.removeEventListener("pointerup", this.onPointerUp);
    this.slot.removeEventListener("pointercancel", this.onPointerUp);
    this.dotsCanvas.removeEventListener("webglcontextlost", this.onContextLost);
    this.dotsCanvas.removeEventListener("webglcontextrestored", this.onContextRestored);
    for (const t of this.tweens) t.resolve?.();
    this.route?.resolve?.();
    this.endFlight();
  }

  /* ------------------------------ Daten ---------------------------------- */

  async load(url: string) {
    const res = await fetch(url, { cache: "force-cache" });
    const json = (await res.json()) as GlobeData;
    if (this.destroyed) return;
    this.data = buildDots(json);
    this.uploadDots();
    this.introT = this.now;
  }

  setPlaces(list: Destination[]) {
    this.places = list.map((d) => ({ d, v: toVec(d.lat, d.lon) }));
  }

  setOrigin(d: Destination) {
    this.origin = { d, v: toVec(d.lat, d.lon) };
  }

  /* ----------------------------- Ablauf ---------------------------------- */

  /** Dreht den Globus und lässt ihn genau über `dest` auslaufen. */
  spin(dest: Destination, speed: SpinSpeed, dir: 1 | -1 = -1): Promise<void> {
    this.cancelTweens();
    this.endFlight();
    this.route?.resolve?.();
    this.route = null;
    this.target = null;
    this.hiAlphaTarget = 0;
    this.lockT = null;
    this.lastCity = null;
    this.mode = "spin";
    this.inertia = 0;
    this.spinStart = this.now;

    const { dur, turns } = SPIN[speed];
    const windUp = 0.26;
    const lonStart = this.cam.lon - dir * 8;
    // Mindestens `turns` Umdrehungen, dann weiter bis genau auf die Länge des
    // Flughafens — so steht er am Ende exakt unter dem Fadenkreuz.
    const base = lonStart + dir * turns * 360;
    const rest = (((dir * (dest.lon - base)) % 360) + 360) % 360;
    const lonEnd = base + dir * rest;

    // Ausholen gegen die Drehrichtung …
    void this.animate(windUp, [{ key: "lon", to: lonStart, ease: easeOutCubic }]);
    // … beim schnellen Drehen etwas herauszoomen …
    void this.animate(dur * 0.3, [{ key: "zoom", to: 0.86, ease: easeOutCubic }], windUp);
    void this.animate(dur * 0.7, [{ key: "zoom", to: 1, ease: easeInOutSine }], windUp + dur * 0.3);
    // … und auslaufen lassen, Breite und Neigung gleiten mit.
    return this.animate(
      dur,
      [
        { key: "lon", from: lonStart, to: lonEnd, ease: spinEase },
        { key: "lat", to: dest.lat, ease: spinEase },
        { key: "roll", to: 0, ease: spinEase },
        { key: "ox", to: 0, ease: spinEase },
        { key: "oy", to: 0, ease: spinEase },
      ],
      windUp,
    );
  }

  /** Einrasten: Lichtstrahl, Stecknadel, Welle über die Kugel, Land leuchtet, Zoom. */
  lock(dest: Destination): Promise<void> {
    const v = toVec(dest.lat, dest.lon);
    this.target = { d: dest, v, country: this.countryOf(dest, v) };
    this.mode = "locked";
    this.lockT = this.now;
    this.hiT = this.now;
    this.hiAlpha = 1;
    this.hiAlphaTarget = 1;
    this.shakeT = this.now;
    this.events.onCity?.(null);
    return this.animate(1.15, [{ key: "zoom", to: LOCK_ZOOM, ease: easeOutBack }], 0.08);
  }

  /**
   * Der Flug: Kamera gleitet zum Heimatflughafen, Startlauf auf der Bahn,
   * Steigflug, Reiseflug über den Globus (Verfolgerkamera, das Flugzeug
   * fliegt immer nach oben), Sinkflug, Aufsetzen auf der Bahn des
   * ausgelosten Flughafens, Ausrollen — am Ende die ganze Strecke im Überblick.
   */
  fly(origin: Destination, dest: Destination): Promise<void> {
    this.cancelTweens();
    this.endFlight();
    this.setOrigin(origin);
    const o = toVec(origin.lat, origin.lon);
    const d = toVec(dest.lat, dest.lon);
    if (!this.target || this.target.d.code !== dest.code) {
      this.target = { d: dest, v: d, country: this.countryOf(dest, d) };
      this.hiT = this.now - 30;
    }
    this.hiAlpha = Math.max(this.hiAlpha, 0.6);
    this.hiAlphaTarget = 1;
    this.route = null;
    this.lockT = null;
    this.mode = "flight";
    if (!this.cloudSprites.length) this.cloudSprites = makeCloudSprites();
    const plan = planFlight(Math.acos(clamp(dot(o, d), -1, 1)), this.frame.r);
    const fit = this.routeCam(o, d).zoom ?? 1;
    return new Promise((resolve) => {
      this.flight = {
        plan,
        o,
        d,
        pts: slerpPoints(o, d, 160),
        start: this.now,
        from: { ...this.cam },
        fromVec: [this.m[6], this.m[7], this.m[8]],
        zMid: Math.min(this.cam.zoom, plan.zAir, fit * 0.92),
        stage: "glide",
        clouds: [],
        puffs: [],
        resolve,
      };
      this.events.onFlightStage?.("glide");
    });
  }

  /** Nach dem Neuladen: Globus steht auf dem ausgelosten Flughafen, noch ohne Flug. */
  showTarget(dest: Destination) {
    this.cancelTweens();
    this.endFlight();
    const v = toVec(dest.lat, dest.lon);
    this.target = { d: dest, v, country: this.countryOf(dest, v) };
    this.mode = "locked";
    this.lockT = this.now - 30;
    this.hiT = this.now - 30;
    this.hiAlpha = 1;
    this.hiAlphaTarget = 1;
    this.route = null;
    Object.assign(this.cam, { lon: dest.lon, lat: dest.lat, roll: 0, zoom: LOCK_ZOOM, ox: 0, oy: 0 });
  }

  private endFlight() {
    const f = this.flight;
    if (!f) return;
    this.flight = null;
    f.resolve();
  }

  /** Zustand nach einem Neuladen: Route steht schon, keine Animation. */
  showRoute(origin: Destination, dest: Destination) {
    this.cancelTweens();
    this.setOrigin(origin);
    const o = toVec(origin.lat, origin.lon);
    const d = toVec(dest.lat, dest.lon);
    this.target = { d: dest, v: d, country: this.countryOf(dest, d) };
    this.mode = "route";
    this.lockT = this.now - 30;
    this.hiT = this.now - 30;
    this.hiAlpha = 1;
    this.hiAlphaTarget = 1;
    this.route = { o, d, pts: slerpPoints(o, d, 120), start: this.now - 30, dur: 1, done: true };
    Object.assign(this.cam, this.routeCam(o, d), { roll: 0 });
  }

  /** Zurück zum langsam drehenden Globus. */
  reset() {
    this.cancelTweens();
    this.endFlight();
    this.route?.resolve?.();
    this.route = null;
    this.hiAlphaTarget = 0;
    this.lockT = null;
    this.mode = "idle";
    this.events.onCity?.(null);
    const lon = this.cam.lon;
    void this.animate(1.4, [
      { key: "zoom", to: 1, ease: easeInOutCubic },
      { key: "lat", to: IDLE_CAM.lat, ease: easeInOutCubic },
      { key: "roll", to: IDLE_CAM.roll, ease: easeInOutCubic },
      { key: "ox", to: 0, ease: easeInOutCubic },
      { key: "oy", to: 0, ease: easeInOutCubic },
      { key: "lon", to: lon - 25, ease: easeInOutCubic },
    ]).then(() => {
      if (this.mode === "idle") this.target = null;
    });
  }

  /** Neue Position des Platzhalters übernehmen (Layoutwechsel). */
  relayout(animate = true) {
    const next = this.measureSlot();
    if (animate) {
      this.frameTween = { from: { ...this.frame }, to: next, start: this.now, dur: 0.9 };
    } else {
      this.frameTween = null;
      this.frame = next;
    }
    if (this.mode === "route" && this.route) {
      const cam = this.routeCam(this.route.o, this.route.d, next);
      if (animate) void this.animate(0.9, this.camTracks(cam, easeInOutCubic));
      else Object.assign(this.cam, cam);
    }
  }

  /* --------------------------- Animationen ------------------------------- */

  /** Animiert Kamera-Eigenschaften; `from` fehlt → Wert beim Start der Animation. */
  private animate(dur: number, tracks: Track[], delay = 0): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.push({ start: this.now + delay, dur, tracks, started: false, resolve });
    });
  }

  private cancelTweens() {
    for (const t of this.tweens) t.resolve?.();
    this.tweens = [];
  }

  private camTracks(cam: Partial<Cam>, ease: Ease): Track[] {
    return (Object.keys(cam) as Array<keyof Cam>).map((key) => {
      let to = cam[key]!;
      if (key === "lon" || key === "roll") {
        // Kürzester Weg statt einmal um die Welt.
        to = this.cam[key] + ((((to - this.cam[key]) % 360) + 540) % 360) - 180;
      }
      return { key, to, ease };
    });
  }

  private stepTweens() {
    const done: Tween[] = [];
    for (const tw of this.tweens) {
      if (this.now < tw.start) continue;
      if (!tw.started) {
        tw.started = true;
        // Später gestartete Animationen übernehmen die Eigenschaft.
        const keys = new Set(tw.tracks.map((t) => t.key));
        for (const other of this.tweens) {
          if (other !== tw && other.started) other.tracks = other.tracks.filter((t) => !keys.has(t.key));
        }
        for (const t of tw.tracks) if (t.from === undefined) t.from = this.cam[t.key];
      }
      const p = clamp((this.now - tw.start) / tw.dur, 0, 1);
      for (const t of tw.tracks) this.cam[t.key] = lerp(t.from!, t.to, t.ease(p));
      if (p >= 1) done.push(tw);
    }
    if (done.length) {
      this.tweens = this.tweens.filter((t) => !done.includes(t));
      for (const t of done) t.resolve?.();
    }
  }

  /* ----------------------------- Kamera ---------------------------------- */

  private measureSlot(): Frame {
    const s = this.stage.getBoundingClientRect();
    const r = this.slot.getBoundingClientRect();
    const w = Math.max(40, r.width);
    const h = Math.max(40, r.height);
    return {
      cx: r.left - s.left + w / 2,
      cy: r.top - s.top + h / 2,
      r: Math.min(w * 0.45, h * 0.47),
      w,
      h,
    };
  }

  /** Kamera, die die ganze Strecke samt Bogen in den Platzhalter einpasst. */
  private routeCam(o: V3, d: V3, frame: Frame = this.frame): Partial<Cam> {
    let mid: V3 = [o[0] + d[0], o[1] + d[1], o[2] + d[2]];
    if (Math.hypot(...mid) < 1e-3) mid = [o[1], -o[0], 0];
    const { lat, lon } = toLatLon(norm(mid));
    const m = matrix(lon, lat, 0);

    // Bogen in Einheiten des Kugelradius (Zoom 1, kein Versatz) vermessen.
    const pts = slerpPoints(o, d, 48);
    const flat = pts.map((p) => apply(m, p));
    const a = flat[0];
    const b = flat[flat.length - 1];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    flat.forEach((p, i) => {
      const t = i / (flat.length - 1);
      const [x, y] = arch(p[0], p[1], a, b, t, 1);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    });
    const bw = Math.max(maxX - minX, 0.002);
    const bh = Math.max(maxY - minY, 0.002);
    const zoom = clamp(Math.min((frame.w * 0.74) / (bw * frame.r), (frame.h * 0.6) / (bh * frame.r)), 0.92, 7);
    return { lon, lat, roll: 0, zoom, ox: -(minX + maxX) / 2, oy: (minY + maxY) / 2 };
  }

  private countryOf(dest: Destination, v: V3): number {
    if (!this.data) return -1;
    const named = highlightCountry[dest.code];
    if (named) {
      const i = this.data.countries.indexOf(named);
      if (i >= 0) return i + 1;
    }
    const { positions, info, count } = this.data;
    let best = -2;
    let country = -1;
    for (let i = 0; i < count; i += 1) {
      const d = positions[i * 3] * v[0] + positions[i * 3 + 1] * v[1] + positions[i * 3 + 2] * v[2];
      if (d > best) {
        best = d;
        country = info[i * 3];
      }
    }
    return best > Math.cos(1.2 * D2R) ? country : -1;
  }

  /* ----------------------------- Eingabe --------------------------------- */

  private onPointerDown = (e: PointerEvent) => {
    if (this.mode !== "idle" || this.drag) return;
    this.slot.setPointerCapture(e.pointerId);
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, samples: [[e.clientX, e.clientY, performance.now()]] };
    this.inertia = 0;
  };

  private onPointerMove = (e: PointerEvent) => {
    const drag = this.drag;
    if (!drag || drag.id !== e.pointerId || this.mode !== "idle") return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    this.cam.lon -= (dx / this.rz) * R2D;
    this.cam.lat = clamp(this.cam.lat + (dy / this.rz) * R2D, -60, 75);
    const now = performance.now();
    drag.samples.push([e.clientX, e.clientY, now]);
    while (drag.samples.length > 2 && now - drag.samples[0][2] > 90) drag.samples.shift();
  };

  private onPointerUp = (e: PointerEvent) => {
    const drag = this.drag;
    if (!drag || drag.id !== e.pointerId) return;
    this.drag = null;
    const first = drag.samples[0];
    const last = drag.samples[drag.samples.length - 1];
    const dt = Math.max(16, last[2] - first[2]) / 1000;
    const vx = (last[0] - first[0]) / dt;
    const vy = (last[1] - first[1]) / dt;
    if (this.mode !== "idle") return;
    if (Math.abs(vx) > 650 && Math.abs(vx) > Math.abs(vy) * 1.2) {
      this.events.onFling?.(vx > 0 ? -1 : 1);
    } else {
      this.inertia = -(vx / this.rz) * R2D;
    }
  };

  /* ----------------------------- Größe ----------------------------------- */

  private resize() {
    const rect = this.stage.getBoundingClientRect();
    this.w = Math.max(1, rect.width);
    this.h = Math.max(1, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [this.sky, this.dotsCanvas, this.fx]) {
      c.width = Math.round(this.w * this.dpr);
      c.height = Math.round(this.h * this.dpr);
    }
    this.relayout(false);
  }

  /* ------------------------------ WebGL ---------------------------------- */

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.gl = null;
    this.glState = null;
  };

  private onContextRestored = () => {
    this.initGl();
    this.uploadDots();
  };

  private initGl() {
    const gl = this.dotsCanvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) return;
    const dot = program(gl, DOT_VERT, DOT_FRAG);
    const fade = program(gl, FADE_VERT, FADE_FRAG);
    if (!dot || !fade) return;
    const quadBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const names = [
      "uM",
      "uCenter",
      "uView",
      "uRadius",
      "uLod",
      "uSize",
      "uLight",
      "uTime",
      "uIntro",
      "uIntroDir",
      "uHiCountry",
      "uHiT",
      "uHiAlpha",
      "uHiDir",
    ];
    this.gl = gl;
    this.glState = {
      dot,
      fade,
      posBuf: null,
      infoBuf: null,
      quadBuf,
      u: Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(dot, n)])),
      aPos: gl.getAttribLocation(dot, "aPos"),
      aInfo: gl.getAttribLocation(dot, "aInfo"),
      aXY: gl.getAttribLocation(fade, "aXY"),
      uK: gl.getUniformLocation(fade, "uK"),
    };
  }

  private uploadDots() {
    const gl = this.gl;
    const st = this.glState;
    if (!gl || !st || !this.data) return;
    st.posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, st.posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.positions, gl.STATIC_DRAW);
    st.infoBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, st.infoBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.info, gl.STATIC_DRAW);
  }

  /* ------------------------------ Schleife ------------------------------- */

  private tick = (ms: number) => {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this.tick);
    const t = ms / 1000;
    const dt = this.lastFrame ? clamp(t - this.lastFrame, 0, 0.05) : 1 / 60;
    this.lastFrame = t;
    this.now = t;
    this.update(dt);
    this.drawSky(dt);
    this.drawDots();
    this.drawFx();
  };

  private update(dt: number) {
    const idle = this.mode === "idle" && !this.drag;
    if (idle && !this.tweens.some((tw) => tw.started && tw.tracks.some((tr) => tr.key === "lon"))) {
      this.cam.lon -= (5 + this.inertia) * dt;
      this.inertia *= Math.exp(-dt * 1.6);
    }
    this.stepTweens();

    if (this.frameTween) {
      const ft = this.frameTween;
      const p = easeInOutCubic(clamp((this.now - ft.start) / ft.dur, 0, 1));
      this.frame = {
        cx: lerp(ft.from.cx, ft.to.cx, p),
        cy: lerp(ft.from.cy, ft.to.cy, p),
        r: lerp(ft.from.r, ft.to.r, p),
        w: lerp(ft.from.w, ft.to.w, p),
        h: lerp(ft.from.h, ft.to.h, p),
      };
      if (p >= 1) this.frameTween = null;
    }

    this.lastDt = dt;
    if (this.flight) this.updateFlight(this.flight);

    const dLon = this.cam.lon - this.prevLon;
    this.prevLon = this.cam.lon;
    if (Math.abs(dLon) > 1e-4) this.surfaceDir = dLon < 0 ? 1 : -1;
    const inst = dt > 0 ? Math.abs(dLon) / dt : 0;
    this.speed = lerp(this.speed, inst, 0.25);
    this.events.onSpeed?.(this.mode === "spin" ? clamp(this.speed / 650, 0, 1) : 0);

    // Glühen des Ziellandes ein-/ausblenden.
    this.hiAlpha = lerp(this.hiAlpha, this.hiAlphaTarget, 1 - Math.exp(-dt * 5));

    // Bildzentrum, Radius, Wackeln beim Einrasten.
    this.rz = this.frame.r * this.cam.zoom;
    let sx = 0;
    let sy = 0;
    if (this.shakeT >= 0) {
      const age = this.now - this.shakeT;
      if (age < 0.45) {
        const amp = 7 * (1 - age / 0.45) ** 2;
        sx = Math.sin(age * 90) * amp;
        sy = Math.cos(age * 73) * amp * 0.7;
      }
    }
    this.cx = this.frame.cx + this.cam.ox * this.rz + sx;
    this.cy = this.frame.cy + this.cam.oy * this.rz + sy;
    matrixInto(this.m, this.cam.lon, this.cam.lat, this.cam.roll);

    // Während des Auslaufens: Welches Ziel liegt unter dem Fadenkreuz?
    if (this.mode === "spin" && this.now - this.spinStart > 0.6 && this.speed < 190) {
      const f: V3 = [this.m[6], this.m[7], this.m[8]];
      let best = Math.cos(9 * D2R);
      let found: Place | null = null;
      for (const p of this.places) {
        if (p.d.originOnly) continue;
        const d = dot(f, p.v);
        if (d > best) {
          best = d;
          found = p;
        }
      }
      const code = found?.d.code ?? null;
      if (code && code !== this.lastCity) {
        this.lastCity = code;
        this.events.onCity?.(code);
        this.blips.push({ v: found!.v, t: this.now });
      }
    }
    this.blips = this.blips.filter((b) => this.now - b.t < 0.7);
  }

  /* ------------------------------- Flug ---------------------------------- */

  /** Kamera, Abschnitte und Meldungen des Flugs — vor dem Zeichnen. */
  private updateFlight(f: Flight) {
    const p = f.plan;
    const rel = this.now - f.start;
    const stage = stageAt(p, rel);

    if (stage !== f.stage) {
      f.stage = stage;
      this.events.onFlightStage?.(stage);
      if (stage === "rollout") this.touchdown(f);
      if (stage === "outro") {
        // Schlussbild: ganze Strecke, Stecknadel auf dem Zielflughafen.
        this.route = { o: f.o, d: f.d, pts: slerpPoints(f.o, f.d, 120), start: this.now - 30, dur: 1, done: true };
        this.lockT = this.now - 2;
        void this.animate(p.outro * 0.95, this.camTracks(this.routeCam(f.o, f.d), easeInOutCubic));
      }
    }
    if (rel >= p.tEnd) {
      this.mode = "route";
      this.endFlight();
      return;
    }

    let s = 0;
    if (stage === "glide") {
      // Vom ausgelosten Ziel zurück zum Heimatflughafen, unterwegs etwas
      // herauszoomen, damit die ganze Strecke einmal zu sehen ist.
      const e = easeInOutCubic(clamp(rel / p.glide, 0, 1));
      const { lat, lon } = toLatLon(slerpVec(f.fromVec, f.o, e));
      this.cam.lat = lat;
      this.cam.lon = lon;
      this.cam.zoom =
        e < 0.5
          ? geoLerp(f.from.zoom, f.zMid, smoothstep(0, 1, e * 2))
          : geoLerp(f.zMid, p.zAir, smoothstep(0, 1, (e - 0.5) * 2));
      this.cam.roll = lerpAngle(f.from.roll, this.headingAt(f, 0), e);
      this.cam.ox = lerp(f.from.ox, 0, e);
      this.cam.oy = lerp(f.from.oy, 0, e);
    } else if (stage !== "outro") {
      s = progressAt(p, rel);
      const { lat, lon } = toLatLon(slerpUnit(f.o, f.d, p.omega, s));
      this.cam.lat = lat;
      this.cam.lon = lon;
      this.cam.zoom = zoomAt(p, rel);
      this.cam.roll = this.headingAt(f, s);
      this.cam.ox = 0;
      // Beim Landen sitzt das Flugzeug etwas tiefer, damit es zum Ausrollen Platz hat.
      const land = smoothstep(p.tTouch - p.descent, p.tTouch - p.descent * 0.3, rel);
      this.cam.oy = (0.1 * this.frame.h * land) / (this.frame.r * this.cam.zoom);
    } else {
      s = 1;
    }

    const { speed, power } = dynamicsAt(p, rel);
    this.events.onFlight?.({ stage, progress: s, altitude: altitudeAt(p, rel), speed, power });
  }

  /** Kurs auf dem Großkreis, als Rollwinkel der Kamera: Das Flugzeug zeigt nach oben. */
  private headingAt(f: Flight, s: number): number {
    const om = f.plan.omega;
    const P = slerpUnit(f.o, f.d, om, s);
    const c0 = -Math.cos((1 - s) * om);
    const c1 = Math.cos(s * om);
    const T: V3 = [c0 * f.o[0] + c1 * f.d[0], c0 * f.o[1] + c1 * f.d[1], c0 * f.o[2] + c1 * f.d[2]];
    const { lat, lon } = toLatLon(P);
    const la = lat * D2R;
    const lo = lon * D2R;
    const e: V3 = [-Math.sin(lo), Math.cos(lo), 0];
    const n: V3 = [-Math.sin(la) * Math.cos(lo), -Math.sin(la) * Math.sin(lo), Math.cos(la)];
    return Math.atan2(dot(T, e), dot(T, n)) * R2D;
  }

  /** Reifenqualm an beiden Hauptfahrwerken. */
  private touchdown(f: Flight) {
    const S = this.planeSize();
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        f.puffs.push({
          x: side * S * 0.1 + (Math.random() - 0.5) * S * 0.04,
          y: S * 0.06 + i * S * 0.05,
          t: this.now + i * 0.06,
          r: S * (0.16 + Math.random() * 0.08),
        });
      }
    }
  }

  /** Länge des Flugzeugs am Boden in Pixeln. */
  private planeSize() {
    return clamp(Math.min(this.frame.w, this.frame.h) * 0.25, 64, 150);
  }

  /* ------------------------------ Projektion ----------------------------- */

  /** Bildschirmkoordinaten (CSS-px) und Tiefe eines Punkts auf/über der Kugel. */
  private project(v: V3, out: { x: number; y: number; z: number }) {
    const m = this.m;
    const x = m[0] * v[0] + m[1] * v[1] + m[2] * v[2];
    const y = m[3] * v[0] + m[4] * v[1] + m[5] * v[2];
    out.z = m[6] * v[0] + m[7] * v[1] + m[8] * v[2];
    out.x = this.cx + x * this.rz;
    out.y = this.cy - y * this.rz;
    return out;
  }

  /* ------------------------------ Himmel --------------------------------- */

  private drawSky(dt: number) {
    const ctx = this.skyCtx;
    const { w, h, dpr, cx, cy, rz } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Sterne: Parallaxe wie bei einer Kamera, die um den Globus kreist — sie
    // ziehen gegen die Oberfläche; beim schnellen Drehen werden sie zu Streifen.
    const dir = -this.surfaceDir;
    const perFrame = this.speed / 60;
    const streak = this.mode === "spin" ? clamp(this.speed / 650, 0, 1) : 0;
    const drift = dt * (this.mode === "spin" ? this.speed * 0.9 : 6) * dir;
    for (const s of this.stars) {
      s.x += (drift * s.z) / w;
      if (s.x > 1.02) s.x -= 1.04;
      if (s.x < -0.02) s.x += 1.04;
      const x = s.x * w;
      const y = s.y * h;
      const tw = 0.55 + 0.45 * Math.sin(this.now * s.sp + s.ph);
      const a = (0.25 + 0.75 * s.z) * tw;
      if (streak > 0.08) {
        const len = 2 + perFrame * s.z * 3 * streak;
        ctx.strokeStyle = `rgb(${CREAM} / ${a * 0.8})`;
        ctx.lineWidth = s.r * 1.4;
        ctx.beginPath();
        ctx.moveTo(x - len * dir, y);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgb(${CREAM} / ${a})`;
        ctx.fillRect(x - s.r, y - s.r, s.r * 2, s.r * 2);
      }
    }
    this.drawShootingStar(ctx, dt);

    // Atmosphäre
    const glow = ctx.createRadialGradient(cx, cy, rz * 0.92, cx, cy, rz * 1.32);
    glow.addColorStop(0, `rgb(${MINT} / 0.32)`);
    glow.addColorStop(0.3, `rgb(${MINT} / 0.12)`);
    glow.addColorStop(1, `rgb(${MINT} / 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, rz * 1.32, 0, TAU);
    ctx.fill();

    // Ozean mit Licht von links oben
    const ocean = ctx.createRadialGradient(cx - rz * 0.38, cy - rz * 0.42, rz * 0.04, cx, cy, rz * 1.04);
    ocean.addColorStop(0, "#1f4d39");
    ocean.addColorStop(0.5, "#0f2b1f");
    ocean.addColorStop(1, "#040c08");
    ctx.fillStyle = ocean;
    ctx.beginPath();
    ctx.arc(cx, cy, rz, 0, TAU);
    ctx.fill();

    this.drawGraticule(ctx);

    // Randlicht (Fresnel)
    const rim = ctx.createRadialGradient(cx, cy, rz * 0.7, cx, cy, rz);
    rim.addColorStop(0, `rgb(${MINT} / 0)`);
    rim.addColorStop(0.85, `rgb(${MINT} / 0.06)`);
    rim.addColorStop(1, `rgb(${MINT} / 0.28)`);
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(cx, cy, rz, 0, TAU);
    ctx.fill();

    if (!this.glState && this.data) this.drawDots2d(ctx);
  }

  private drawShootingStar(ctx: CanvasRenderingContext2D, dt: number) {
    if (this.mode !== "idle") {
      this.shooting = null;
      return;
    }
    this.nextShooting -= dt;
    if (!this.shooting && this.nextShooting <= 0) {
      this.nextShooting = 7 + Math.random() * 9;
      const fromLeft = Math.random() < 0.5;
      this.shooting = {
        x: (fromLeft ? 0.1 : 0.6) * this.w + Math.random() * this.w * 0.3,
        y: Math.random() * this.h * 0.35,
        vx: (fromLeft ? 1 : -1) * (520 + Math.random() * 240),
        vy: 170 + Math.random() * 120,
        t: this.now,
      };
    }
    const s = this.shooting;
    if (!s) return;
    const age = this.now - s.t;
    if (age > 0.9) {
      this.shooting = null;
      return;
    }
    const x = s.x + s.vx * age;
    const y = s.y + s.vy * age;
    const a = Math.sin((age / 0.9) * Math.PI) * 0.8;
    const grad = ctx.createLinearGradient(x, y, x - s.vx * 0.16, y - s.vy * 0.16);
    grad.addColorStop(0, `rgb(${CREAM} / ${a})`);
    grad.addColorStop(1, `rgb(${CREAM} / 0)`);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - s.vx * 0.16, y - s.vy * 0.16);
    ctx.stroke();
  }

  private drawGraticule(ctx: CanvasRenderingContext2D) {
    const p = { x: 0, y: 0, z: 0 };
    ctx.strokeStyle = `rgb(${MINT} / 0.075)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    const line = (pts: V3[]) => {
      let pen = false;
      for (const v of pts) {
        this.project(v, p);
        if (p.z > 0) {
          if (pen) ctx.lineTo(p.x, p.y);
          else ctx.moveTo(p.x, p.y);
          pen = true;
        } else pen = false;
      }
    };
    for (let lon = -180; lon < 180; lon += 20) line(GRATICULE.meridian(lon));
    for (let lat = -60; lat <= 60; lat += 20) line(GRATICULE.parallel(lat));
    ctx.stroke();
  }

  /** Notlösung ohne WebGL: gröbere Punkte direkt auf die sky-Ebene. */
  private drawDots2d(ctx: CanvasRenderingContext2D) {
    const data = this.data!;
    const { positions, info, count } = data;
    const m = this.m;
    const spacing = this.rz * D2R;
    const maxLod = spacing > 2.6 ? 1 : 0;
    const size = Math.max(1, (maxLod ? spacing : spacing * 2) * 0.55);
    const hot = this.target && this.hiAlpha > 0.05 ? this.target.country : -1;
    for (let pass = 0; pass < 2; pass += 1) {
      ctx.fillStyle = pass ? `rgb(${AMBER})` : `rgb(${CREAM} / 0.78)`;
      ctx.beginPath();
      for (let i = 0; i < count; i += 1) {
        if (info[i * 3 + 1] > maxLod) continue;
        if ((info[i * 3] === hot) !== (pass === 1)) continue;
        const x = positions[i * 3];
        const y = positions[i * 3 + 1];
        const z = positions[i * 3 + 2];
        const vz = m[6] * x + m[7] * y + m[8] * z;
        if (vz <= 0) continue;
        const vx = m[0] * x + m[1] * y + m[2] * z;
        const vy = m[3] * x + m[4] * y + m[5] * z;
        const s = size * (0.55 + 0.45 * Math.min(1, vz * 2));
        ctx.rect(this.cx + vx * this.rz - s / 2, this.cy - vy * this.rz - s / 2, s, s);
      }
      ctx.fill();
    }
  }

  /* ------------------------------ Punkte --------------------------------- */

  private drawDots() {
    const gl = this.gl;
    const st = this.glState;
    if (!gl || !st) return;
    const W = this.dotsCanvas.width;
    const H = this.dotsCanvas.height;
    gl.viewport(0, 0, W, H);
    gl.enable(gl.BLEND);

    // Nachleuchten beim schnellen Drehen: altes Bild nur teilweise löschen.
    const blur = this.mode === "spin" ? clamp((this.speed - 140) / 520, 0, 1) : 0;
    if (blur > 0) {
      gl.useProgram(st.fade);
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(st.uK, lerp(1, 0.34, blur));
      gl.bindBuffer(gl.ARRAY_BUFFER, st.quadBuf);
      gl.enableVertexAttribArray(st.aXY);
      gl.vertexAttribPointer(st.aXY, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disableVertexAttribArray(st.aXY);
    } else {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    if (!this.data || !st.posBuf || !st.infoBuf) return;

    const dpr = this.dpr;
    const rdev = this.rz * dpr;
    const s0 = rdev * 2 * D2R;
    const s1 = rdev * D2R;
    const s2 = rdev * 0.5 * D2R;
    const a1 = smooth(2.2 * dpr, 3.0 * dpr, s1);
    const a2 = smooth(2.2 * dpr, 3.0 * dpr, s2);
    const spacing = lerp(lerp(s0, s1, a1), s2, a2);
    const size = Math.min(spacing * 0.64, 5.5 * dpr);

    const m = this.m;
    const col = this.mCol;
    col[0] = m[0];
    col[1] = m[3];
    col[2] = m[6];
    col[3] = m[1];
    col[4] = m[4];
    col[5] = m[7];
    col[6] = m[2];
    col[7] = m[5];
    col[8] = m[8];

    const u = st.u;
    gl.useProgram(st.dot);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix3fv(u.uM, false, col);
    gl.uniform2f(u.uCenter, this.cx * dpr, this.cy * dpr);
    gl.uniform2f(u.uView, W, H);
    gl.uniform1f(u.uRadius, rdev);
    gl.uniform3f(u.uLod, 1, a1, a2);
    gl.uniform1f(u.uSize, size);
    gl.uniform3f(u.uLight, -0.42, 0.52, 0.74);
    gl.uniform1f(u.uTime, this.now);
    gl.uniform1f(u.uIntro, this.introT < 0 ? 0 : this.now - this.introT);
    const introDir = this.origin?.v ?? [m[6], m[7], m[8]];
    gl.uniform3f(u.uIntroDir, introDir[0], introDir[1], introDir[2]);
    const target = this.target;
    gl.uniform1f(u.uHiCountry, target ? target.country : -9);
    gl.uniform1f(u.uHiT, target && this.hiT !== null ? this.now - this.hiT : -1);
    gl.uniform1f(u.uHiAlpha, this.hiAlpha);
    const hd = target?.v ?? [0, 0, 1];
    gl.uniform3f(u.uHiDir, hd[0], hd[1], hd[2]);

    gl.bindBuffer(gl.ARRAY_BUFFER, st.posBuf);
    gl.enableVertexAttribArray(st.aPos);
    gl.vertexAttribPointer(st.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, st.infoBuf);
    gl.enableVertexAttribArray(st.aInfo);
    gl.vertexAttribPointer(st.aInfo, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, this.data.count);
    gl.disableVertexAttribArray(st.aPos);
    gl.disableVertexAttribArray(st.aInfo);
  }

  /* ------------------------------ Effekte -------------------------------- */

  private drawFx() {
    const ctx = this.fxCtx;
    const { w, h, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const p = { x: 0, y: 0, z: 0 };

    if (this.flight) {
      this.drawFlight(ctx, this.flight);
      return;
    }

    // Flughäfen als feine Lichter (nicht während der Route — da zählt nur die Strecke).
    if (this.mode !== "route" && this.mode !== "locked") {
      const spin = this.mode === "spin" ? clamp(this.speed / 400, 0, 1) : 0;
      ctx.fillStyle = `rgb(${AMBER} / ${0.5 - spin * 0.3})`;
      ctx.beginPath();
      for (const pl of this.places) {
        if (pl.d.originOnly) continue;
        this.project(pl.v, p);
        if (p.z < 0.08) continue;
        const r = 1.1 + p.z * 0.6;
        ctx.moveTo(p.x + r, p.y);
        ctx.arc(p.x, p.y, r, 0, TAU);
      }
      ctx.fill();
    }

    for (const b of this.blips) {
      this.project(b.v, p);
      if (p.z <= 0) continue;
      const age = (this.now - b.t) / 0.7;
      ctx.strokeStyle = `rgb(${AMBER} / ${(1 - age) * 0.9})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 + age * 16, 0, TAU);
      ctx.stroke();
    }

    this.drawOrigin(ctx, p);
    if (this.route) this.drawRoute(ctx);
    if (this.mode === "spin" || (this.mode === "locked" && this.lockT !== null && this.now - this.lockT < 0.6)) this.drawReticle(ctx);
    if (this.target && this.lockT !== null && this.hiAlphaTarget > 0) this.drawTarget(ctx, p, this.lockT);
  }

  private drawFlight(ctx: CanvasRenderingContext2D, f: Flight) {
    const p = f.plan;
    const rel = this.now - f.start;
    const a = altitudeAt(p, rel);
    const s = progressAt(p, rel);
    const P0 = this.planeSize();
    const tmp = { x: 0, y: 0, z: 0 };
    // Bodengeschwindigkeit im Bild (px/s) — während des Flugs konstant.
    const vS = (p.omega * this.frame.r) / (p.f1 * p.flight);
    // Startlauf: so lang, dass er im Bild beginnt (iPhone quer hat wenig Höhe)
    const L1 = Math.min(2.3 * P0, this.frame.h * 0.4);
    const vLift = (2 * L1) / p.roll;
    const vTouch = 1.5 * P0;
    const rollDist = (vTouch * p.rollout) / 2;
    const fadeOut = 1 - smoothstep(p.tOutro, p.tOutro + 0.7, rel);
    const fadeIn = smoothstep(p.tOutro + 0.3, p.tEnd, rel);

    // 1) Strecke auf dem Globus: gestrichelt die ganze, golden die geflogene
    this.drawTrack(ctx, f, rel < p.tRoll ? 0 : s, fadeOut);

    // 2) Globus abdunkeln, solange das Flugzeug am Boden ist
    const env = smoothstep(p.glide - 0.7, p.glide, rel) * fadeOut;
    const ground = 1 - smoothstep(0, 0.75, a);
    const dim = 0.84 * ground * env;
    if (dim > 0.01) {
      ctx.fillStyle = `rgb(3 8 6 / ${dim})`;
      ctx.fillRect(0, 0, this.w, this.h);
    }

    // 3) Flughafen-Nahaufnahme, hängt am Flughafen und schrumpft beim Steigen
    const sceneScale = (this.cam.zoom / p.zAir) * lerp(1, 0.22, a);
    const sceneAlpha = env * (1 - smoothstep(0.2, 0.8, a));
    const takeoff = rel < p.tLift + p.climb;
    if (sceneAlpha > 0.01) {
      const geom: RunwayGeom = takeoff
        ? { top: -1.7 * P0, threshold: L1 + 0.3 * P0, width: 0.8 * P0, approach: 1.4 * P0 }
        : { top: -(rollDist + 1.5 * P0), threshold: 0.6 * P0, width: 0.8 * P0, approach: 2.6 * P0 };
      this.project(takeoff ? f.o : f.d, tmp);
      drawAirport(ctx, tmp.x, tmp.y, sceneScale, sceneAlpha, geom, P0, this.now);
      if (!takeoff && f.puffs.length) drawPuffs(ctx, tmp.x, tmp.y, sceneScale, f.puffs, this.now);
    }

    // 4) Position des Flugzeugs im Bild
    let py = this.cy;
    if (rel < p.tLift) {
      const u = clamp((rel - p.tRoll) / p.roll, 0, 1);
      py = this.cy + L1 * (1 - u * u);
    } else if (rel < p.tTouch) {
      // Übergänge Bahn ↔ Luft ohne Ruck: kurz vor- bzw. nachlaufen lassen.
      const up = rel - p.tLift;
      const down = p.tTouch - rel;
      py = this.cy - (vLift - vS) * up * Math.exp(-up / 0.5) + (vTouch - vS) * down * Math.exp(-down / 0.5);
    } else {
      const w = Math.min(rel - p.tTouch, p.rollout);
      py = this.cy - (vTouch * w - (vTouch * w * w) / (2 * p.rollout));
    }
    const px = this.cx;
    const S = P0 * (1 + 0.5 * a);
    const planeAlpha = smoothstep(p.tRoll - 0.7, p.tRoll - 0.1, rel) * fadeOut;
    const yaw = Math.sin(this.now * 0.8) * 0.035 * a;
    const shake = f.stage === "roll" || f.stage === "rollout" ? Math.sin(this.now * 70) * 0.5 : 0;

    // 5) Schatten am Boden, Wolken darunter, Kondensstreifen, Flugzeug, Wolken darüber
    drawPlaneShadow(ctx, px + a * 0.55 * P0, py + a * 0.85 * P0, P0 * (1 - 0.15 * a), 0.42 * (1 - 0.8 * a) * planeAlpha);
    this.updateClouds(f, a, vS);
    this.drawClouds(ctx, f, 0, a * fadeOut);
    drawContrails(ctx, px, py, S, smoothstep(0.45, 0.9, a) * fadeOut, yaw);
    const landingLights =
      f.stage === "roll" || f.stage === "climb" || f.stage === "descent" || f.stage === "rollout" ? 1 - a : 0;
    drawAirliner(ctx, px + shake, py, S, { alpha: planeAlpha, yaw, now: this.now, landingLights, dpr: this.dpr });
    this.drawClouds(ctx, f, 1, a * fadeOut);

    // 6) Schlussbild einblenden
    if (fadeIn > 0.01) {
      ctx.save();
      ctx.globalAlpha = fadeIn;
      if (this.route) this.drawRoute(ctx);
      if (this.target && this.lockT !== null) this.drawTarget(ctx, tmp, this.lockT);
      ctx.restore();
    }
  }

  /** Großkreis der Strecke ohne Bogen — darauf fliegt das Flugzeug. */
  private drawTrack(ctx: CanvasRenderingContext2D, f: Flight, s: number, alpha: number) {
    if (alpha <= 0.01) return;
    const p = { x: 0, y: 0, z: 0 };
    const n = f.pts.length;
    const pts = f.pts.map((v) => {
      this.project(v, p);
      return [p.x, p.y, p.z > 0] as const;
    });
    const stroke = (from: number, to: number) => {
      ctx.beginPath();
      let pen = false;
      const last = Math.min(n - 1, Math.ceil(to * (n - 1)));
      for (let i = Math.floor(from * (n - 1)); i <= last; i += 1) {
        const [x, y, vis] = pts[i];
        if (!vis) {
          pen = false;
          continue;
        }
        if (pen) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
        pen = true;
      }
      ctx.stroke();
    };
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.lineCap = "round";
    ctx.setLineDash([3, 8]);
    ctx.strokeStyle = `rgb(${CREAM} / 0.5)`;
    ctx.lineWidth = 1.6;
    stroke(s, 1);
    ctx.setLineDash([]);
    if (s > 0) {
      ctx.strokeStyle = `rgb(${AMBER} / 0.25)`;
      ctx.lineWidth = 6;
      stroke(0, s);
      ctx.strokeStyle = "rgb(255 214 140)";
      ctx.lineWidth = 2;
      stroke(0, s);
    }
    ctx.restore();
  }

  private updateClouds(f: Flight, a: number, vS: number) {
    if (a <= 0.01 && !f.clouds.length) return;
    if (!f.clouds.length) {
      // Beim ersten Abheben einmal übers ganze Bild verteilen.
      for (let i = 0; i < 13; i += 1) f.clouds.push(spawnCloud(this.w, this.h, 0, true));
      for (let i = 0; i < 3; i += 1) f.clouds.push(spawnCloud(this.w, this.h, 1, true));
    }
    const dt = this.lastDt;
    for (let i = 0; i < f.clouds.length; i += 1) {
      const c = f.clouds[i];
      c.y += (c.layer ? vS * 2.4 + 150 : vS * 1.35 + 55) * dt;
      c.x += c.drift * dt;
      if (c.y - c.size * 0.5 > this.h) f.clouds[i] = spawnCloud(this.w, this.h, c.layer, false);
    }
  }

  private drawClouds(ctx: CanvasRenderingContext2D, f: Flight, layer: 0 | 1, alpha: number) {
    if (alpha <= 0.01 || !this.cloudSprites.length) return;
    ctx.save();
    for (const c of f.clouds) {
      if (c.layer !== layer) continue;
      ctx.globalAlpha = alpha * (layer ? 0.32 : 0.75);
      const sprite = this.cloudSprites[c.sprite];
      ctx.drawImage(sprite, c.x - c.size / 2, c.y - c.size * 0.31, c.size, c.size * 0.62);
    }
    ctx.restore();
  }

  private drawOrigin(ctx: CanvasRenderingContext2D, p: { x: number; y: number; z: number }) {
    if (!this.origin) return;
    this.project(this.origin.v, p);
    if (p.z < 0.05) return;
    const a = smooth(0.05, 0.25, p.z) * (this.mode === "spin" ? 0.6 : 1);
    const pulse = (this.now % 2.4) / 2.4;
    ctx.strokeStyle = `rgb(${MINT} / ${a * (1 - pulse) * 0.9})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4 + pulse * 18, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = `rgb(${CREAM} / ${a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgb(6 14 10 / ${a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.5, 0, TAU);
    ctx.fill();
    if (this.mode === "spin") return;
    // Schild auf die vom Ziel abgewandte Seite, sonst überlappen sich bei
    // Kurzstrecken die beiden Schilder.
    let lx = p.x;
    let ly = p.y + 20;
    if (this.target && this.mode !== "idle") {
      const q = this.project(this.target.v, { x: 0, y: 0, z: 0 });
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const len = Math.hypot(dx, dy);
      if (len > 1) {
        lx = p.x - (dx / len) * 30;
        ly = p.y - (dy / len) * 20;
      }
    }
    this.label(ctx, this.origin.d.code, lx, ly, a, false);
  }

  private drawReticle(ctx: CanvasRenderingContext2D) {
    const x = this.frame.cx + this.cam.ox * this.rz;
    const y = this.frame.cy + this.cam.oy * this.rz;
    const lockAge = this.mode === "locked" && this.lockT !== null ? (this.now - this.lockT) / 0.6 : -1;
    const intro = clamp((this.now - this.spinStart) / 0.5, 0, 1);
    const r = lockAge >= 0 ? lerp(30, 12, easeOutCubic(lockAge)) : 30;
    const a = lockAge >= 0 ? 1 - lockAge : intro * 0.85;
    const color = lockAge >= 0 ? AMBER : CREAM;
    const rot = this.now * (lockAge >= 0 ? 0 : 1.4);
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = `rgb(${color} / ${a})`;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i += 1) {
      const start = rot + (i * Math.PI) / 2 + 0.28;
      ctx.beginPath();
      ctx.arc(0, 0, r, start, start + Math.PI / 2 - 0.56);
      ctx.stroke();
    }
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 4; i += 1) {
      const ang = (i * Math.PI) / 2;
      ctx.moveTo(Math.cos(ang) * (r + 4), Math.sin(ang) * (r + 4));
      ctx.lineTo(Math.cos(ang) * (r + 11), Math.sin(ang) * (r + 11));
    }
    ctx.stroke();
    ctx.fillStyle = `rgb(${color} / ${a})`;
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  private drawTarget(ctx: CanvasRenderingContext2D, p: { x: number; y: number; z: number }, lockT: number) {
    const target = this.target!;
    this.project(target.v, p);
    if (p.z < 0.02) return;
    const age = this.now - lockT;
    const vis = smooth(0.02, 0.2, p.z);
    const { x, y } = p;

    // Lichtstrahl von oben
    if (age < 1.9) {
      const a = (1 - age / 1.9) ** 1.6 * vis;
      const H = Math.max(160, this.frame.h * 0.7);
      const grow = easeOutCubic(clamp(age / 0.2, 0, 1));
      const top = y - H;
      const grad = ctx.createLinearGradient(x, top, x, y);
      grad.addColorStop(0, `rgb(${AMBER} / 0)`);
      grad.addColorStop(1, `rgb(${AMBER} / ${a})`);
      ctx.fillStyle = grad;
      const wide = 14 * (1 - age / 1.9) + 3;
      ctx.fillRect(x - wide / 2, top, wide, H * grow);
      ctx.fillStyle = `rgb(255 244 220 / ${a})`;
      ctx.fillRect(x - 1, top + H * (1 - grow), 2, H * grow);
    }

    // Stoßwelle über die Kugeloberfläche (deckungsgleich mit der Welle im Shader)
    if (age < 1.7) {
      const ring = circleOnSphere(target.v, age * 1.25, 72);
      ctx.strokeStyle = `rgb(255 236 200 / ${(1 - age / 1.7) * 0.75})`;
      ctx.lineWidth = 2;
      this.polyline(ctx, ring);
    }

    // Pulsierende Ringe
    for (let i = 0; i < 3; i += 1) {
      const ph = ((this.now - lockT) / 2.1 + i / 3) % 1;
      const ang = (6 + ph * 46) / this.rz;
      ctx.strokeStyle = `rgb(${AMBER} / ${(1 - ph) ** 2 * 0.8 * vis * clamp(age / 0.4, 0, 1)})`;
      ctx.lineWidth = 1.5;
      this.polyline(ctx, circleOnSphere(target.v, ang, 40));
    }

    // Stecknadel fällt hinein
    const drop = clamp((age - 0.1) / 0.55, 0, 1);
    if (drop <= 0) return;
    const fall = (1 - easeOutBounce(drop)) * 70;
    const size = clamp(this.rz * 0.09, 22, 34);
    ctx.fillStyle = `rgb(0 0 0 / ${0.35 * drop * vis})`;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, size * 0.26 * (0.5 + drop * 0.5), size * 0.09, 0, 0, TAU);
    ctx.fill();
    drawPin(ctx, x, y - fall, size, vis * Math.min(1, drop * 3));
    if (this.mode === "route" || age > 0.9) {
      this.label(ctx, target.d.code, x, y - size - fall - 14, vis * clamp((age - 0.6) / 0.4, 0, 1), true);
    }
  }

  private drawRoute(ctx: CanvasRenderingContext2D) {
    const route = this.route!;
    const n = route.pts.length;
    const p = { x: 0, y: 0, z: 0 };
    const flat: Array<[number, number, boolean]> = [];
    for (const v of route.pts) {
      this.project(v, p);
      flat.push([p.x, p.y, p.z > -0.01]);
    }
    const a = [flat[0][0], flat[0][1]];
    const b = [flat[n - 1][0], flat[n - 1][1]];
    const pts = flat.map(([x, y, vis], i) => {
      const [ax, ay] = arch(x, y, a, b, i / (n - 1), this.rz, true);
      return [ax, ay, vis] as [number, number, boolean];
    });

    const age = this.now - route.start;
    const guide = route.done ? 1 : clamp((age + 0.7) / 0.6, 0, 1);
    const prog = route.done ? 1 : easeInOutSine(clamp(age / route.dur, 0, 1));

    const strokeUpTo = (upto: number) => {
      ctx.beginPath();
      let pen = false;
      const last = Math.min(n - 1, Math.floor(upto * (n - 1)));
      for (let i = 0; i <= last; i += 1) {
        const [x, y, vis] = pts[i];
        if (!vis) {
          pen = false;
          continue;
        }
        if (pen) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
        pen = true;
      }
      const f = upto * (n - 1) - last;
      if (pen && f > 0 && last + 1 < n && pts[last + 1][2]) {
        const [x0, y0] = pts[last];
        const [x1, y1] = pts[last + 1];
        ctx.lineTo(lerp(x0, x1, f), lerp(y0, y1, f));
      }
      ctx.stroke();
    };

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // Gestrichelte Vorschau
    ctx.setLineDash([2, 7]);
    ctx.strokeStyle = `rgb(${CREAM} / ${0.45 * (route.done ? 0.6 : 1)})`;
    ctx.lineWidth = 1.5;
    strokeUpTo(guide);
    ctx.setLineDash([]);

    if (prog > 0) {
      for (const [width, alpha] of [
        [9, 0.08],
        [4.5, 0.22],
        [2, 1],
      ] as const) {
        ctx.strokeStyle = width === 2 ? "rgb(255 214 140)" : `rgb(${AMBER} / ${alpha})`;
        ctx.lineWidth = width;
        strokeUpTo(prog);
      }
    }

    // Lichtpunkt, der nach der Landung immer wieder die Strecke entlangläuft
    if (route.done) {
      const ph = (this.now % 3) / 3;
      const i = Math.floor(ph * (n - 1));
      const [x, y, vis] = pts[i];
      if (vis) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
        g.addColorStop(0, "rgb(255 244 220 / 0.95)");
        g.addColorStop(1, "rgb(255 244 220 / 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, TAU);
        ctx.fill();
      }
    }

  }

  private label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, alpha: number, hot: boolean) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = '800 12px ui-rounded, "SF Pro Rounded", -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = hot ? `rgb(${AMBER})` : "rgb(8 18 13 / 0.82)";
    roundRect(ctx, x - w / 2, y - 10, w, 20, 10);
    ctx.fill();
    if (!hot) {
      ctx.strokeStyle = `rgb(${MINT} / 0.45)`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = hot ? "#1a1205" : `rgb(${CREAM})`;
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  private polyline(ctx: CanvasRenderingContext2D, pts: V3[]) {
    const p = { x: 0, y: 0, z: 0 };
    ctx.beginPath();
    let pen = false;
    for (const v of pts) {
      this.project(v, p);
      if (p.z > 0) {
        if (pen) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
        pen = true;
      } else pen = false;
    }
    ctx.stroke();
  }
}

/* -------------------------------------------------------------------------- */
/* Hilfen                                                                     */
/* -------------------------------------------------------------------------- */

function buildDots(json: GlobeData): DotBuffers {
  const { step, rows, extra, countries } = json;
  let count = extra.length / 3;
  for (const r of rows) for (let k = 2; k < r.length; k += 3) count += r[k];
  const positions = new Float32Array(count * 3);
  const info = new Float32Array(count * 3);
  let n = 0;
  const push = (lat: number, lon: number, country: number, lod: number) => {
    const v = toVec(lat, lon);
    positions.set(v, n * 3);
    info[n * 3] = country;
    info[n * 3 + 1] = lod;
    info[n * 3 + 2] = Math.random();
    n += 1;
  };
  rows.forEach((r, i) => {
    const lat = 90 - step / 2 - i * step;
    const cols = r[0];
    for (let k = 1; k < r.length; k += 3) {
      for (let j = r[k]; j < r[k] + r[k + 1]; j += 1) {
        // Detailstufen: jeder 4. Kreis/Punkt (2°), jeder 2. (1°), alle (0,5°)
        const lod = i % 4 === 0 && j % 4 === 0 ? 0 : i % 2 === 0 && j % 2 === 0 ? 1 : 2;
        push(lat, -180 + ((j + 0.5) * 360) / cols, r[k + 2], lod);
      }
    }
  });
  for (let k = 0; k < extra.length; k += 3) push(extra[k], extra[k + 1], extra[k + 2], 0);
  return { count: n, positions, info, countries };
}

function matrix(lon: number, lat: number, roll: number): Float32Array {
  const m = new Float32Array(9);
  matrixInto(m, lon, lat, roll);
  return m;
}

/** Zeilen: Bild-x, Bild-y, Blickrichtung (z zeigt zum Betrachter). */
function matrixInto(m: Float32Array, lonDeg: number, latDeg: number, rollDeg: number) {
  const lo = lonDeg * D2R;
  const la = latDeg * D2R;
  const ro = rollDeg * D2R;
  const cl = Math.cos(lo);
  const sl = Math.sin(lo);
  const ca = Math.cos(la);
  const sa = Math.sin(la);
  const cr = Math.cos(ro);
  const sr = Math.sin(ro);
  const e0 = -sl;
  const e1 = cl;
  const n0 = -sa * cl;
  const n1 = -sa * sl;
  const n2 = ca;
  m[0] = e0 * cr - n0 * sr;
  m[1] = e1 * cr - n1 * sr;
  m[2] = -n2 * sr;
  m[3] = e0 * sr + n0 * cr;
  m[4] = e1 * sr + n1 * cr;
  m[5] = n2 * cr;
  m[6] = ca * cl;
  m[7] = ca * sl;
  m[8] = sa;
}

function apply(m: Float32Array, v: V3): V3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

/**
 * Hebt einen Punkt der Strecke zu einem Bogen an — im Bild senkrecht zur
 * Sehne, immer nach oben. Ein echter Höhenversatz wäre in der Draufsicht
 * unsichtbar. `screen`: Koordinaten sind Pixel (y nach unten), sonst
 * Kugeleinheiten (y nach oben).
 */
function arch(
  x: number,
  y: number,
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  t: number,
  scale: number,
  screen = false,
): [number, number] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return [x, y];
  let px = -dy / len;
  let py = dx / len;
  // „Oben“: im Bild negatives y, in Kugeleinheiten positives y.
  if (screen ? py > 0 : py < 0) {
    px = -px;
    py = -py;
  }
  const height = Math.sin(Math.PI * t) * Math.min(len * 0.24, 0.42 * scale);
  return [x + px * height, y + py * height];
}

/** Punkt auf dem Großkreis von o nach d (Winkel om), s ∈ [0, 1]. */
function slerpUnit(o: V3, d: V3, om: number, s: number): V3 {
  const so = Math.sin(om);
  if (so < 1e-6) return o;
  const k0 = Math.sin((1 - s) * om) / so;
  const k1 = Math.sin(s * om) / so;
  return [o[0] * k0 + d[0] * k1, o[1] * k0 + d[1] * k1, o[2] * k0 + d[2] * k1];
}

function slerpVec(a: V3, b: V3, t: number): V3 {
  return slerpUnit(a, b, Math.acos(clamp(dot(a, b), -1, 1)), t);
}

/** Zoom gleichmäßig wirken lassen: logarithmisch überblenden. */
const geoLerp = (a: number, b: number, t: number) => Math.exp(lerp(Math.log(a), Math.log(b), t));

/** Winkel (Grad) auf dem kürzesten Weg überblenden. */
const lerpAngle = (a: number, b: number, t: number) => a + (((((b - a) % 360) + 540) % 360) - 180) * t;

function slerpPoints(a: V3, b: V3, n: number): V3[] {
  const omega = Math.acos(clamp(dot(a, b), -1, 1));
  const out: V3[] = [];
  if (omega < 1e-6) return Array.from({ length: n }, () => a);
  const s = Math.sin(omega);
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1);
    const k0 = Math.sin((1 - t) * omega) / s;
    const k1 = Math.sin(t * omega) / s;
    out.push([a[0] * k0 + b[0] * k1, a[1] * k0 + b[1] * k1, a[2] * k0 + b[2] * k1]);
  }
  return out;
}

/** Kreis mit Winkelradius `ang` (rad) um `c` auf der Kugeloberfläche. */
function circleOnSphere(c: V3, ang: number, n: number): V3[] {
  let t1: V3 = Math.abs(c[2]) > 0.95 ? [1, 0, 0] : [-c[1], c[0], 0];
  t1 = norm(t1);
  const t2: V3 = [c[1] * t1[2] - c[2] * t1[1], c[2] * t1[0] - c[0] * t1[2], c[0] * t1[1] - c[1] * t1[0]];
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const out: V3[] = [];
  for (let i = 0; i <= n; i += 1) {
    const th = (i / n) * TAU;
    const ct = Math.cos(th) * sa;
    const st = Math.sin(th) * sa;
    out.push([c[0] * ca + t1[0] * ct + t2[0] * st, c[1] * ca + t1[1] * ct + t2[1] * st, c[2] * ca + t1[2] * ct + t2[2] * st]);
  }
  return out;
}

const GRATICULE = (() => {
  const cache = new Map<string, V3[]>();
  return {
    meridian(lon: number) {
      const key = `m${lon}`;
      if (!cache.has(key)) cache.set(key, Array.from({ length: 61 }, (_, i) => toVec(-90 + i * 3, lon)));
      return cache.get(key)!;
    },
    parallel(lat: number) {
      const key = `p${lat}`;
      if (!cache.has(key)) cache.set(key, Array.from({ length: 121 }, (_, i) => toVec(lat, -180 + i * 3)));
      return cache.get(key)!;
    },
  };
})();

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPin(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, alpha: number) {
  const r = size * 0.34;
  const cy = y - size + r;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.shadowColor = `rgb(${AMBER} / 0.8)`;
  ctx.shadowBlur = 18;
  ctx.fillStyle = `rgb(${AMBER})`;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - r * 0.3, y - size * 0.3, x - r, cy + r * 0.7, x - r, cy);
  ctx.arc(x, cy, r, Math.PI, 0);
  ctx.bezierCurveTo(x + r, cy + r * 0.7, x + r * 0.3, y - size * 0.3, x, y);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#1a1205";
  ctx.beginPath();
  ctx.arc(x, cy, r * 0.42, 0, TAU);
  ctx.fill();
  ctx.restore();
}


function program(gl: WebGLRenderingContext, vs: string, fs: string): WebGLProgram | null {
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn("Globus-Shader:", gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };
  const v = compile(gl.VERTEX_SHADER, vs);
  const f = compile(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) return null;
  const p = gl.createProgram()!;
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.warn("Globus-Programm:", gl.getProgramInfoLog(p));
    return null;
  }
  return p;
}
