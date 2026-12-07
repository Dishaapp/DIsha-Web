/**
 * Klänge der Flug-Challenge, komplett per Web Audio synthetisiert — keine
 * Audiodateien, nichts zu laden, keine Lizenzfragen.
 *
 *  - spinStart/spinSpeed/spinStop  Wind, der mit dem Globus an- und abschwillt
 *  - flap        Klappern der Fallblatt-Anzeige
 *  - thump       dumpfer Schlag beim Einrasten
 *  - chime       Flughafen-Gong („ding-dong“)
 *  - print       Ticket-Drucker
 *  - tear / rip  Papier reißt an der Perforation, dann ganz ab
 *  - engine*     Strahltriebwerk aus fünf Schichten (Grollen, Düsenrauschen,
 *                Fahrtwind, Fan-Brummen, Turbinenpfeifen), dazu das Rumpeln
 *                der Bahnfugen am Boden und hörbares Auslaufen am Ende
 *  - liftoff     Bass-Schub beim Abheben, Fahrwerk fährt ein
 *  - gearDown    Fahrwerk fährt aus, Fahrtwind wird lauter
 *  - touchdown   Reifen quietschen beim Aufsetzen
 *  - cabin       Kabinen-Gong nach der Landung
 *
 * Browser erlauben Ton erst nach einer Nutzergeste: `unlock()` muss im
 * Klick-/Tasten-Handler laufen. `audioSession.type = "playback"` (Safari
 * 16.4+) spielt auch bei eingeschaltetem Stummschalter am iPhone.
 */

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };
type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

interface ToneOptions {
  type: OscillatorType;
  freq: number;
  endFreq?: number;
  at: number;
  attack?: number;
  peak: number;
  decay: number;
}

/** Zustand des Triebwerks, jedes Frame aus dem Flug. */
export interface EngineState {
  /** Schub 0…1 */
  power: number;
  /** Tempo 0…1 */
  speed: number;
  /** Räder auf der Bahn → Fugen rumpeln */
  ground: boolean;
  /** Umkehrschub 0…1 */
  reverse: number;
  /** Klappen/Fahrwerk draußen 0…1 → mehr Fahrtwind */
  drag: number;
}

interface EngineVoice {
  bus: GainNode;
  rumbleLp: BiquadFilterNode;
  rumble: GainNode;
  roarBp: BiquadFilterNode;
  roar: GainNode;
  hiss: GainNode;
  fans: OscillatorNode[];
  fanLp: BiquadFilterNode;
  fan: GainNode;
  whines: OscillatorNode[];
  whine: GainNode;
  sources: AudioScheduledSourceNode[];
  lastT: number;
  bump: number;
}

interface BurstOptions {
  at: number;
  duration: number;
  peak: number;
  filter: BiquadFilterType;
  freq: number;
  endFreq?: number;
  q?: number;
}

export class FlightAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private wind: { src: AudioBufferSourceNode; filter: BiquadFilterNode; gain: GainNode } | null = null;
  private brown: AudioBuffer | null = null;
  private engine: EngineVoice | null = null;
  private lastFlap = 0;
  private lastTear = 0;
  private volume = 0.85;
  enabled = true;

  unlock() {
    if (typeof window === "undefined") return;
    try {
      const session = (navigator as AudioSessionNavigator).audioSession;
      if (session && session.type !== "playback") session.type = "playback";
    } catch {
      /* ältere Browser */
    }
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor({ latencyHint: "interactive" });
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 10;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.18;
      const master = ctx.createGain();
      master.gain.value = this.volume;
      master.connect(compressor).connect(ctx.destination);

      const length = Math.floor(ctx.sampleRate * 2);
      const noise = ctx.createBuffer(1, length, ctx.sampleRate);
      const channel = noise.getChannelData(0);
      for (let i = 0; i < length; i += 1) channel[i] = Math.random() * 2 - 1;

      // Braunes Rauschen fürs Grollen; Anfang und Ende überblendet, damit
      // die Schleife nicht alle drei Sekunden knackt.
      const len = Math.floor(ctx.sampleRate * 3);
      const fade = Math.floor(ctx.sampleRate * 0.25);
      const raw = new Float32Array(len + fade);
      let last = 0;
      for (let i = 0; i < raw.length; i += 1) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        raw[i] = last * 3.5;
      }
      const brown = ctx.createBuffer(1, len, ctx.sampleRate);
      const bc = brown.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        bc[i] = i < fade ? raw[i] * (i / fade) + raw[len + i] * (1 - i / fade) : raw[i];
      }

      this.ctx = ctx;
      this.master = master;
      this.noise = noise;
      this.brown = brown;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  /** Tab im Hintergrund (z. B. Google Flights offen): alles anhalten. */
  pause() {
    if (this.ctx?.state === "running") void this.ctx.suspend();
  }

  /** Tab wieder sichtbar. */
  resume() {
    if (this.ctx?.state === "suspended") void this.ctx.resume();
  }

  setVolume(volume: number) {
    this.volume = volume;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.02);
  }

  private ready(): { ctx: AudioContext; out: GainNode } | null {
    if (!this.enabled || !this.ctx || !this.master) return null;
    return { ctx: this.ctx, out: this.master };
  }

  private tone(ctx: AudioContext, out: AudioNode, o: ToneOptions) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const attack = o.attack ?? 0.003;
    osc.type = o.type;
    osc.frequency.setValueAtTime(o.freq, o.at);
    if (o.endFreq) osc.frequency.exponentialRampToValueAtTime(o.endFreq, o.at + attack + o.decay);
    gain.gain.setValueAtTime(0.0001, o.at);
    gain.gain.exponentialRampToValueAtTime(o.peak, o.at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, o.at + attack + o.decay);
    osc.connect(gain).connect(out);
    osc.start(o.at);
    osc.stop(o.at + attack + o.decay + 0.05);
  }

  private burst(ctx: AudioContext, out: AudioNode, o: BurstOptions) {
    if (!this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = o.filter;
    filter.Q.value = o.q ?? 1;
    filter.frequency.setValueAtTime(o.freq, o.at);
    if (o.endFreq) filter.frequency.exponentialRampToValueAtTime(o.endFreq, o.at + o.duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, o.at);
    gain.gain.exponentialRampToValueAtTime(o.peak, o.at + Math.min(0.012, o.duration / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, o.at + o.duration);
    src.connect(filter).connect(gain).connect(out);
    src.start(o.at, Math.random() * 1.2);
    src.stop(o.at + o.duration + 0.05);
  }

  /** Glocke mit leicht inharmonischen Obertönen. */
  private bell(ctx: AudioContext, out: AudioNode, freq: number, at: number, peak: number, decay: number) {
    const partials: Array<[number, number, number]> = [
      [1, 1, 1],
      [2.0, 0.32, 0.6],
      [3.01, 0.12, 0.35],
      [4.17, 0.05, 0.2],
    ];
    for (const [ratio, level, length] of partials) {
      this.tone(ctx, out, { type: "sine", freq: freq * ratio, at, attack: 0.006, peak: peak * level, decay: decay * length });
    }
  }

  private soft(ctx: AudioContext, out: AudioNode, cutoff: number) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = cutoff;
    lp.connect(out);
    return lp;
  }

  /* ------------------------------ Globus --------------------------------- */

  spinStart() {
    const r = this.ready();
    if (!r || !this.noise) return;
    const { ctx, out } = r;
    const t = ctx.currentTime + 0.005;
    // Ausholen: kurzer, tiefer Zug
    this.burst(ctx, out, { at: t, duration: 0.3, peak: 0.22, filter: "bandpass", freq: 900, endFreq: 260, q: 1.2 });
    this.tone(ctx, out, { type: "sine", freq: 95, endFreq: 60, at: t, peak: 0.25, decay: 0.25 });

    this.stopWind(0);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.8;
    filter.frequency.value = 300;
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    src.connect(filter).connect(gain).connect(out);
    src.start(t);
    this.wind = { src, filter, gain };
  }

  /** 0…1, jedes Frame während des Drehens. */
  spinSpeed(speed: number) {
    const w = this.wind;
    if (!w || !this.ctx) return;
    const t = this.ctx.currentTime;
    w.filter.frequency.setTargetAtTime(240 + speed * speed * 2200, t, 0.06);
    w.gain.gain.setTargetAtTime(this.enabled ? 0.0001 + speed * 0.3 : 0.0001, t, 0.06);
  }

  spinStop() {
    this.stopWind(0.25);
  }

  private stopWind(release: number) {
    const w = this.wind;
    if (!w || !this.ctx) return;
    const t = this.ctx.currentTime;
    w.gain.gain.cancelScheduledValues(t);
    w.gain.gain.setTargetAtTime(0.0001, t, Math.max(0.01, release / 3));
    w.src.stop(t + release + 0.3);
    this.wind = null;
  }

  /** Ein Fallblatt schlägt um — gedrosselt, damit viele Blätter nicht dröhnen. */
  flap() {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    if (now - this.lastFlap < 0.022) return;
    this.lastFlap = now;
    this.burst(ctx, out, {
      at: now,
      duration: 0.022,
      peak: 0.13,
      filter: "bandpass",
      freq: 2300 + Math.random() * 1400,
      q: 1.6,
    });
    this.tone(ctx, out, { type: "triangle", freq: 170 + Math.random() * 60, at: now, attack: 0.001, peak: 0.05, decay: 0.03 });
  }

  thump() {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime + 0.003;
    this.tone(ctx, out, { type: "sine", freq: 150, endFreq: 38, at: t, peak: 0.85, decay: 0.42 });
    this.burst(ctx, out, { at: t, duration: 0.16, peak: 0.3, filter: "lowpass", freq: 700, endFreq: 120 });
    this.burst(ctx, out, { at: t + 0.01, duration: 0.6, peak: 0.08, filter: "bandpass", freq: 3200, endFreq: 900, q: 0.6 });
  }

  /** Flughafen-Gong: zwei weiche Glocken, abwärts (E5 → C5). */
  chime() {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const soft = this.soft(ctx, out, 3200);
    const t = ctx.currentTime + 0.02;
    this.bell(ctx, soft, 659.25, t, 0.2, 1.6);
    this.bell(ctx, soft, 523.25, t + 0.42, 0.2, 2.2);
  }

  /* --------------------------- Bordkarte --------------------------------- */

  /** Nadeldrucker: schnelle, leicht unregelmäßige Klicks. */
  print(seconds: number) {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime + 0.01;
    this.burst(ctx, out, { at: t, duration: seconds, peak: 0.05, filter: "bandpass", freq: 1600, q: 3 });
    for (let s = 0; s < seconds; s += 0.034 + Math.random() * 0.012) {
      this.burst(ctx, out, { at: t + s, duration: 0.012, peak: 0.09, filter: "highpass", freq: 3800 });
    }
  }

  whoosh() {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime + 0.005;
    this.burst(ctx, out, { at: t, duration: 0.38, peak: 0.1, filter: "bandpass", freq: 500, endFreq: 2600, q: 1.1 });
  }

  /* ------------------------------ Ticket --------------------------------- */

  /** Perforation gibt ein Stück nach — beim Ziehen, gedrosselt. */
  tear(strength: number) {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    if (now - this.lastTear < 0.03) return;
    this.lastTear = now;
    this.burst(ctx, out, {
      at: now,
      duration: 0.03 + Math.random() * 0.03,
      peak: 0.08 + strength * 0.14,
      filter: "bandpass",
      freq: 2200 + Math.random() * 2600,
      q: 1.2,
    });
  }

  /** Das Ticket reißt ganz ab: ein langes „Ratsch“. */
  rip() {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime + 0.005;
    for (let i = 0; i < 14; i += 1) {
      this.burst(ctx, out, {
        at: t + i * 0.018 + Math.random() * 0.01,
        duration: 0.035,
        peak: 0.16 + Math.random() * 0.12,
        filter: "bandpass",
        freq: 1600 + Math.random() * 3800,
        q: 1.4,
      });
    }
    this.burst(ctx, out, { at: t, duration: 0.32, peak: 0.12, filter: "highpass", freq: 2500, endFreq: 6000 });
    this.tone(ctx, out, { type: "sine", freq: 140, endFreq: 70, at: t + 0.2, peak: 0.12, decay: 0.15 });
  }

  /* ------------------------------ Flug ----------------------------------- */

  private loop(ctx: AudioContext, buffer: AudioBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    return src;
  }

  /**
   * Triebwerk anlassen (Leerlauf am Gate). Fünf Schichten, alle über
   * `engineLevel` gesteuert:
   *  - Grollen:   braunes Rauschen, Tiefpass — der Druck im Bauch
   *  - Düse:      Rauschen im Bandpass — das Fauchen des Abgasstrahls
   *  - Fahrtwind: Rauschen im Hochpass — Klappen, Fahrwerk, Tempo
   *  - Fan:       drei leicht verstimmte Sägezähne — das typische Brummen
   *  - Turbine:   zwei Sinustöne — das Pfeifen, das beim Hochfahren steigt
   * Dazu zwei langsame Schwebungen, damit es nicht steril klingt.
   */
  engineStart() {
    const r = this.ready();
    if (!r || !this.noise || !this.brown) return;
    const { ctx, out } = r;
    this.engineStop(0.05);
    const t = ctx.currentTime + 0.02;
    const sources: AudioScheduledSourceNode[] = [];

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, t);
    bus.gain.setTargetAtTime(1, t, 0.5);
    bus.connect(out);

    const brown = this.loop(ctx, this.brown);
    const rumbleLp = ctx.createBiquadFilter();
    rumbleLp.type = "lowpass";
    rumbleLp.Q.value = 0.7;
    rumbleLp.frequency.value = 110;
    const rumble = ctx.createGain();
    rumble.gain.value = 0.0001;
    // Schwebungen wirken multiplikativ über eigene Gain-Stufen (Grundwert 1)
    const rumbleMod = ctx.createGain();
    brown.connect(rumbleLp).connect(rumble).connect(rumbleMod).connect(bus);

    const white = this.loop(ctx, this.noise);
    const roarBp = ctx.createBiquadFilter();
    roarBp.type = "bandpass";
    roarBp.Q.value = 0.55;
    roarBp.frequency.value = 500;
    const roar = ctx.createGain();
    roar.gain.value = 0.0001;
    const roarMod = ctx.createGain();
    white.connect(roarBp).connect(roar).connect(roarMod).connect(bus);

    const air = this.loop(ctx, this.noise);
    const hissHp = ctx.createBiquadFilter();
    hissHp.type = "highpass";
    hissHp.frequency.value = 2600;
    const hiss = ctx.createGain();
    hiss.gain.value = 0.0001;
    air.connect(hissHp).connect(hiss).connect(bus);

    const fanLp = ctx.createBiquadFilter();
    fanLp.type = "lowpass";
    fanLp.Q.value = 2.2;
    fanLp.frequency.value = 400;
    const fan = ctx.createGain();
    fan.gain.value = 0.0001;
    fanLp.connect(fan).connect(bus);
    const fans = [1, 1.006, 2.004].map((ratio) => {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = 40 * ratio;
      osc.connect(fanLp);
      return osc;
    });

    const whine = ctx.createGain();
    whine.gain.value = 0.0001;
    whine.connect(bus);
    const whines = [1, 1.498].map((ratio) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = 1500 * ratio;
      osc.connect(whine);
      return osc;
    });

    // Schwebungen: Luftverwirbelung im Rauschen, Wummern im Grollen, leichtes Vibrato
    for (const [freq, depth, target] of [
      [0.37, 0.22, roarMod.gain],
      [0.23, 0.3, rumbleMod.gain],
      [4.7, 9, whines[0].frequency],
      [3.9, 12, whines[1].frequency],
    ] as const) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = freq;
      const amount = ctx.createGain();
      amount.gain.value = depth;
      lfo.connect(amount).connect(target);
      sources.push(lfo);
    }

    sources.push(brown, white, air, ...fans, ...whines);
    brown.start(t, Math.random() * 2);
    white.start(t, Math.random() * 1.5);
    air.start(t, Math.random() * 1.5);
    for (const src of sources) {
      if (src !== brown && src !== white && src !== air) src.start(t);
    }
    this.engine = { bus, rumbleLp, rumble, roarBp, roar, hiss, fans, fanLp, fan, whines, whine, sources, lastT: t, bump: 0 };
  }

  /** Jedes Frame während des Flugs. */
  engineLevel(state: EngineState) {
    const e = this.engine;
    const ctx = this.ctx;
    if (!e || !ctx) return;
    const t = ctx.currentTime;
    const { power: p, speed, reverse, drag } = state;
    const on = this.enabled ? 1 : 0;
    const level = (v: number) => 0.0001 + on * v;
    const tc = 0.18;
    e.bus.gain.setTargetAtTime(on ? 1 : 0.0001, t, 0.1);

    e.rumbleLp.frequency.setTargetAtTime(90 + p * 420 + reverse * 220, t, tc);
    e.rumble.gain.setTargetAtTime(level(0.05 + p * 0.5 + reverse * 0.3), t, tc);
    e.roarBp.frequency.setTargetAtTime(380 + p * 1700 - reverse * 180, t, tc);
    e.roar.gain.setTargetAtTime(level(0.012 + p * 0.17 + reverse * 0.1), t, tc);
    e.hiss.gain.setTargetAtTime(level(0.003 + drag * 0.045 + speed * 0.014), t, 0.3);

    // Fan und Turbine laufen mit Verzögerung hoch und runter (Trägheit)
    const f0 = 38 + p * 92;
    [1, 1.006, 2.004].forEach((ratio, i) => e.fans[i].frequency.setTargetAtTime(f0 * ratio, t, 0.45));
    e.fanLp.frequency.setTargetAtTime(280 + p * 1500, t, 0.45);
    e.fan.gain.setTargetAtTime(level(0.006 + p * 0.042), t, tc);
    const w0 = 1400 + p * 3000;
    [1, 1.498].forEach((ratio, i) => e.whines[i].frequency.setTargetAtTime(w0 * ratio, t, 0.55));
    e.whine.gain.setTargetAtTime(level(0.004 + 0.011 * Math.max(0, 1 - Math.abs(p - 0.4) * 1.6)), t, tc);

    // Fugen der Bahn: „ka-dunk“, immer schneller beim Startlauf, langsamer beim Ausrollen
    const dt = Math.min(0.1, Math.max(0, t - e.lastT));
    e.lastT = t;
    if (state.ground && speed > 0.004) {
      e.bump += dt * (0.8 + speed * 20);
      if (e.bump >= 1) {
        e.bump -= Math.floor(e.bump);
        this.runwayBump(0.05 + speed * 0.6);
      }
    }
  }

  private runwayBump(volume: number) {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime + 0.002;
    const v = Math.min(0.3, volume);
    for (const [at, k] of [
      [0, 1],
      [0.065, 0.7],
    ] as const) {
      this.tone(ctx, out, { type: "sine", freq: 78, endFreq: 42, at: t + at, peak: v * k, decay: 0.11 });
      this.burst(ctx, out, { at: t + at, duration: 0.05, peak: v * k * 0.45, filter: "lowpass", freq: 280 });
    }
  }

  /** Abstellen: Turbinen laufen hörbar aus, das Pfeifen sinkt. */
  engineStop(release = 2.4) {
    const e = this.engine;
    const ctx = this.ctx;
    if (!e || !ctx) return;
    this.engine = null;
    const t = ctx.currentTime;
    for (const osc of e.fans) osc.frequency.setTargetAtTime(14, t, release * 0.4);
    for (const osc of e.whines) osc.frequency.setTargetAtTime(240, t, release * 0.45);
    e.rumble.gain.setTargetAtTime(0.0001, t, release * 0.2);
    e.roar.gain.setTargetAtTime(0.0001, t, release * 0.15);
    e.hiss.gain.setTargetAtTime(0.0001, t, release * 0.2);
    e.bus.gain.setTargetAtTime(0.0001, t + release * 0.35, release * 0.3);
    for (const src of e.sources) src.stop(t + release * 1.6 + 0.2);
  }

  /** Abheben: tiefer Schub, Rumpeln hört auf, Fahrwerk fährt ein. */
  liftoff() {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime + 0.01;
    this.tone(ctx, out, { type: "sine", freq: 58, endFreq: 36, at: t, attack: 0.25, peak: 0.4, decay: 1.6 });
    this.burst(ctx, out, { at: t, duration: 1.4, peak: 0.09, filter: "bandpass", freq: 260, endFreq: 1100, q: 0.8 });
    const gear = t + 1.1;
    this.tone(ctx, out, { type: "sine", freq: 120, endFreq: 62, at: gear, peak: 0.22, decay: 0.2 });
    this.burst(ctx, out, { at: gear, duration: 0.09, peak: 0.1, filter: "bandpass", freq: 650, q: 1.2 });
    this.burst(ctx, out, { at: gear + 0.35, duration: 0.07, peak: 0.07, filter: "bandpass", freq: 900, q: 1.5 });
  }

  /** Landeanflug: Fahrwerk fährt aus — Klonk und mehr Fahrtwind. */
  gearDown() {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime + 0.01;
    this.tone(ctx, out, { type: "sine", freq: 105, endFreq: 55, at: t, peak: 0.2, decay: 0.22 });
    this.burst(ctx, out, { at: t, duration: 0.1, peak: 0.1, filter: "bandpass", freq: 520, q: 1.1 });
    this.burst(ctx, out, { at: t + 0.05, duration: 1.2, peak: 0.06, filter: "highpass", freq: 1800, endFreq: 3200 });
  }

  /** Aufsetzen: Rumms, zweimal Reifenquietschen, Qualm zischt. */
  touchdown() {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime + 0.005;
    this.tone(ctx, out, { type: "sine", freq: 88, endFreq: 36, at: t, peak: 0.65, decay: 0.34 });
    this.burst(ctx, out, { at: t, duration: 0.22, peak: 0.22, filter: "lowpass", freq: 520 });
    for (const [at, f, peak] of [
      [0.01, 2500, 0.24],
      [0.12, 2200, 0.18],
    ] as const) {
      this.burst(ctx, out, { at: t + at, duration: 0.13, peak, filter: "bandpass", freq: f, endFreq: f * 0.6, q: 9 });
    }
    this.burst(ctx, out, { at: t + 0.04, duration: 0.5, peak: 0.06, filter: "highpass", freq: 2600 });
  }

  /** „Pling“ in der Kabine — angekommen. */
  cabin() {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const soft = this.soft(ctx, out, 3600);
    const t = ctx.currentTime + 0.02;
    this.bell(ctx, soft, 1174.66, t, 0.17, 1.8);
  }
}

/** Eine Instanz für die ganze Seite — der Konstruktor fasst noch kein Web-Audio an. */
export const flightAudio = new FlightAudio();
