/**
 * Spielautomaten-Sounds, komplett per Web Audio synthetisiert — keine
 * Audiodateien, nichts zu laden, keine Lizenzfragen.
 *
 *  - start()  Hebel-„Klonk" + aufsteigendes Rauschen beim Losdrehen
 *  - tick()   Klicken jeder Position, die an der Gewinnlinie vorbeiläuft
 *  - stop(i)  Einrasten der Zeile + Glocke, je Zeile einen Ton höher
 *
 * Browser erlauben Ton erst nach einer Nutzergeste: `unlock()` muss im
 * Klick-/Tasten-Handler laufen. Auf iOS spielt Web Audio sonst nur bei
 * ausgeschaltetem Stummschalter — `audioSession.type = "playback"` (Safari
 * 16.4+) hebt das auf.
 */

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };
type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

const BELL_NOTES = [1046.5, 1318.5, 1568, 2093, 2637]; // C6 E6 G6 C7 E7

export class SlotAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private lastTick = 0;
  private volume = 0.85;
  enabled = true;

  /** Im Event-Handler aufrufen — erzeugt bzw. weckt den AudioContext. */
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
      compressor.threshold.value = -12;
      compressor.knee.value = 10;
      compressor.ratio.value = 5;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.15;

      const master = ctx.createGain();
      master.gain.value = this.volume;
      master.connect(compressor).connect(ctx.destination);

      const length = Math.floor(ctx.sampleRate * 1.2);
      const noise = ctx.createBuffer(1, length, ctx.sampleRate);
      const channel = noise.getChannelData(0);
      for (let i = 0; i < length; i += 1) channel[i] = Math.random() * 2 - 1;

      this.ctx = ctx;
      this.master = master;
      this.noise = noise;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setVolume(volume: number) {
    this.volume = volume;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.02);
    }
  }

  private ready(): { ctx: AudioContext; out: GainNode } | null {
    if (!this.enabled || !this.ctx || !this.master) return null;
    return { ctx: this.ctx, out: this.master };
  }

  /** Oszillator mit exponentiell abfallender Hüllkurve. */
  private tone(
    ctx: AudioContext,
    out: AudioNode,
    {
      type,
      freq,
      endFreq,
      at,
      attack = 0.003,
      peak,
      decay,
    }: {
      type: OscillatorType;
      freq: number;
      endFreq?: number;
      at: number;
      attack?: number;
      peak: number;
      decay: number;
    },
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, at + decay);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + attack + decay + 0.05);
  }

  /** Gefiltertes Rauschen (Klick, Wusch). */
  private burst(
    ctx: AudioContext,
    out: AudioNode,
    {
      at,
      duration,
      peak,
      filter,
      freq,
      endFreq,
      q = 1,
    }: {
      at: number;
      duration: number;
      peak: number;
      filter: BiquadFilterType;
      freq: number;
      endFreq?: number;
      q?: number;
    },
  ) {
    if (!this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const biquad = ctx.createBiquadFilter();
    biquad.type = filter;
    biquad.Q.value = q;
    biquad.frequency.setValueAtTime(freq, at);
    if (endFreq) biquad.frequency.exponentialRampToValueAtTime(endFreq, at + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.01, duration / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    src.connect(biquad).connect(gain).connect(out);
    src.start(at, Math.random() * 0.5);
    src.stop(at + duration + 0.05);
  }

  start() {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime + 0.005;
    // Hebel rastet ein
    this.tone(ctx, out, { type: "sine", freq: 180, endFreq: 55, at: t, peak: 0.55, decay: 0.2 });
    this.burst(ctx, out, { at: t, duration: 0.05, peak: 0.35, filter: "bandpass", freq: 1800, q: 0.8 });
    // Walzen laufen an
    this.burst(ctx, out, {
      at: t + 0.04,
      duration: 0.55,
      peak: 0.16,
      filter: "bandpass",
      freq: 350,
      endFreq: 2600,
      q: 1.4,
    });
  }

  tick() {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const now = ctx.currentTime;
    // Mehrere Walzen gleichzeitig → nicht öfter als ~35× pro Sekunde klicken.
    if (now - this.lastTick < 0.028) return;
    this.lastTick = now;
    const freq = 2100 + Math.random() * 500;
    this.tone(ctx, out, { type: "square", freq, at: now, attack: 0.001, peak: 0.07, decay: 0.028 });
    this.burst(ctx, out, { at: now, duration: 0.02, peak: 0.12, filter: "highpass", freq: 3500 });
  }

  stop(index: number) {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const t = ctx.currentTime + 0.002;
    // Einrasten
    this.tone(ctx, out, { type: "sine", freq: 120, endFreq: 48, at: t, peak: 0.6, decay: 0.16 });
    this.burst(ctx, out, { at: t, duration: 0.035, peak: 0.4, filter: "bandpass", freq: 2200, q: 0.7 });
    // Glocke mit leicht inharmonischen Obertönen
    const base = BELL_NOTES[Math.min(index, BELL_NOTES.length - 1)];
    const partials: Array<[number, number, number]> = [
      [1, 0.28, 0.9],
      [2.01, 0.1, 0.6],
      [3.02, 0.05, 0.35],
      [4.2, 0.025, 0.2],
    ];
    for (const [ratio, peak, decay] of partials) {
      this.tone(ctx, out, { type: "sine", freq: base * ratio, at: t + 0.015, peak, decay });
    }
  }

  /**
   * Dezenter Abschluss, wenn alle Zeilen stehen: ein weiches Dur-Arpeggio
   * (C5 E5 G5 C6) aus reinen Sinustönen, gedämpft per Tiefpass. Bewusst
   * tiefer und leiser als die Glocken — keine Fanfare, kein Münzregen.
   */
  success() {
    const r = this.ready();
    if (!r) return;
    const { ctx, out } = r;
    const soft = ctx.createBiquadFilter();
    soft.type = "lowpass";
    soft.frequency.value = 2400;
    soft.connect(out);

    // Erst nach dem Ausklingen der letzten Glocke.
    const t = ctx.currentTime + 0.35;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const at = t + i * 0.11;
      this.tone(ctx, soft, { type: "sine", freq, at, attack: 0.012, peak: 0.1, decay: 1.1 });
      this.tone(ctx, soft, { type: "sine", freq: freq * 2, at, attack: 0.012, peak: 0.02, decay: 0.5 });
    });
  }
}

/** Eine Instanz für die ganze Seite — der Konstruktor fasst noch kein Web-Audio an. */
export const slotAudio = new SlotAudio();
