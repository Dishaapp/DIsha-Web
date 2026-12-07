/**
 * Erzeugt das Punktraster für den Globus der Flug-Challenge (/flug):
 * `public/flug/globe.json`.
 *
 *   node scripts/flug-globe-data.mjs
 *
 * Quelle: Ländergrenzen aus `world-atlas` (Natural Earth 1:50 Mio., gemeinfrei),
 * nur als devDependency — im Browser landet ausschließlich das fertige Raster.
 *
 * Aufbau: Breitenkreise im Abstand von STEP Grad; auf jedem Kreis so viele
 * Punkte, dass ihr Abstand ebenfalls etwa STEP Grad beträgt (am Äquator 720,
 * zu den Polen hin weniger). Jeder Landpunkt trägt die Nummer seines Landes,
 * damit der Globus beim Landen das ganze Zielland aufleuchten lassen kann.
 *
 * Format (kompakt, weil es übers Netz geht):
 *   step       Abstand in Grad
 *   rows[i]    Breitenkreis i (Breite = 90 − STEP/2 − i·STEP):
 *              [Punkte im Kreis, Start, Länge, Land, Start, Länge, Land, …]
 *              — Läufe zusammenhängender Landpunkte desselben Landes
 *   extra      [Breite, Länge, Land, …] für Inseln, die zwischen die
 *              Rasterpunkte fallen (Malta, Mauritius, Tahiti …) — sonst
 *              wären sie auf dem Globus unsichtbar
 *   countries  englische Ländernamen, Land k steht an Stelle k − 1
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { feature } from "topojson-client";

const STEP = 0.5;
const ROWS = Math.round(180 / STEP);

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const topo = JSON.parse(readFileSync(require.resolve("world-atlas/countries-50m.json"), "utf8"));
const features = feature(topo, topo.objects.countries).features.filter((f) => f.geometry);

/* --------------------------- Länder und Polygone -------------------------- */

/**
 * world-atlas schneidet Ringe nicht an der Datumsgrenze (Tschukotka, Fidschi)
 * und legt die Antarktis als Ring um den Südpol an. Für die ebene
 * Even-Odd-Regel werden die Ringe deshalb „abgewickelt“ (Längen laufen über
 * ±180° hinaus weiter); ein Ring, der danach nicht zu seinem Anfang
 * zurückkehrt, umschließt einen Pol und wird über diesen geschlossen.
 */
function unwrap(ring) {
  const out = [];
  let shift = 0;
  let prev = ring[0][0];
  for (const [lon, lat] of ring) {
    if (lon - prev > 180) shift -= 360;
    else if (prev - lon > 180) shift += 360;
    prev = lon;
    out.push([lon + shift, lat]);
  }
  const first = out[0];
  const last = out[out.length - 1];
  if (Math.abs(last[0] - first[0]) > 180) {
    const pole = ring.reduce((sum, [, lat]) => sum + lat, 0) < 0 ? -90 : 90;
    out.push([last[0], pole], [first[0], pole], first);
  }
  return out;
}

const countries = [];
/** @type {Array<{ c: number, rings: number[][][], outer: number[][], minLat: number, maxLat: number }>} */
const polygons = [];

for (const f of features) {
  countries.push(f.properties.name);
  const c = countries.length;
  const list = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const raw of list) {
    const rings = raw.map(unwrap);
    let minLat = Infinity;
    let maxLat = -Infinity;
    for (const ring of rings) {
      for (const [, lat] of ring) {
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
      }
    }
    // Die Antarktis besteht in world-atlas aus einem entarteten Polring und
    // der eigentlichen Küste — für den Inselcheck zählt der längste Ring.
    const outer = raw.reduce((best, ring) => (ring.length > best.length ? ring : best), raw[0]);
    polygons.push({ c, rings, outer, minLat, maxLat });
  }
}

/* ------------------------------ Scanline ---------------------------------- */

const rowLat = (i) => 90 - STEP / 2 - i * STEP;
const rowCount = (lat) => Math.max(1, Math.round((360 * Math.cos((lat * Math.PI) / 180)) / STEP));
const colLon = (j, n) => -180 + ((j + 0.5) * 360) / n;

/** Landnummer je Rasterpunkt, Zeile für Zeile (0 = Meer). */
const grid = [];

for (let i = 0; i < ROWS; i += 1) {
  const lat = rowLat(i);
  const n = rowCount(lat);
  const spans = [];

  for (const poly of polygons) {
    if (lat < poly.minLat || lat > poly.maxLat) continue;
    const xs = [];
    for (const ring of poly.rings) {
      for (let k = 0, m = ring.length - 1; k < ring.length; m = k, k += 1) {
        const [ax, ay] = ring[m];
        const [bx, by] = ring[k];
        if (ay > lat !== by > lat) xs.push(ax + ((lat - ay) * (bx - ax)) / (by - ay));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) spans.push([xs[k], xs[k + 1], poly.c]);
  }

  const row = new Uint16Array(n);
  for (const [from, to, c] of spans) {
    // Abgewickelte Ringe reichen über ±180° hinaus → auf [−180, 180] falten.
    for (const offset of [-360, 0, 360]) {
      const start = Math.max(0, Math.ceil(((from + offset + 180) * n) / 360 - 0.5));
      const end = Math.min(n - 1, Math.floor(((to + offset + 180) * n) / 360 - 0.5));
      for (let j = start; j <= end; j += 1) row[j] = c;
    }
  }
  grid.push(row);
}

/* --------------------------- Kleine Inseln -------------------------------- */

function landNear(lat, lon, radius) {
  const i0 = Math.round((90 - STEP / 2 - lat) / STEP);
  const rowsAround = Math.ceil(radius / STEP);
  for (let i = i0 - rowsAround; i <= i0 + rowsAround; i += 1) {
    if (i < 0 || i >= ROWS) continue;
    const row = grid[i];
    const n = row.length;
    const j0 = Math.round(((lon + 180) * n) / 360 - 0.5);
    const cols = Math.ceil((radius / 360) * n) + 1;
    for (let j = j0 - cols; j <= j0 + cols; j += 1) {
      const jj = ((j % n) + n) % n;
      if (!row[jj]) continue;
      const dLat = rowLat(i) - lat;
      let dLon = Math.abs(colLon(jj, n) - lon);
      if (dLon > 180) dLon = 360 - dLon;
      dLon *= Math.cos((lat * Math.PI) / 180);
      if (dLat * dLat + dLon * dLon <= radius * radius) return true;
    }
  }
  return false;
}

const extra = [];
for (const poly of polygons) {
  const ring = unwrap(poly.outer);
  let lat = 0;
  let lon = 0;
  for (const [x, y] of ring) {
    lon += x;
    lat += y;
  }
  lat /= ring.length;
  lon /= ring.length;
  if (lon > 180) lon -= 360;
  if (lon < -180) lon += 360;
  if (landNear(lat, lon, STEP * 0.9)) continue;
  extra.push(Math.round(lat * 100) / 100, Math.round(lon * 100) / 100, poly.c);
}

/* ------------------------------- Ausgabe ---------------------------------- */

let land = 0;
const rows = grid.map((row) => {
  const out = [row.length];
  for (let j = 0; j < row.length; ) {
    const c = row[j];
    if (!c) {
      j += 1;
      continue;
    }
    let k = j;
    while (k < row.length && row[k] === c) k += 1;
    out.push(j, k - j, c);
    land += k - j;
    j = k;
  }
  return out;
});

const target = join(root, "public", "flug", "globe.json");
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, JSON.stringify({ step: STEP, rows, extra, countries }));

console.log(
  `globe.json: ${land} Landpunkte, ${extra.length / 3} Inselpunkte, ${countries.length} Länder → ${target}`,
);

// Grobe Kontrolle im Terminal: Weltkarte aus Zeichen (4°-Raster).
if (process.argv.includes("--preview")) {
  for (let i = 0; i < ROWS; i += 8) {
    const row = grid[i];
    let line = "";
    for (let lon = -180; lon < 180; lon += 2) {
      const j = Math.floor(((lon + 180) / 360) * row.length);
      line += row[j] ? "#" : " ";
    }
    console.log(line);
  }
}
