import type { Act } from "./night.ts";

/** Night sounds, made in code. Nothing plays until someone asks for it. */
export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private nextKnock = 0;
  private nextWork = 0;

  get on(): boolean {
    return this.out !== null && this.out.gain.value > 0;
  }

  toggle(): boolean {
    if (!this.context) this.start();
    const { context, out } = this;
    if (!context || !out) return false;
    const next = out.gain.value > 0 ? 0 : 0.5;
    out.gain.value = next;
    if (next) void context.resume();
    else void context.suspend();
    return next > 0;
  }

  /** The page is hidden or back. */
  rest(hidden: boolean): void {
    if (!this.on || !this.context) return;
    void (hidden ? this.context.suspend() : this.context.resume());
  }

  private start(): void {
    const context = new AudioContext();
    const out = context.createGain();
    out.gain.value = 0;
    out.connect(context.destination);
    const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.context = context;
    this.out = out;
    this.noise = noise;
    for (const [pitch, chirp] of [[4200, 13], [4650, 17]] as const) this.cricket(pitch, chirp);
  }

  private cricket(pitch: number, chirp: number): void {
    const { context, out } = this;
    if (!context || !out) return;
    const tone = context.createOscillator();
    tone.frequency.value = pitch;
    const volume = context.createGain();
    volume.gain.value = 0.006;
    for (const [rate, depth] of [[chirp, 0.006], [0.7 + chirp / 40, 0.004]] as const) {
      const wobble = context.createOscillator();
      wobble.frequency.value = rate;
      const amount = context.createGain();
      amount.gain.value = depth;
      wobble.connect(amount).connect(volume.gain);
      wobble.start();
    }
    tone.connect(volume).connect(out);
    tone.start();
  }

  private hit(at: number, type: BiquadFilterType, pitch: number, volume: number, fade: number, sharp = 1): void {
    const { context, out, noise } = this;
    if (!context || !out || !noise) return;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = pitch;
    filter.Q.value = sharp;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + fade);
    source.connect(filter).connect(gain).connect(out);
    source.start(at, Math.random() * 0.5, fade + 0.05);
  }

  /** `busy` is how the gate compares with its busiest five minutes that day, 0 to 1. */
  play(acts: ReadonlySet<Act>, busy: number): void {
    const { context } = this;
    if (!context || !this.on || context.state !== "running") return;
    const now = context.currentTime;
    if (acts.has("knock") && now >= this.nextKnock) {
      const gap = 0.16;
      for (let i = 0; i < 3; i++) this.hit(now + i * gap, "bandpass", 190 + Math.random() * 60, 2.2, 0.11, 5);
      this.nextKnock = now + 0.8 + (1 - busy) * 2.6;
    }
    if (now >= this.nextWork) {
      if (acts.has("dig")) this.hit(now, "bandpass", 900, 0.32, 0.24, 0.8);
      if (acts.has("sweep")) this.hit(now + 0.25, "highpass", 3200, 0.07, 0.3);
      if (acts.has("lock")) for (const wait of [0.5, 0.58]) this.hit(now + wait, "bandpass", 3600, 0.5, 0.05, 14);
      if (acts.has("box")) this.hit(now + 0.7, "lowpass", 130, 2.4, 0.22);
      this.nextWork = now + 1.5;
    }
  }
}
