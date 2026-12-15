/** Tiny procedural sound kit (Web Audio) – no files to load. */
let ctx: AudioContext | null = null;
let muted = false;

const ac = () => {
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
};

interface ToneOpts {
  type?: OscillatorType;
  gain?: number;
  delay?: number;
  slide?: number;
}

function tone(freq: number, dur: number, { type = 'sine', gain = 0.12, delay = 0, slide }: ToneOpts = {}) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, gain: number, freq: number, delay = 0, q = 0.8) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

export const sound = {
  setMuted(m: boolean) {
    muted = m;
  },
  unlock() {
    ac();
  },
  /** option tapped; pitch climbs with progress */
  tap(step = 0) {
    tone(540 + step * 28, 0.05, { type: 'triangle', gain: 0.07 });
    noise(0.03, 0.08, 3000);
  },
  toggle(on: boolean) {
    tone(on ? 880 : 620, 0.06, { type: 'triangle', gain: 0.07 });
  },
  ok() {
    tone(784, 0.1, { gain: 0.1 });
    tone(1175, 0.16, { gain: 0.08, delay: 0.07 });
  },
  later() {
    tone(587, 0.11, { type: 'triangle', gain: 0.09 });
    tone(698, 0.14, { type: 'triangle', gain: 0.07, delay: 0.08 });
  },
  must() {
    tone(260, 0.18, { type: 'square', gain: 0.035, slide: 180 });
    tone(196, 0.2, { type: 'triangle', gain: 0.08, delay: 0.09 });
  },
  ask() {
    tone(660, 0.1, { gain: 0.09 });
    tone(880, 0.16, { gain: 0.08, delay: 0.09 });
    tone(740, 0.18, { gain: 0.06, delay: 0.2 });
  },
  out() {
    tone(392, 0.16, { type: 'triangle', gain: 0.09 });
    tone(330, 0.16, { type: 'triangle', gain: 0.09, delay: 0.13 });
    tone(262, 0.3, { type: 'triangle', gain: 0.09, delay: 0.26 });
  },
  badge() {
    [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.16, { type: 'triangle', gain: 0.07, delay: i * 0.06 }));
    tone(3136, 0.3, { gain: 0.03, delay: 0.26 });
  },
  land() {
    tone(1568, 0.07, { type: 'triangle', gain: 0.06 });
    noise(0.04, 0.12, 4000);
  },
  whoosh() {
    noise(0.22, 0.05, 1400, 0, 0.6);
  },
  stamp() {
    tone(110, 0.22, { gain: 0.32, slide: 45 });
    noise(0.12, 0.45, 700, 0, 0.7);
    noise(0.05, 0.25, 2600, 0.01);
  },
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.24, { type: 'triangle', gain: 0.09, delay: 0.35 + i * 0.09 }));
    tone(1319, 0.5, { gain: 0.06, delay: 0.75 });
  },
  sad() {
    tone(440, 0.2, { type: 'triangle', gain: 0.07, delay: 0.35 });
    tone(392, 0.3, { type: 'triangle', gain: 0.07, delay: 0.55 });
  },
};
