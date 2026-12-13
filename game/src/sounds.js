// Every sound is synthesized with WebAudio — no audio files, no network.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = "sine", gain = 0.12, slideTo = null, delay = 0 } = {}) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.1, freq = 800, q = 0.8, delay = 0, slideTo = null } = {}) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(freq, t0);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  filter.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.45, { gain: 0.08, freq: 500, slideTo: 1800, q: 1.4 }); },
  splash(big = false) {
    noise(big ? 0.5 : 0.28, { gain: big ? 0.16 : 0.1, freq: 900, slideTo: 300, q: 0.6 });
    tone(320, 0.18, { type: "sine", gain: 0.05, slideTo: 140 });
  },
  nibble() { tone(880, 0.07, { type: "triangle", gain: 0.05 }); },
  bite() {
    tone(1175, 0.12, { type: "triangle", gain: 0.14 });
    tone(1568, 0.16, { type: "triangle", gain: 0.14, delay: 0.09 });
  },
  hook() { noise(0.2, { gain: 0.12, freq: 1400, slideTo: 500 }); tone(520, 0.15, { gain: 0.08, slideTo: 880 }); },
  reelTick() { tone(1900, 0.03, { type: "square", gain: 0.018 }); },
  strain() { tone(140, 0.2, { type: "sawtooth", gain: 0.03, slideTo: 110 }); },
  snap() { noise(0.15, { gain: 0.18, freq: 2600, q: 2 }); tone(900, 0.3, { gain: 0.08, slideTo: 180 }); },
  escape() { tone(660, 0.35, { type: "triangle", gain: 0.09, slideTo: 330 }); },
  caught(rarity = 0) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f * (1 + rarity * 0.06), 0.22, { type: "triangle", gain: 0.11, delay: i * 0.09 }));
    if (rarity >= 2) [1319, 1568].forEach((f, i) => tone(f, 0.3, { type: "sine", gain: 0.1, delay: 0.38 + i * 0.11 }));
  },
  coin() { tone(1568, 0.09, { type: "square", gain: 0.045 }); tone(2093, 0.16, { type: "square", gain: 0.045, delay: 0.07 }); },
  buy() { sfx.coin(); tone(784, 0.14, { type: "triangle", gain: 0.09, delay: 0.12 }); },
  denied() { tone(220, 0.16, { type: "square", gain: 0.05 }); tone(185, 0.2, { type: "square", gain: 0.05, delay: 0.12 }); },
  quest() { [784, 988, 1175].forEach((f, i) => tone(f, 0.2, { type: "triangle", gain: 0.1, delay: i * 0.08 })); },
  dayEnd() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.4, { type: "sine", gain: 0.09, delay: i * 0.16 })); },
  click() { tone(700, 0.05, { type: "triangle", gain: 0.05 }); },
};
