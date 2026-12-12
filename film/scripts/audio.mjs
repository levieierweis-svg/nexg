// Synthesises the film's soundtrack (120 BPM groove + picture-synced SFX) to public/soundtrack.wav.
// No samples: every sound is generated here.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;
const DUR = 30;
const N = SR * DUR;
const BEAT = 0.5; // 120 BPM
const L = new Float32Array(N);
const R = new Float32Array(N);

let seed = 7;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rnd() * 2 - 1;
const bt = (beat) => (beat - 1) * BEAT; // beats are numbered from 1

const add = (t, len, fn, pan = 0) => {
  const start = Math.floor(t * SR);
  const count = Math.floor(len * SR);
  const gl = Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < count; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= N) continue;
    const v = fn(i / SR, i);
    L[idx] += v * gl * 1.414;
    R[idx] += v * gr * 1.414;
  }
};

// One-pole filters with state, returned as closures.
const lowpass = (cut) => {
  let y = 0;
  return (x, c = cut) => {
    const a = 1 - Math.exp((-2 * Math.PI * c) / SR);
    y += a * (x - y);
    return y;
  };
};
const highpass = (cut) => {
  const lp = lowpass(cut);
  return (x, c = cut) => x - lp(x, c);
};

const kick = (t, gain = 1) =>
  add(t, 0.4, (s) => {
    const f = 46 + 130 * Math.exp(-s * 28);
    const ph = 2 * Math.PI * (46 * s + (130 / 28) * (1 - Math.exp(-s * 28)));
    return gain * 0.95 * Math.sin(ph) * Math.exp(-s * 9) + (f > 150 ? 0.1 * noise() : 0);
  });

const clap = (t, gain = 1) => {
  const hp = highpass(900);
  add(t, 0.25, (s) => {
    const burst = Math.exp(-((s % 0.011) * 260)) * (s < 0.033 ? 1 : 0) + Math.exp(-(s - 0.03) * 22) * (s >= 0.03 ? 1 : 0);
    return gain * 0.38 * hp(noise()) * burst;
  });
};

const hat = (t, gain = 1, open = false) => {
  const hp = highpass(7000);
  add(t, open ? 0.22 : 0.06, (s) => gain * 0.16 * hp(noise()) * Math.exp(-s * (open ? 16 : 70)), 0.25);
};

const bass = (t, freq, len, gain = 1) => {
  const lp = lowpass(500);
  add(t, len, (s) => {
    const saw = 2 * ((s * freq) % 1) - 1;
    const sub = Math.sin(2 * Math.PI * freq * s);
    const env = Math.min(1, s * 200) * Math.exp(-s * 5) * (s > len - 0.02 ? (len - s) / 0.02 : 1);
    return gain * env * (0.42 * sub + 0.2 * lp(saw, 300 + 900 * Math.exp(-s * 12)));
  });
};

const stab = (t, freqs, gain = 1) => {
  const lp = lowpass(3000);
  add(t, 0.5, (s) => {
    let v = 0;
    for (const f of freqs) v += 2 * ((s * f) % 1) - 1 + (2 * ((s * f * 1.006) % 1) - 1);
    return gain * 0.045 * lp(v, 600 + 3500 * Math.exp(-s * 9)) * Math.exp(-s * 6) * Math.min(1, s * 300);
  });
};

// Low boom with a noise crack: letter slams and big hits.
const impact = (t, pitch = 50, gain = 1) => {
  const lp = lowpass(2500);
  add(t, 1.2, (s) => {
    const ph = 2 * Math.PI * (pitch * s + (90 / 14) * (1 - Math.exp(-s * 14)));
    return gain * (0.9 * Math.sin(ph) * Math.exp(-s * 4.5) + 0.35 * lp(noise()) * Math.exp(-s * 18));
  });
};

// Filtered-noise sweep that peaks at t.
const whoosh = (t, len = 0.4, gain = 1, pan = 0) => {
  const lp = lowpass(800);
  const hp = highpass(300);
  add(t - len, len + 0.15, (s) => {
    const p = s / len;
    const env = p < 1 ? p * p * p : Math.exp(-(s - len) * 30);
    return gain * 0.4 * hp(lp(noise(), 500 + 7000 * Math.min(1, p) ** 2)) * env;
  }, pan);
};

const riser = (t, len, gain = 1) => {
  const lp = lowpass(800);
  add(t - len, len, (s) => {
    const p = s / len;
    const f = 180 * 2 ** (p * 2.5);
    const tone = Math.sin(2 * Math.PI * f * s) * 0.25;
    return gain * p * p * (0.35 * lp(noise(), 400 + 9000 * p * p) + tone * 0.6);
  });
};

const click = (t, gain = 1) =>
  add(t, 0.05, (s) => gain * 0.5 * Math.sin(2 * Math.PI * 2200 * s) * Math.exp(-s * 160) + gain * 0.2 * noise() * Math.exp(-s * 400));

const tick = (t, freq, gain = 1, pan = 0) =>
  add(t, 0.35, (s) => gain * 0.3 * (Math.sin(2 * Math.PI * freq * s) + 0.4 * Math.sin(2 * Math.PI * freq * 2.01 * s)) * Math.exp(-s * 14) + gain * 0.25 * noise() * Math.exp(-s * 300), pan);

// Bright swell for the wave reveal.
const bloom = (t, gain = 1) => {
  const lp = lowpass(2000);
  add(t, 1.6, (s) => {
    let v = 0;
    for (const f of [220, 277.18, 329.63, 440, 659.26]) v += Math.sin(2 * Math.PI * f * s * (1 + 0.002 * Math.sin(s * 30)));
    return gain * (0.07 * v * Math.min(1, s * 12) * Math.exp(-s * 2.2) + 0.3 * lp(noise(), 6000 * Math.exp(-s * 3)) * Math.exp(-s * 5));
  });
};

// ---- Arrangement -----------------------------------------------------------

const A1 = 55;
const NOTES = { a: A1, c: A1 * 2 ** (3 / 12), d: A1 * 2 ** (5 / 12), e: A1 * 2 ** (7 / 12), g: A1 * 2 ** (10 / 12), f: A1 * 2 ** (8 / 12) };
const bar = ["a", "a", "a", "c", "a", "a", "g", "e"]; // eighth notes
const bar2 = ["f", "f", "f", "a", "g", "g", "e", "g"];

const groove = (fromBeat, toBeat, { drums = true, claps = true, hats = true, bassOn = true, gain = 1 } = {}) => {
  for (let b = fromBeat; b <= toBeat; b++) {
    const t = bt(b);
    const idx = (b - fromBeat) % 8;
    const pattern = Math.floor((b - fromBeat) / 4) % 2 === 0 ? bar : bar2;
    if (drums) kick(t, gain);
    if (claps && (b - fromBeat) % 2 === 1) clap(t, gain);
    if (hats) {
      hat(t + BEAT / 2, gain, (b - fromBeat) % 4 === 3);
      hat(t + BEAT / 4, gain * 0.45);
      hat(t + (3 * BEAT) / 4, gain * 0.45);
    }
    if (bassOn) {
      bass(t, NOTES[pattern[(idx * 2) % 8]], BEAT / 2 - 0.01, gain);
      bass(t + BEAT / 2, NOTES[pattern[(idx * 2 + 1) % 8]] * 2, BEAT / 2 - 0.01, gain * 0.8);
    }
  }
};

// 0–3 s: four letter slams, the lock, the burst.
[52, 46, 58, 40].forEach((p, i) => {
  whoosh(bt(i + 1), 0.22, 0.8, i % 2 ? 0.5 : -0.5);
  impact(bt(i + 1), p, 0.9);
});
impact(bt(5), 44, 1);
stab(bt(5), [220, 329.63, 440], 1.2);
riser(bt(7), 0.5, 0.9);
impact(bt(6), 60, 0.5);

// 3–7 s: zooms and icons.
groove(7, 14);
[7, 8, 9].forEach((b) => whoosh(bt(b), 0.25, 0.9));
[0, 1, 2, 3, 4, 5].forEach((i) => tick(bt(10) + i * (BEAT / 2), 660 * 2 ** (i / 6), 0.5, i % 2 ? 0.4 : -0.4));
whoosh(bt(15), 0.9, 1.3);

// 7–11 s: product demos.
groove(15, 22);
[15, 16, 17, 18, 19, 20].forEach((b, i) => whoosh(bt(b), 0.2, 0.6, i % 2 ? 0.5 : -0.5));
impact(bt(21), 48, 0.8);
stab(bt(21), [220, 261.63, 329.63], 1.2);
whoosh(bt(23), 0.5, 1);

// 11–16 s: the picker. Drums drop out, then the wave brings them back.
groove(23, 26, { drums: false, claps: false, gain: 0.7 });
kick(bt(23), 0.8);
click(bt(24), 0.8);
click(bt(25), 1);
riser(bt(27), 1, 1.1);
click(bt(27), 1.2);
impact(bt(27), 42, 1);
bloom(bt(27), 1.2);
groove(27, 30);
riser(bt(32), 1, 0.8);
whoosh(bt(32), 0.9, 1.1);
kick(bt(31), 1);
impact(bt(32), 50, 0.9);
stab(bt(32), [220, 329.63, 440, 554.37], 1.3);

// 16–19 s: materials, then four taps.
groove(33, 34, { claps: false });
[0, 1, 2].forEach((i) => whoosh(bt(33) + 0.12 + i * 0.17, 0.15, 0.7, i - 1));
groove(35, 38, { hats: false, claps: false, bassOn: false });
[35, 36, 37, 38].forEach((b, i) => {
  tick(bt(b), 523.25 * 2 ** ([0, 3, 7, 12][i] / 12), 1.1, i % 2 ? 0.45 : -0.45);
  bass(bt(b), NOTES.a * 2 ** ([0, 3, 7, 12][i] / 12), 0.4, 0.9);
});
riser(bt(39), 0.5, 0.8);

// 19–27 s: feature hits, full groove.
groove(39, 54);
[39, 43, 47, 51].forEach((b, i) => {
  whoosh(bt(b), 0.3, 1, i % 2 ? 0.4 : -0.4);
  impact(bt(b), 46, 0.6);
  stab(bt(b), [[220, 329.63, 440], [174.61, 261.63, 349.23], [196, 293.66, 392], [220, 329.63, 523.25]][i], 1.3);
  stab(bt(b + 2), [[220, 329.63, 440], [174.61, 261.63, 349.23], [196, 293.66, 392], [220, 329.63, 523.25]][i], 0.7);
});
riser(bt(55), 1.5, 1.1);

// 27–30 s: no drums. Three word hits, the logo sweep, a long tail.
impact(bt(55), 40, 1.2);
tick(bt(55), 440, 0.5);
impact(bt(55) + 0.25, 55, 0.5);
impact(bt(56), 48, 0.7);
whoosh(bt(57.5), 0.6, 1);
impact(bt(57.5), 42, 1);
bloom(bt(57.5), 1);
add(bt(55), 2.9, (s) => 0.16 * Math.sin(2 * Math.PI * 55 * s) * Math.exp(-s * 1.1));

// ---- Master ---------------------------------------------------------------

// A short feedback delay for width, then soft clipping and an end fade.
const dl = Math.floor(0.375 * SR);
for (let i = dl; i < N; i++) {
  L[i] += 0.16 * R[i - dl];
  R[i] += 0.16 * L[i - dl];
}
const fadeStart = N - Math.floor(0.25 * SR);
const pcm = Buffer.alloc(44 + N * 4);
pcm.write("RIFF", 0);
pcm.writeUInt32LE(36 + N * 4, 4);
pcm.write("WAVEfmt ", 8);
pcm.writeUInt32LE(16, 16);
pcm.writeUInt16LE(1, 20);
pcm.writeUInt16LE(2, 22);
pcm.writeUInt32LE(SR, 24);
pcm.writeUInt32LE(SR * 4, 28);
pcm.writeUInt16LE(4, 32);
pcm.writeUInt16LE(16, 34);
pcm.write("data", 36);
pcm.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const fade = i > fadeStart ? (N - i) / (N - fadeStart) : 1;
  const l = Math.tanh(L[i] * 0.9) * 0.89 * fade;
  const r = Math.tanh(R[i] * 0.9) * 0.89 * fade;
  pcm.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
  pcm.writeInt16LE(Math.round(r * 32767), 46 + i * 4);
}
const out = join(dirname(fileURLToPath(import.meta.url)), "../public/soundtrack.wav");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, pcm);
console.log("wrote", out);
