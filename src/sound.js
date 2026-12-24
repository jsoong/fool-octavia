import { lite } from './base.js';
import { fx } from './state.js';

// ---------- sound, all made here ----------
export let A = null,
  master;
export function audio() {
  if (lite) return;
  if (A) {
    A.resume?.();
    return;
  }
  try {
    A = new (window.AudioContext || window.webkitAudioContext)();
    master = A.createGain();
    master.gain.value = fx.mute ? 0 : 0.5;
    master.connect(A.destination);
    const n = A.createBufferSource(),
      b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = b;
    n.loop = true;
    const f = A.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 620;
    f.Q.value = 0.6;
    audio.crowd = A.createGain();
    audio.crowd.gain.value = 0.02;
    n.connect(f).connect(audio.crowd).connect(master);
    n.start();
    audio.noise = b;
  } catch {
    A = null;
  }
}
const tone = (f, d, o = {}) => {
  if (!A) return;
  const t = A.currentTime + (o.at || 0),
    s = A.createOscillator(),
    g = A.createGain();
  s.type = o.type || 'sine';
  s.frequency.setValueAtTime(f, t);
  if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.v || 0.3, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(g).connect(master);
  s.start(t);
  s.stop(t + d + 0.05);
};
const hiss = (d, f, v, o = {}) => {
  if (!A) return;
  const t = A.currentTime + (o.at || 0),
    s = A.createBufferSource(),
    g = A.createGain(),
    q = A.createBiquadFilter();
  s.buffer = audio.noise;
  q.type = o.type || 'bandpass';
  q.frequency.setValueAtTime(f, t);
  if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(q).connect(g).connect(master);
  s.start(t, Math.random());
  s.stop(t + d + 0.05);
};
const crowdUp = (v, d) => {
  if (!A) return;
  const g = audio.crowd.gain,
    t = A.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(v, t + 0.09);
  g.exponentialRampToValueAtTime(0.02, t + d);
};
export const SFX = {
  kick() {
    tone(170, 0.16, { to: 48, v: 0.8 });
    hiss(0.05, 1800, 0.3);
  },
  goal(c) {
    hiss(0.32, 3200, 0.28, { to: 900 });
    crowdUp(0.34, 1.3);
    [0, 4, 7].forEach((n, i) =>
      tone(392 * 2 ** ((n + Math.min(c, 10)) / 12), 0.26, { type: 'triangle', v: 0.2, at: i * 0.06 }),
    );
  },
  save() {
    tone(230, 0.13, { type: 'square', to: 85, v: 0.24 });
    hiss(0.09, 900, 0.7, { type: 'lowpass' });
    crowdUp(0.13, 0.8);
    [0, -3, -7].forEach((n, i) =>
      tone(300 * 2 ** (n / 12), 0.2, { type: 'triangle', v: 0.15, at: 0.1 + i * 0.1 }),
    );
  },
  star() {
    [0, 7, 12, 19].forEach((n, i) => tone(784 * 2 ** (n / 12), 0.3, { v: 0.14, at: i * 0.055 }));
  },
  glove() {
    tone(150, 0.34, { to: 620, type: 'triangle', v: 0.3 });
    hiss(0.1, 1200, 0.4, { at: 0.28 });
  },
  beat() {
    tone(62, 0.13, { v: 0.8 });
    tone(55, 0.15, { v: 0.6, at: 0.17 });
  },
  tick() {
    tone(1250, 0.035, { type: 'square', v: 0.05 });
  },
  win() {
    [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => {
      tone(392 * 2 ** (n / 12), 0.5, { type: 'triangle', v: 0.22, at: i * 0.1 });
      tone(196 * 2 ** (n / 12), 0.5, { v: 0.14, at: i * 0.1 });
    });
    crowdUp(0.5, 4);
  },
  ink() {
    hiss(0.3, 500, 0.8, { type: 'lowpass', to: 90 });
    tone(130, 0.25, { to: 50, v: 0.4 });
  },
  burst() {
    hiss(0.08, 2600, 0.8, { type: 'highpass' });
    tone(620, 0.12, { to: 160, v: 0.3 });
  },
  round() {
    [0, 7, 12].forEach((n, i) =>
      tone(294 * 2 ** (n / 12), 0.22, { type: 'sawtooth', v: 0.07, at: i * 0.09 }),
    );
  },
  heart() {
    [0, 5, 9, 12].forEach((n, i) =>
      tone(523 * 2 ** (n / 12), 0.26, { type: 'triangle', v: 0.17, at: i * 0.08 }),
    );
  },
};

// Music: drums and bass that fill out as she gains gloves.
let beatAt = 0,
  beatN = 0;
const BASS = [0, 0, 3, 0, 5, 3, 0, -2],
  ARP = [0, 7, 12, 15, 12, 7, 10, 7];
export function music(k) {
  if (!A || A.state !== 'running') return;
  if (beatAt < A.currentTime - 0.3) beatAt = A.currentTime + 0.05;
  while (beatAt < A.currentTime + 0.14) {
    const at = Math.max(0, beatAt - A.currentTime),
      n = beatN % 16;
    if (n % 8 === 0 || (k > 3 && n === 6)) tone(105, 0.13, { to: 42, v: 0.34, at });
    if (n % 8 === 4) hiss(0.07, 1700, 0.13, { at });
    if (k > 1 && n % 2) hiss(0.025, 7500, 0.05, { type: 'highpass', at });
    if (n % 2 === 0) tone(110 * 2 ** (BASS[n / 2] / 12), 0.15, { type: 'triangle', v: 0.13, at });
    if (k > 4) tone(440 * 2 ** (ARP[n % 8] / 12), 0.07, { type: 'square', v: 0.022, at });
    beatAt += 60 / (104 + k * 5) / 4;
    beatN++;
  }
}
