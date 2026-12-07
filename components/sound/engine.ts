// MateffyOS soundscape, synthesized with Web Audio (no sound files):
// - dial-up modem handshake when the desktop "boots"
// - empty-office ambience on the desktop: room tone, computer fan, mains hum,
//   LED/CRT whine, the occasional hard-drive seek
// - a retro mechanical click for presses and a soft tick for hovers
// Everything is silent unless sound is enabled (the site's sound toggle).

type Ctx = AudioContext;

const DTMF: Record<string, [number, number]> = {
  "1": [697, 1209], "2": [697, 1336], "3": [697, 1477],
  "4": [770, 1209], "5": [770, 1336], "6": [770, 1477],
  "7": [852, 1209], "8": [852, 1336], "9": [852, 1477],
  "0": [941, 1336],
};

function noiseBuffer(ctx: Ctx, seconds: number, kind: "white" | "brown" = "white") {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === "white") d[i] = w;
    else {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    }
  }
  return buf;
}

class SoundEngine {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private white: AudioBuffer | null = null;
  private enabled = false;
  private ambience: { stop: () => void } | null = null;
  private wantAmbience = false;
  private dialTimer = 0;
  private lastHover = 0;

  private ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    this.white = noiseBuffer(this.ctx, 1);
    return this.ctx;
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (on) {
      const ctx = this.ensure();
      if (ctx.state === "suspended") void ctx.resume();
      if (this.wantAmbience && !this.ambience) this.boot();
    } else {
      this.stopAmbience(0.25);
      window.clearTimeout(this.dialTimer);
    }
  }

  /** Desktop scene on/off: dial-up, then the office ambience loops */
  setDesktop(on: boolean) {
    if (on === this.wantAmbience) return;
    this.wantAmbience = on;
    if (!on) {
      window.clearTimeout(this.dialTimer);
      this.stopAmbience(0.8);
      return;
    }
    if (this.enabled) this.boot();
  }

  private boot() {
    if (!this.enabled || this.ambience) return;
    // the office hum starts right away; the dial-up plays over it
    this.ambience = this.startAmbience();
    this.dialUp();
  }

  // ── one-shots ─────────────────────────────────────────────────────────────

  private tone(freqs: number[], start: number, len: number, gain: number, dest: AudioNode, type: OscillatorType = "sine") {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.008);
    g.gain.setValueAtTime(gain, start + len - 0.012);
    g.gain.linearRampToValueAtTime(0, start + len);
    g.connect(dest);
    for (const f of freqs) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.connect(g);
      o.start(start);
      o.stop(start + len + 0.02);
    }
  }

  private noise(start: number, len: number, gain: number, dest: AudioNode, opts: { bp?: number; q?: number; hp?: number } = {}) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.white;
    src.loop = true;
    let node: AudioNode = src;
    if (opts.bp) {
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = opts.bp;
      f.Q.value = opts.q ?? 1;
      node.connect(f);
      node = f;
    }
    if (opts.hp) {
      const f = ctx.createBiquadFilter();
      f.type = "highpass";
      f.frequency.value = opts.hp;
      node.connect(f);
      node = f;
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + len);
    node.connect(g);
    g.connect(dest);
    src.start(start, Math.random());
    src.stop(start + len + 0.02);
  }

  /** ~3s modem handshake through a telephone-band filter; returns its length */
  private dialUp(): number {
    const ctx = this.ensure();
    const t0 = ctx.currentTime + 0.05;
    // telephone line: 300–3400 Hz, a bit of saturation-free loudness
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 300;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3400;
    const line = ctx.createGain();
    line.gain.value = 0.16;
    hp.connect(lp).connect(line).connect(this.master!);
    const out = hp;

    let t = t0;
    // dial tone
    this.tone([350, 440], t, 0.32, 0.5, out);
    t += 0.38;
    // dial the number
    for (const d of "4917022") {
      this.tone(DTMF[d], t, 0.065, 0.55, out);
      t += 0.1;
    }
    t += 0.12;
    // answer tone with phase-reversal "clicks"
    this.tone([2100], t, 0.42, 0.42, out);
    this.tone([2100], t + 0.45, 0.2, 0.42, out);
    t += 0.7;
    // V.8 bleeps: alternating two-tone chirps
    for (let i = 0; i < 6; i++) {
      this.tone([i % 2 ? 1650 : 1850], t, 0.05, 0.35, out, "square");
      t += 0.055;
    }
    // ranging bongs
    this.tone([980, 1180], t, 0.16, 0.32, out);
    t += 0.18;
    this.tone([1200, 2400], t, 0.12, 0.3, out);
    t += 0.15;
    // scrambled data hiss with a fast flutter, fading out
    const hissStart = t;
    const hiss = ctx.createGain();
    hiss.gain.setValueAtTime(0, hissStart);
    hiss.gain.linearRampToValueAtTime(0.9, hissStart + 0.05);
    hiss.gain.setValueAtTime(0.9, hissStart + 0.75);
    hiss.gain.linearRampToValueAtTime(0, hissStart + 1.05);
    const flutter = ctx.createOscillator();
    flutter.type = "square";
    flutter.frequency.value = 23;
    const flutterGain = ctx.createGain();
    flutterGain.gain.value = 0.35;
    flutter.connect(flutterGain).connect(hiss.gain);
    hiss.connect(out);
    const src = ctx.createBufferSource();
    src.buffer = this.white;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;
    bp.Q.value = 0.7;
    src.connect(bp).connect(hiss);
    src.start(hissStart);
    src.stop(hissStart + 1.1);
    flutter.start(hissStart);
    flutter.stop(hissStart + 1.1);
    this.tone([1750], hissStart + 0.1, 0.6, 0.12, out, "sawtooth");
    return hissStart + 1.1 - t0 + 0.05;
  }

  /** Retro mechanical click for presses */
  click() {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.002;
    const g = ctx.createGain();
    g.gain.value = 0.22;
    g.connect(this.master!);
    // the "clack": a short bright noise burst
    this.noise(t, 0.028, 0.9, g, { bp: 2600, q: 1.2 });
    // the "tick" of the switch bottoming out
    this.noise(t + 0.012, 0.012, 0.5, g, { bp: 5200, q: 2 });
    // body thump
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.05);
    og.gain.setValueAtTime(0.5, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(og).connect(g);
    o.start(t);
    o.stop(t + 0.07);
  }

  /** Soft tick when hovering something clickable */
  hover() {
    if (!this.enabled || !this.ctx) return;
    const now = performance.now();
    if (now - this.lastHover < 45) return;
    this.lastHover = now;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.002;
    const g = ctx.createGain();
    g.gain.value = 0.07;
    g.connect(this.master!);
    this.noise(t, 0.012, 0.6, g, { bp: 4200, q: 3 });
    this.tone([2350], t, 0.018, 0.25, g, "triangle");
  }

  /** Bubbly "pop" when the desktop assistant (Clippo) appears */
  pop() {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.002;
    const g = ctx.createGain();
    g.gain.value = 0.16;
    g.connect(this.master!);
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(420, t);
    o.frequency.exponentialRampToValueAtTime(1250, t + 0.07);
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(0.9, t + 0.008);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    o.connect(og).connect(g);
    o.start(t);
    o.stop(t + 0.12);
    this.tone([1880], t + 0.075, 0.035, 0.18, g, "triangle");
  }

  /** Three shrill smoke-detector beeps (Clippo's fire easter egg) */
  smokeAlarm() {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.value = 0.07;
    g.connect(this.master!);
    for (let i = 0; i < 3; i++) this.tone([3150], ctx.currentTime + 0.02 + i * 0.32, 0.18, 0.8, g, "square");
  }

  // ── ambience ──────────────────────────────────────────────────────────────

  private startAmbience() {
    const ctx = this.ensure();
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);
    bus.connect(this.master!);
    const stops: Array<() => void> = [];
    const loopNoise = (kind: "white" | "brown", filter: BiquadFilterType, freq: number, q: number, gain: number) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(ctx, 3, kind);
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = filter;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(f).connect(g).connect(bus);
      src.start();
      stops.push(() => src.stop());
      return g;
    };
    const osc = (freq: number, gain: number, type: OscillatorType = "sine") => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gain;
      o.connect(g).connect(bus);
      o.start();
      stops.push(() => o.stop());
      return o;
    };

    // empty room / air handling
    loopNoise("brown", "lowpass", 380, 0.5, 0.05);
    // PC fan: band of noise around the blade frequency + a wobbling tone
    const fanNoise = loopNoise("white", "bandpass", 210, 3.5, 0.022);
    const fan = osc(118, 0.01, "triangle");
    const wobble = ctx.createOscillator();
    wobble.frequency.value = 0.27;
    const wobbleDepth = ctx.createGain();
    wobbleDepth.gain.value = 1.6;
    wobble.connect(wobbleDepth).connect(fan.frequency);
    const wobbleVol = ctx.createGain();
    wobbleVol.gain.value = 0.006;
    wobble.connect(wobbleVol).connect(fanNoise.gain);
    wobble.start();
    stops.push(() => wobble.stop());
    // 50 Hz mains hum (Germany) with harmonics
    osc(50, 0.006);
    osc(100, 0.004);
    osc(150, 0.0018);
    // LED driver / fluorescent buzz and the CRT's flyback whine
    loopNoise("white", "bandpass", 120, 12, 0.012);
    osc(9850, 0.0012);
    osc(15734, 0.0007);

    // occasional hard-drive seeks
    let seekTimer = 0;
    const seek = () => {
      const n = 2 + Math.floor(Math.random() * 4);
      let t = ctx.currentTime + 0.01;
      for (let i = 0; i < n; i++) {
        this.noise(t, 0.006, 0.55, bus, { bp: 3200 + Math.random() * 1600, q: 4 });
        t += 0.035 + Math.random() * 0.05;
      }
      seekTimer = window.setTimeout(seek, 2500 + Math.random() * 6500);
    };
    seekTimer = window.setTimeout(seek, 1800);

    return {
      stop: () => {
        window.clearTimeout(seekTimer);
        const t = ctx.currentTime;
        bus.gain.cancelScheduledValues(t);
        bus.gain.setValueAtTime(bus.gain.value, t);
        bus.gain.linearRampToValueAtTime(0, t + 0.8);
        window.setTimeout(() => {
          stops.forEach((s) => s());
          bus.disconnect();
        }, 900);
      },
    };
  }

  private stopAmbience(_fade: number) {
    this.ambience?.stop();
    this.ambience = null;
  }
}

export const sound = new SoundEngine();

// Dev-only handle for debugging in the console
if (import.meta.env.DEV && typeof window !== "undefined") (window as unknown as { __sound: SoundEngine }).__sound = sound;
