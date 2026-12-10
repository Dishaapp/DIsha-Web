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
 *  - cabin       heller „Pling“, wenn der Knopf „Flugpreis checken“ erscheint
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

      this.ctx = ctx;
      this.master = master;
      this.noise = noise;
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

  /* ---------------------------- Preis-Knopf ------------------------------ */

  /** Heller „Pling“ wie der Kabinen-Gong — der Preis-Knopf ist da. */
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
