/**
 * Flug-Szene der Flug-Challenge: Flugplan (Zeiten, Höhe, Zoom, Strecke),
 * Verkehrsflugzeug in Draufsicht, Start- und Landebahn bei Nacht, Wolken.
 * Nur Rechnen und Zeichnen — die Kamera führt `globe.ts`.
 *
 * Maßstab: Eine echte Landebahn wäre auf dem Punkte-Globus kleiner als ein
 * Pixel. Start und Landung spielen deshalb in einer Nahaufnahme, die am
 * Flughafen hängt und beim Steigen auf Globus-Größe zusammenschrumpft (beim
 * Sinken umgekehrt). Der Globus wird währenddessen abgedunkelt.
 */

export type FlightStage = "glide" | "roll" | "climb" | "cruise" | "descent" | "rollout" | "parked" | "outro";

export interface FlightFrame {
  stage: FlightStage;
  /** Anteil der geflogenen Strecke 0…1 */
  progress: number;
  /** Flughöhe 0…1 */
  altitude: number;
  /** Tempo 0…1 (1 = Reiseflug) */
  speed: number;
  /** Triebwerksleistung 0…1 (für den Ton) */
  power: number;
}

export interface FlightPlan {
  omega: number;
  glide: number;
  roll: number;
  flight: number;
  climb: number;
  descent: number;
  rollout: number;
  hold: number;
  outro: number;
  zAir: number;
  zCruise: number;
  /** Strecke s(u) über die Flugzeit u ∈ [0, 1], gleichmäßige Bodengeschwindigkeit im Bild */
  lut: Float32Array;
  /** ∫ 1/zoom du — für die Bodengeschwindigkeit */
  f1: number;
  tRoll: number;
  tLift: number;
  tTouch: number;
  tStop: number;
  tOutro: number;
  tEnd: number;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/* -------------------------------------------------------------------------- */
/* Flugplan                                                                   */
/* -------------------------------------------------------------------------- */

const Z_AIR = 5;
const LUT_N = 256;

function phases(flight: number) {
  return { climb: Math.min(2.2, flight * 0.32), descent: Math.min(2.5, flight * 0.35) };
}

function altitudeU(t: number, flight: number, climb: number, descent: number) {
  return Math.min(smooth(0, climb, t), 1 - smooth(flight - descent, flight, t));
}

function zoomFor(a: number, zAir: number, zCruise: number) {
  return Math.exp(lerp(Math.log(zAir), Math.log(zCruise), a));
}

function buildLut(flight: number, zAir: number, zCruise: number) {
  const { climb, descent } = phases(flight);
  const acc = new Float32Array(LUT_N + 1);
  let prev = 1 / zoomFor(0, zAir, zCruise);
  for (let i = 1; i <= LUT_N; i += 1) {
    const t = (i / LUT_N) * flight;
    const cur = 1 / zoomFor(altitudeU(t, flight, climb, descent), zAir, zCruise);
    acc[i] = acc[i - 1] + ((prev + cur) / 2) * (1 / LUT_N);
    prev = cur;
  }
  const f1 = acc[LUT_N];
  for (let i = 0; i <= LUT_N; i += 1) acc[i] /= f1;
  return { lut: acc, f1, climb, descent };
}

/**
 * Plant den Flug so, dass der Boden im Bild gleichmäßig vorbeizieht —
 * Langstrecken dauern länger, sind aber begrenzt, damit das Video kurz bleibt.
 */
export function planFlight(omega: number, r0: number): FlightPlan {
  const zCruise = clamp(0.62 / Math.max(omega, 0.01) ** 0.75, 1.15, 4);
  const glide = 1.5 + 0.8 * (omega / Math.PI);
  const roll = 2.6;
  const rollout = 2.3;
  const hold = 1.3;
  const outro = 1.9;
  const target = 0.6 * r0;
  let flight = 6;
  let built = buildLut(flight, Z_AIR, zCruise);
  for (let k = 0; k < 3; k += 1) {
    flight = clamp((omega * r0) / (built.f1 * target), 4.8, 9.5);
    built = buildLut(flight, Z_AIR, zCruise);
  }
  const tRoll = glide;
  const tLift = tRoll + roll;
  const tTouch = tLift + flight;
  const tStop = tTouch + rollout;
  const tOutro = tStop + hold;
  return {
    omega,
    glide,
    roll,
    flight,
    climb: built.climb,
    descent: built.descent,
    rollout,
    hold,
    outro,
    zAir: Z_AIR,
    zCruise,
    lut: built.lut,
    f1: built.f1,
    tRoll,
    tLift,
    tTouch,
    tStop,
    tOutro,
    tEnd: tOutro + outro,
  };
}

export function altitudeAt(p: FlightPlan, rel: number) {
  if (rel <= p.tLift || rel >= p.tTouch) return 0;
  return altitudeU(rel - p.tLift, p.flight, p.climb, p.descent);
}

export function zoomAt(p: FlightPlan, rel: number) {
  return zoomFor(altitudeAt(p, rel), p.zAir, p.zCruise);
}

export function progressAt(p: FlightPlan, rel: number) {
  if (rel <= p.tLift) return 0;
  if (rel >= p.tTouch) return 1;
  const x = ((rel - p.tLift) / p.flight) * LUT_N;
  const i = Math.floor(x);
  return i >= LUT_N ? 1 : p.lut[i] + (p.lut[i + 1] - p.lut[i]) * (x - i);
}

export function stageAt(p: FlightPlan, rel: number): FlightStage {
  if (rel < p.tRoll) return "glide";
  if (rel < p.tLift) return "roll";
  if (rel < p.tLift + p.climb) return "climb";
  if (rel < p.tTouch - p.descent) return "cruise";
  if (rel < p.tTouch) return "descent";
  if (rel < p.tStop) return "rollout";
  if (rel < p.tOutro) return "parked";
  return "outro";
}

/** Tempo und Schub für Anzeige und Ton. */
export function dynamicsAt(p: FlightPlan, rel: number): { speed: number; power: number } {
  const stage = stageAt(p, rel);
  const a = altitudeAt(p, rel);
  switch (stage) {
    case "glide":
      // Leerlauf am Gate
      return { speed: 0, power: 0.12 };
    case "roll": {
      const u = (rel - p.tRoll) / p.roll;
      return { speed: 0.3 * u * u + 0.02, power: 0.45 + 0.55 * smooth(0, 0.25, u) };
    }
    case "climb":
    case "cruise":
      return { speed: 0.32 + 0.68 * a, power: lerp(1, 0.62, a) };
    case "descent":
      return { speed: 0.3 + 0.7 * a, power: 0.35 + 0.15 * a };
    case "rollout": {
      const w = (rel - p.tTouch) / p.rollout;
      return { speed: 0.3 * (1 - w) * (1 - w), power: 0.95 * (1 - smooth(0.1, 0.9, w)) };
    }
    default:
      return { speed: 0, power: 0 };
  }
}

/* -------------------------------------------------------------------------- */
/* Flugzeug (Draufsicht, Nase nach oben, Länge 100 Einheiten)                  */
/* -------------------------------------------------------------------------- */

interface PlanePaths {
  fuselage: Path2D;
  wings: Path2D;
  flaps: Path2D;
  tips: Path2D;
  engines: Path2D;
  intakes: Path2D;
  stabs: Path2D;
  fin: Path2D;
  spine: Path2D;
  cockpit: Path2D;
  silhouette: Path2D;
}

let PATHS: PlanePaths | null = null;

function planePaths(): PlanePaths {
  if (PATHS) return PATHS;
  const fuselage = new Path2D(
    "M0 -50 C3.4 -50 5.2 -45 5.2 -37 L5.2 29 C5.2 39 2.6 46.5 0 50 C-2.6 46.5 -5.2 39 -5.2 29 L-5.2 -37 C-5.2 -45 -3.4 -50 0 -50 Z",
  );
  const wings = new Path2D(
    "M4 -9 L45 14.6 L47.6 17.6 L47 20.6 L4 11.5 Z M-4 -9 L-45 14.6 L-47.6 17.6 L-47 20.6 L-4 11.5 Z",
  );
  const flaps = new Path2D("M6 11 L45.5 19.6 M-6 11 L-45.5 19.6");
  const tips = new Path2D("M43 13.5 L47.6 17.6 L47 20.6 L43 19.7 Z M-43 13.5 L-47.6 17.6 L-47 20.6 L-43 19.7 Z");
  const engines = new Path2D(
    "M14 -13 Q14 -16.5 17 -16.5 Q20 -16.5 20 -13 L20 1.5 Q20 4 17 4 Q14 4 14 1.5 Z M-14 -13 Q-14 -16.5 -17 -16.5 Q-20 -16.5 -20 -13 L-20 1.5 Q-20 4 -17 4 Q-14 4 -14 1.5 Z",
  );
  const intakes = new Path2D();
  intakes.ellipse(17, -15.4, 2.4, 0.9, 0, 0, Math.PI * 2);
  intakes.ellipse(-17, -15.4, 2.4, 0.9, 0, 0, Math.PI * 2);
  const stabs = new Path2D("M3.6 32 L19.5 42.5 L20 46 L3.6 42 Z M-3.6 32 L-19.5 42.5 L-20 46 L-3.6 42 Z");
  const fin = new Path2D("M-1.2 29 L1.2 29 L0.8 49 L-0.8 49 Z");
  const spine = new Path2D("M-0.7 -30 L0.7 -30 L0.7 28 L-0.7 28 Z");
  const cockpit = new Path2D("M-3.5 -42.4 Q0 -44.6 3.5 -42.4 L2.9 -39.8 Q0 -41.2 -2.9 -39.8 Z");
  const silhouette = new Path2D();
  silhouette.addPath(wings);
  silhouette.addPath(stabs);
  silhouette.addPath(engines);
  silhouette.addPath(fuselage);
  PATHS = { fuselage, wings, flaps, tips, engines, intakes, stabs, fin, spine, cockpit, silhouette };
  return PATHS;
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  if (alpha <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgb(${color} / ${alpha})`);
  g.addColorStop(0.25, `rgb(${color} / ${alpha * 0.45})`);
  g.addColorStop(1, `rgb(${color} / 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Schatten auf dem Boden (Höhe → weiter versetzt, blasser). */
export function drawPlaneShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  alpha: number,
) {
  if (alpha <= 0.01) return;
  const { silhouette } = planePaths();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(length / 100, length / 100);
  ctx.fillStyle = `rgb(0 0 0 / ${alpha})`;
  ctx.fill(silhouette);
  ctx.restore();
}

/**
 * Verkehrsflugzeug in Disha-Lackierung: cremefarbener Rumpf, grünes
 * Leitwerk, bernsteinfarbene Flügelspitzen. Positionslichter (rot links,
 * grün rechts), Blitzlichter und rotes Beacon; Landescheinwerfer am Boden.
 */
export function drawAirliner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  opts: { alpha: number; yaw: number; now: number; landingLights: number; dpr: number },
) {
  if (opts.alpha <= 0.01) return;
  const p = planePaths();
  const k = length / 100;
  ctx.save();
  ctx.globalAlpha *= opts.alpha;
  ctx.translate(x, y);
  ctx.rotate(opts.yaw);
  ctx.scale(k, k);

  // Landescheinwerfer: Lichtkegel auf dem Boden vor der Nase
  if (opts.landingLights > 0.01) {
    ctx.save();
    ctx.translate(0, -105);
    ctx.scale(0.62, 1);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 70);
    g.addColorStop(0, `rgb(255 246 222 / ${0.3 * opts.landingLights})`);
    g.addColorStop(1, "rgb(255 246 222 / 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Weicher Schlagschatten, hebt das Flugzeug vom Untergrund ab
  ctx.save();
  ctx.shadowColor = "rgb(0 0 0 / 0.6)";
  ctx.shadowBlur = 10 * k * opts.dpr;
  ctx.shadowOffsetY = 3 * k * opts.dpr;
  ctx.fillStyle = "#d9d3c5";
  ctx.fill(p.silhouette);
  ctx.restore();

  // Tragflächen
  const wing = ctx.createLinearGradient(-47, 0, 47, 0);
  wing.addColorStop(0, "#c9c3b5");
  wing.addColorStop(0.45, "#e9e4d8");
  wing.addColorStop(0.55, "#e4dfd2");
  wing.addColorStop(1, "#bfb9ab");
  ctx.fillStyle = wing;
  ctx.fill(p.wings);
  ctx.strokeStyle = "rgb(0 0 0 / 0.16)";
  ctx.lineWidth = 0.9;
  ctx.stroke(p.flaps);
  ctx.fillStyle = "#ffbf4d";
  ctx.fill(p.tips);

  // Triebwerke
  ctx.fillStyle = "#a39e92";
  ctx.fill(p.engines);
  ctx.fillStyle = "#1b1d1c";
  ctx.fill(p.intakes);

  // Höhenleitwerk
  ctx.fillStyle = "#ddd7ca";
  ctx.fill(p.stabs);

  // Rumpf mit Licht von links oben
  const body = ctx.createLinearGradient(-5.2, 0, 5.2, 0);
  body.addColorStop(0, "#d6cfbf");
  body.addColorStop(0.38, "#fffdf8");
  body.addColorStop(0.6, "#f6f2e8");
  body.addColorStop(1, "#c9c2b1");
  ctx.fillStyle = body;
  ctx.fill(p.fuselage);
  ctx.fillStyle = "#1a3a2a";
  ctx.fill(p.spine);
  ctx.fill(p.fin);
  ctx.fillStyle = "#16201b";
  ctx.fill(p.cockpit);
  ctx.restore();

  // Lichter in Bildschirmgröße (sollen nicht mitschrumpfen)
  const toScreen = (lx: number, ly: number) => {
    const c = Math.cos(opts.yaw);
    const s = Math.sin(opts.yaw);
    return [x + (lx * c - ly * s) * k, y + (lx * s + ly * c) * k] as const;
  };
  const t = opts.now;
  const strobe = t % 1.3 < 0.05 || (t % 1.3 > 0.12 && t % 1.3 < 0.16) ? 1 : 0;
  const beacon = t % 1.05 < 0.14 ? 1 : 0;
  const r = Math.max(6, length * 0.07);
  ctx.save();
  ctx.globalAlpha *= opts.alpha;
  const [lx, ly] = toScreen(-47.4, 18.6);
  const [rx, ry] = toScreen(47.4, 18.6);
  const [tx, ty] = toScreen(0, 50);
  const [bx, by] = toScreen(0, -6);
  glow(ctx, lx, ly, r, "255 60 50", 0.95);
  glow(ctx, rx, ry, r, "60 255 120", 0.95);
  glow(ctx, tx, ty, r * 0.7, "255 255 255", 0.6);
  if (strobe) {
    glow(ctx, lx, ly, r * 2.4, "255 255 255", 1);
    glow(ctx, rx, ry, r * 2.4, "255 255 255", 1);
    glow(ctx, tx, ty, r * 1.8, "255 255 255", 0.9);
  }
  if (beacon) glow(ctx, bx, by, r * 1.5, "255 40 30", 0.9);
  ctx.restore();
}

/** Kondensstreifen hinter den Triebwerken und Wirbel an den Flügelspitzen. */
export function drawContrails(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  amount: number,
  yaw: number,
) {
  if (amount <= 0.01) return;
  const k = length / 100;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(yaw);
  ctx.scale(k, k);
  const trail = (x0: number, y0: number, len: number, w0: number, w1: number, alpha: number) => {
    const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
    g.addColorStop(0, `rgb(255 255 255 / ${alpha})`);
    g.addColorStop(1, "rgb(255 255 255 / 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0 - w0 / 2, y0);
    ctx.lineTo(x0 + w0 / 2, y0);
    ctx.lineTo(x0 + w1 / 2, y0 + len);
    ctx.lineTo(x0 - w1 / 2, y0 + len);
    ctx.closePath();
    ctx.fill();
  };
  const len = 320 * amount;
  trail(17, 6, len, 2.5, 13, 0.55 * amount);
  trail(-17, 6, len, 2.5, 13, 0.55 * amount);
  trail(47, 21, len * 0.45, 0.8, 5, 0.22 * amount);
  trail(-47, 21, len * 0.45, 0.8, 5, 0.22 * amount);
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* Flughafen bei Nacht                                                        */
/* -------------------------------------------------------------------------- */

export interface RunwayGeom {
  /** Ende der Bahn (oben, negativ) */
  top: number;
  /** Schwelle (unten, positiv) — dort beginnt die Bahn */
  threshold: number;
  width: number;
  /** Länge der Anflugbefeuerung unterhalb der Schwelle */
  approach: number;
}

function lights(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  color: string,
  core: number,
  halo: number,
  haloAlpha = 0.22,
) {
  if (!pts.length) return;
  ctx.fillStyle = `rgb(${color} / ${haloAlpha})`;
  ctx.beginPath();
  for (const [x, y] of pts) {
    ctx.moveTo(x + halo, y);
    ctx.arc(x, y, halo, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = `rgb(${color})`;
  ctx.beginPath();
  for (const [x, y] of pts) {
    ctx.moveTo(x + core, y);
    ctx.arc(x, y, core, 0, Math.PI * 2);
  }
  ctx.fill();
}

/**
 * Start-/Landebahn mit Markierungen, Befeuerung, Rollweg und Vorfeld, in
 * Szenen-Pixeln um (ax, ay) gezeichnet und mit `scale` skaliert. y = 0 ist
 * der Punkt, an dem das Flugzeug abhebt bzw. aufsetzt.
 */
export function drawAirport(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  scale: number,
  alpha: number,
  g: RunwayGeom,
  unit: number,
  now: number,
) {
  if (alpha <= 0.01 || scale <= 0.002) return;
  const W = g.width;
  const top = g.top;
  const thr = g.threshold;
  const bottom = thr + g.approach;
  const mid = (top + thr) / 2;
  const L = thr - top;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(ax, ay);
  ctx.scale(scale, scale);

  // Gelände: dunkles Feld, warmes Leuchten vom Vorfeld
  let grad = ctx.createRadialGradient(0, mid, 0, 0, mid, L * 0.85);
  grad.addColorStop(0, "rgb(26 38 31 / 0.85)");
  grad.addColorStop(1, "rgb(26 38 31 / 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(-L, mid - L, L * 2, L * 2);
  grad = ctx.createRadialGradient(W * 2.6, mid, 0, W * 2.6, mid, unit * 1.6);
  grad.addColorStop(0, "rgb(255 176 70 / 0.16)");
  grad.addColorStop(1, "rgb(255 176 70 / 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(W * 2.6 - unit * 1.6, mid - unit * 1.6, unit * 3.2, unit * 3.2);

  // Rollweg parallel zur Bahn
  const tx = W * 1.6;
  ctx.fillStyle = "#151a17";
  ctx.fillRect(tx - W * 0.22, top + unit * 0.2, W * 0.44, L - unit * 0.4);
  // zwei schräge Verbindungen zur Bahn
  ctx.beginPath();
  for (const yy of [top + unit * 0.7, thr - unit * 0.9]) {
    ctx.moveTo(W / 2, yy + unit * 0.25);
    ctx.lineTo(tx - W * 0.22, yy - unit * 0.05);
    ctx.lineTo(tx - W * 0.22, yy + unit * 0.35);
    ctx.lineTo(W / 2, yy + unit * 0.65);
  }
  ctx.fill();

  // Vorfeld mit Terminal
  ctx.fillStyle = "#1a1f1c";
  ctx.fillRect(tx + W * 0.5, mid - unit * 0.9, W * 1.6, unit * 1.8);
  ctx.fillStyle = "rgb(255 205 120 / 0.55)";
  for (let i = 0; i < 6; i += 1) {
    ctx.fillRect(tx + W * 1.75, mid - unit * 0.8 + i * unit * 0.3, W * 0.3, unit * 0.08);
  }

  // Bahn
  grad = ctx.createLinearGradient(-W / 2, 0, W / 2, 0);
  grad.addColorStop(0, "#1c211e");
  grad.addColorStop(0.5, "#2a302d");
  grad.addColorStop(1, "#1c211e");
  ctx.fillStyle = grad;
  ctx.fillRect(-W / 2, top, W, L);

  // Markierungen
  ctx.fillStyle = "rgb(240 238 228 / 0.7)";
  ctx.fillRect(-W / 2 + W * 0.05, top, unit * 0.012, L);
  ctx.fillRect(W / 2 - W * 0.05 - unit * 0.012, top, unit * 0.012, L);
  const dash = unit * 0.2;
  const gap = unit * 0.15;
  for (let yy = top + unit * 0.5; yy < thr - unit * 0.75; yy += dash + gap) {
    ctx.fillRect(-unit * 0.012, yy, unit * 0.024, dash);
  }
  for (let i = 0; i < 4; i += 1) {
    const off = W * 0.1 + i * W * 0.085;
    for (const sx of [-1, 1]) ctx.fillRect(sx * off - unit * 0.018, thr - unit * 0.48, unit * 0.036, unit * 0.38);
  }
  for (const yy of [thr - unit * 1.1, thr - unit * 1.6, top + unit * 0.9]) {
    for (const sx of [-1, 1]) ctx.fillRect(sx * W * 0.22 - unit * 0.035, yy, unit * 0.07, unit * 0.26);
  }

  // Befeuerung
  const edge: Array<[number, number]> = [];
  for (let yy = top; yy <= thr; yy += unit * 0.3) edge.push([-W / 2 - unit * 0.03, yy], [W / 2 + unit * 0.03, yy]);
  lights(ctx, edge, "255 243 214", unit * 0.016, unit * 0.06);
  const green: Array<[number, number]> = [];
  for (let xx = -W / 2 - unit * 0.1; xx <= W / 2 + unit * 0.1; xx += unit * 0.08) green.push([xx, thr + unit * 0.05]);
  lights(ctx, green, "90 255 150", unit * 0.016, unit * 0.055, 0.3);
  const red: Array<[number, number]> = [];
  for (let xx = -W / 2; xx <= W / 2; xx += unit * 0.08) red.push([xx, top - unit * 0.05]);
  lights(ctx, red, "255 70 60", unit * 0.016, unit * 0.055, 0.3);
  const blue: Array<[number, number]> = [];
  for (let yy = top + unit * 0.2; yy <= thr - unit * 0.2; yy += unit * 0.32) {
    blue.push([tx - W * 0.25, yy], [tx + W * 0.25, yy]);
  }
  lights(ctx, blue, "90 140 255", unit * 0.014, unit * 0.05, 0.25);

  // Anflugbefeuerung mit laufendem Blitz („Rabbit“) Richtung Schwelle
  const approach: Array<[number, number]> = [];
  const rows: number[] = [];
  for (let yy = thr + unit * 0.28; yy <= bottom; yy += unit * 0.22) rows.push(yy);
  rows.forEach((yy, i) => {
    for (const xx of [-unit * 0.05, 0, unit * 0.05]) approach.push([xx, yy]);
    if (i === Math.floor(rows.length / 2)) {
      for (let xx = -W * 0.55; xx <= W * 0.55; xx += unit * 0.07) approach.push([xx, yy]);
    }
  });
  lights(ctx, approach, "255 248 230", unit * 0.014, unit * 0.05);
  if (rows.length) {
    const cycle = rows.length + 4;
    const idx = rows.length - 1 - (Math.floor(now * 22) % cycle);
    if (idx >= 0) {
      const yy = rows[idx];
      const flash = ctx.createRadialGradient(0, yy, 0, 0, yy, unit * 0.16);
      flash.addColorStop(0, "rgb(255 255 255 / 0.95)");
      flash.addColorStop(1, "rgb(255 255 255 / 0)");
      ctx.fillStyle = flash;
      ctx.beginPath();
      ctx.arc(0, yy, unit * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export interface Puff {
  x: number;
  y: number;
  t: number;
  r: number;
}

/** Reifenqualm beim Aufsetzen — in Szenen-Koordinaten, wandert mit der Bahn. */
export function drawPuffs(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  scale: number,
  puffs: Puff[],
  now: number,
) {
  ctx.save();
  ctx.translate(ax, ay);
  ctx.scale(scale, scale);
  for (const p of puffs) {
    const age = (now - p.t) / 1.4;
    if (age < 0 || age > 1) continue;
    const r = p.r * (0.3 + age * 1.4);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `rgb(225 225 220 / ${0.5 * (1 - age)})`);
    g.addColorStop(1, "rgb(225 225 220 / 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* Wolken                                                                     */
/* -------------------------------------------------------------------------- */

export interface Cloud {
  x: number;
  y: number;
  size: number;
  sprite: number;
  /** 0 = unter dem Flugzeug, 1 = vor der Kamera (groß, schnell, durchsichtig) */
  layer: 0 | 1;
  drift: number;
}

/** Drei weiche Wolken-Texturen, einmal gerendert. */
export function makeCloudSprites(): HTMLCanvasElement[] {
  return [0, 1, 2].map((variant) => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext("2d")!;
    const blobs = 9 + variant * 3;
    for (let i = 0; i < blobs; i += 1) {
      const x = 50 + Math.random() * 156;
      const y = 55 + Math.random() * 50;
      const r = 26 + Math.random() * 34;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgb(255 255 255 / 0.5)");
      g.addColorStop(0.6, "rgb(255 255 255 / 0.18)");
      g.addColorStop(1, "rgb(255 255 255 / 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  });
}

export function spawnCloud(w: number, h: number, layer: 0 | 1, anywhere: boolean): Cloud {
  const size = layer ? 260 + Math.random() * 220 : 120 + Math.random() * 170;
  return {
    x: Math.random() * w,
    y: anywhere ? Math.random() * h : -size * 0.4 - Math.random() * h * 0.4,
    size,
    sprite: Math.floor(Math.random() * 3),
    layer,
    drift: (Math.random() - 0.5) * 14,
  };
}
