import { BASS, CHORDS, KEYS, LEAD, SCALE, TEMPO } from './score.js';
const LEVEL = .37; // the music sits well below the game
const hz = m => 440 * 2 ** ((m - 69) / 12);
export function createSound(ctx) {
  let seed = 7; const rnd = (a = 1, b = 0) => { seed = seed * 16807 % 2147483647; return b + seed / 2147483647 * (a - b); };
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filter = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
  // ---- the mixing desk ----
  const limit = ctx.createDynamicsCompressor(); Object.assign(limit.threshold, { value: -8 }); limit.knee.value = 5; limit.ratio.value = 14; limit.attack.value = .003; limit.release.value = .14;
  const out = gain(1, ctx.destination), trim = gain(.8, out); limit.connect(trim);
  const room = (len, dark) => { const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n, k = dark + (1 - dark) * t * .9; y = y * k + rnd(1, -1) * (1 - k); d[i] = y * (1 - t) ** 3.2 * (i < 300 ? i / 300 : 1); } } const v = ctx.createConvolver(); v.buffer = b; return v; };
  const hall = room(1.5, .25), space = room(3.4, .55); hall.connect(gain(.9, limit)); 
  const fxOut = gain(1, limit), send = gain(.32, hall); fxOut.connect(send); const fx = gain(1, fxOut), wet = gain(1, hall), musicOut = gain(1, limit);
  const level = gain(LEVEL, musicOut), hush = filter('lowpass', 19000, .5, level), band = gain(1, hush), air = gain(.55, hush); space.connect(air); const far = gain(1, space);
  const echo = ctx.createDelay(1.5), back = gain(.42), soft = filter('lowpass', 2200, .3); echo.delayTime.value = 60 / 100 * .75; echo.connect(soft); soft.connect(back); back.connect(echo); soft.connect(gain(.5, band)); soft.connect(gain(.5, far));
  const pump = gain(1, band), pumpFar = gain(.5, far); pump.connect(pumpFar);
  const nb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); { const d = nb.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) { const w = rnd(1, -1); p = .97 * p + .03 * w; d[i] = w * .75 + p * 2.2; } }
  // ---- building blocks ----
  const shape = (p, at, pts) => { p.setValueAtTime(.0001, at); for (const [t, v] of pts) p.exponentialRampToValueAtTime(Math.max(.0001, v), at + t); };
  const osc = (to, f, at, len, type = 'sine') => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); o.connect(to); o.start(at); o.stop(at + len); return o; };
  const thump = (to, f0, f1, at, len, v, type = 'sine') => { const g = gain(0, to), o = osc(g, f0, at, len + .03, type); o.frequency.exponentialRampToValueAtTime(f1, at + len * .7); shape(g.gain, at, [[.003, v], [len, .0001]]); };
  const noise = (to, at, pts, type, f, q = 1, f1 = 0) => { const s = ctx.createBufferSource(), g = gain(0, to), b = filter(type, f, q, g), len = pts.at(-1)[0]; s.buffer = nb; s.loop = true; if (f1) { b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(f1, at + len); } shape(g.gain, at, pts); s.connect(b); s.start(at, rnd(2.5)); s.stop(at + len + .02); return b; };
  // a mouth: buzzing voices through the resonances of a vowel
  const VOWEL = { ah: [[730, 1], [1150, .6], [2500, .22]], oh: [[460, 1], [850, .55], [2400, .1]], uh: [[600, 1], [1050, .45], [2350, .12]], ee: [[330, 1], [2200, .5], [2950, .3]] };
  const mouth = (to, vowel, q = 6) => { const g = gain(1); for (const [f, v] of VOWEL[vowel]) { const b = filter('bandpass', f, q); g.connect(b); b.connect(gain(v * 2.2, to)); } return g; };
  const crowd = (at, len, v, vowel, bend, count = 16) => { const g = gain(0, fx), m = mouth(g, vowel, 3.2); g.connect(gain(.9, wet)); shape(g.gain, at, [[.09, v * .7], [.3, v], [len * .55, v * .6], [len, .0001]]);
    for (let i = 0; i < count; i++) { const f = rnd(1, 0) < .5 ? rnd(210, 120) : rnd(430, 230), a = at + rnd(.16), o = osc(gain(.05, m), f * (bend > 1 ? .8 : 1.06), a, len, 'sawtooth'); o.frequency.linearRampToValueAtTime(f * bend, a + .28 + rnd(.2)); o.frequency.linearRampToValueAtTime(f * (bend > 1 ? .92 : bend * .85), at + len); }
    noise(m, at, [[.12, .55], [len * .5, .3], [len, .0001]], 'bandpass', 1100, .5); noise(g, at, [[.15, .16], [len * .6, .08], [len, .0001]], 'highpass', 3000, .4); };
  const octavia = (at, notes, v = .5) => { for (const [t, f0, f1, len, vowel] of notes) { const g = gain(0, fx), m = mouth(g, vowel, 7); g.connect(gain(.35, wet)); shape(g.gain, at + t, [[.018, v], [len * .6, v * .8], [len, .0001]]); for (const d of [.995, 1.006]) osc(gain(.32, m), f0 * d, at + t, len + .02, 'sawtooth').frequency.exponentialRampToValueAtTime(f1 * d, at + t + len); osc(gain(.25, g), f0, at + t, len + .02).frequency.exponentialRampToValueAtTime(f1, at + t + len); } };
  // electric piano: one sine bends another, with a small metal ping on top
  const keys = (to, m, at, len, v, bright = 1) => { const f = hz(m), g = gain(0, to), c = osc(g, f, at, len), d = gain(0); osc(d, f, at, len); d.connect(c.frequency); d.gain.setValueAtTime(f * 1.5 * bright * v ** .5, at); d.gain.exponentialRampToValueAtTime(f * .12, at + len * .5); shape(g.gain, at, [[.006, v], [.25, v * .5], [len, .0001]]); const p = gain(0, to); osc(p, f * 7.02, at, .25); shape(p.gain, at, [[.003, v * .1 * bright], [.22, .0001]]); };
  const bell = (to, m, at, len, v) => { const f = hz(m); for (const [r, a, l] of [[1, 1, 1], [2.01, .45, .7], [3.02, .2, .45], [5.43, .1, .25]]) { const g = gain(0, to); osc(g, f * r, at, len * l + .02); shape(g.gain, at, [[.004, v * a], [len * l, .0001]]); } };
  const dip = (at, len, to = .4) => { const g = level.gain; g.cancelScheduledValues(at); g.setValueAtTime(LEVEL, at); g.linearRampToValueAtTime(LEVEL * to, at + .04); g.setValueAtTime(LEVEL * to, at + len); g.linearRampToValueAtTime(LEVEL, at + len + .5); };
  const deg = i => SCALE[Math.max(0, Math.min(SCALE.length - 1, i))];
  const sfx = {
    kick(at) { const p = rnd(1.07, .94); thump(fx, 165 * p, 46, at, .19, 1.1); thump(fx, 460 * p, 150, at, .09, 1, 'triangle'); noise(fx, at, [[.002, 3.4], [.06, .0001]], 'bandpass', 1300 * p, .8); noise(fx, at, [[.002, 1.8], [.12, .0001]], 'lowpass', 700, .7); noise(fx, at, [[.001, .5], [.012, .0001]], 'highpass', 4200, .5); noise(fx, at + .04, [[.26, .28], [.37, .0001]], 'bandpass', 500, 1.6, 2100); },
    goal(at, combo = 0) { dip(at, .7); thump(fx, 120, 48, at, .24, .95); const net = gain(1, fx), w = ctx.createGain(), l = osc(w, 31, at, .6, 'triangle'); l.disconnect(); l.connect(net.gain); w.gain.value = 0; noise(net, at, [[.012, .95], [.12, .5], [.5, .0001]], 'bandpass', 5200, .7, 2600); noise(fx, at, [[.004, .8], [.09, .0001]], 'bandpass', 1900, .8); crowd(at + .03, 1.9 + Math.min(combo, 8) * .1, .62 + Math.min(combo, 8) * .03, 'ah', 1.25, 18); const c = Math.min(combo, 8); [c, c + 2, c + 4].forEach((d, i) => { keys(fx, deg(d) + 12, at + .05 + i * .075, .9, .18); bell(wet, deg(d) + 24, at + .05 + i * .075, .8, .07); }); },
    save(at) { dip(at, .5, .55); const p = rnd(1.08, .93); thump(fx, 230 * p, 62, at, .17, 1.15); noise(fx, at, [[.002, 2], [.055, .0001]], 'bandpass', 950 * p, .9); noise(fx, at, [[.002, 1.2], [.14, .0001]], 'lowpass', 480, .8); const g = gain(0, fx), o = osc(g, 300 * p, at + .03, .26, 'triangle'); o.frequency.exponentialRampToValueAtTime(170 * p, at + .1); o.frequency.exponentialRampToValueAtTime(260 * p, at + .17); o.frequency.exponentialRampToValueAtTime(190 * p, at + .25); shape(g.gain, at + .03, [[.01, .4], [.22, .0001]]); thump(fx, 330, 980, at + .19, .05, .5); crowd(at + .1, 1.2, .3, 'oh', .8, 12); octavia(at + .42, [[0, 330, 290, .1, 'uh'], [.14, 310, 270, .1, 'uh'], [.28, 290, 230, .17, 'uh']], .4); },
    miss(at) { dip(at, .3, .65); noise(fx, at, [[.05, .9], [.34, .0001]], 'bandpass', 2400, 1.3, 420); crowd(at + .1, 1.3, .32, 'oh', .74, 12); octavia(at + .5, [[0, 390, 520, .15, 'ee']], .28); },
    late(at) { dip(at, .5, .5); for (const [t, len] of [[0, .13], [.18, .42]]) { const g = gain(0, fx), trem = gain(.55, g), l = osc(gain(.45, trem.gain), 34, at + t, len + .02, 'triangle'); void l; for (const f of [2310, 2465]) osc(gain(.22, trem), f, at + t, len + .02); g.connect(gain(.8, wet)); shape(g.gain, at + t, [[.012, .8], [len * .8, .7], [len, .0001]]); noise(g, at + t, [[.01, .25], [len, .0001]], 'bandpass', 2600, 2); } crowd(at + .3, 1.1, .24, 'oh', .78, 10); },
    fake(at) { octavia(at, [[0, 250, 470, .24, 'uh'], [.27, 480, 430, .13, 'ah']], .5); },
    star(at) { [4, 6, 8, 10].forEach((d, i) => { bell(fx, deg(d) + 12, at + i * .07, .9, .2); bell(wet, deg(d) + 12, at + i * .07, .9, .2); }); },
    tick(at, hurry = 0) { thump(fx, 1250 * (1 + hurry * .35), 850, at, .05, .8, 'triangle'); noise(fx, at, [[.001, 1.1], [.014, .0001]], 'bandpass', 3000, 2); },
    glove(at) { const g = gain(0, fx), b = filter('bandpass', 500, 3, g), o = osc(b, 95, at, .36, 'sawtooth'); o.frequency.exponentialRampToValueAtTime(260, at + .33); b.frequency.setValueAtTime(500, at); b.frequency.exponentialRampToValueAtTime(1900, at + .33); shape(g.gain, at, [[.05, .5], [.3, .9], [.34, .0001]]); noise(fx, at + .33, [[.001, 2], [.04, .0001]], 'bandpass', 2100, .8); thump(fx, 560, 130, at + .33, .09, .9); },
    beat(at) { for (const [t, v] of [[0, 1], [.21, .7]]) { thump(fx, 88, 44, at + t, .2, v); thump(fx, 330, 140, at + t, .1, v * .9, 'triangle'); } },
    ink(at) { noise(fx, at, [[.004, 1.8], [.24, .0001]], 'lowpass', 1300, 2, 190); thump(fx, 260, 70, at, .22, .8); for (let i = 0; i < 6; i++) { const f = rnd(420, 180); thump(fx, f, f * 2.3, at + .1 + i * .06 + rnd(.03), .055, .3); } },
    burst(at) { noise(fx, at, [[.001, 2.4], [.045, .0001]], 'highpass', 900, .6); thump(fx, 520, 90, at, .08, 1); noise(wet, at, [[.001, 1.2], [.06, .0001]], 'bandpass', 1800, .6); },
    power(at) { [0, 2, 4, 5].forEach((d, i) => keys(fx, deg(d) + 12, at + i * .08, 1.2, .15)); noise(fx, at, [[.4, .22], [.6, .0001]], 'bandpass', 900, 1.2, 5200); },
    round(at) { thump(fx, 130, 52, at, .4, .55); thump(fx, 130, 52, at + .16, .5, .6); noise(wet, at, [[.02, .6], [.7, .0001]], 'lowpass', 500, .6); [50, 57, 62, 65].forEach((m, i) => keys(fx, m + 12, at + .16 + i * .02, 1.4, .11)); },
    heart(at) { [[65, 0], [69, .11], [74, .22]].forEach(([m, t]) => { keys(fx, m + 12, at + t, 1, .2); bell(wet, m + 24, at + t, .7, .08); }); },
    over(at) { dip(at, 1, .5); [[77, 0], [74, .22], [69, .44], [62, .7]].forEach(([m, t]) => keys(fx, m, at + t, 1.6, .2, .7)); },
    win(at) { dip(at, 3, .45); crowd(at, 4.2, .85, 'ah', 1.3, 24); [[70, 74, 77, 81], [72, 76, 79, 83], [74, 78, 81, 86]].forEach((c, i) => c.forEach((m, j) => { keys(fx, m, at + i * .5 + j * .04, i === 2 ? 2.6 : .9, .14); if (i === 2) bell(wet, m + 12, at + 1 + j * .08, 1.8, .12); })); thump(fx, 110, 50, at + 1, .5, 1); octavia(at + 2.1, [[0, 360, 240, .5, 'oh']], .35); },
    press(at) { thump(fx, 520, 300, at, .05, .5, 'triangle'); noise(fx, at, [[.001, .4], [.012, .0001]], 'bandpass', 2600, 1.5); },
  };
  // ---- the music. k is the round: each one adds a layer ----
  const stepLength = k => 60 / TEMPO(k) / 4;
  const pad = (c, at, len, open) => { for (const m of c) for (const d of [-7, 6]) { const b = filter('lowpass', 300, .6), g = gain(0, pump), o = osc(b, hz(m) * 2 ** (d / 1200), at, len + 1.3, 'sawtooth'); void o; b.frequency.setValueAtTime(open * .5, at); b.frequency.linearRampToValueAtTime(open, at + len * .6); b.frequency.linearRampToValueAtTime(open * .55, at + len + 1); b.connect(g); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.042, at + .5); g.gain.setValueAtTime(.042, at + len); g.gain.linearRampToValueAtTime(0, at + len + 1.2); } };
  function step(n, k, at) {
    const i = n % 256, bar = i >> 4, s = i % 16, len = stepLength(k), dark = k === 6, [root, ...chord] = CHORDS[bar], swing = s % 2 ? len * .16 : 0; at += swing;
    if (s === 0) pad(chord, at, len * 16, dark ? 650 : [900, 1100, 1200, 1300, 1500, 1700, 0, 2000, 2300][k]);
    for (const [q, m, v] of LEAD.filter(l => l[0] === bar && l[1] === s).map(l => [l[1], l[2], l[3]])) { void q; const g = gain(1, band), e = gain(dark ? .9 : .5, echo); g.connect(e); g.connect(gain(.4, far)); if (dark) bell(g, m + 12, at, 1.8, .11 * v); else keys(g, m + (k === 8 && s % 4 === 0 ? 12 : 0), at, 1.3, .2 * v, .8); }
    if (KEYS.includes(s) && (bar % 2 || k > 2)) for (const m of chord.slice(1)) keys(band, m, at, .7, dark ? .04 : .075, .7);
    if (k === 0) return;
    for (const [q, up, l] of BASS) if (q === s && (!dark || q === 0)) { const f = hz(root + 12 + up), g = gain(0, band), w = filter('lowpass', 520, .8, g); osc(w, f, at, len * l + .05, 'triangle'); osc(gain(.5, w), f * 2, at, len * l + .05, 'sawtooth'); osc(gain(.7, g), f, at, len * l + .05); shape(g.gain, at, [[.012, .15], [len * l * .7, .1], [len * l, .0001]]); }
    const beat = s % 4 === 0, on = !dark && beat && (k >= 3 || s % 8 === 0);
    if (on) { thump(band, 140, 47, at, .2, .6); noise(band, at, [[.001, .3], [.012, .0001]], 'bandpass', 2200, .8); const g = pump.gain; g.setValueAtTime(1, at); g.linearRampToValueAtTime(.55, at + .03); g.linearRampToValueAtTime(1, at + len * 3.4); }
    if (dark) { if (s === 0 || s === 3) thump(band, 80, 42, at, .3, .55); return; }
    if (s % 4 === 2) noise(band, at, [[.002, k > 1 ? .2 : .1], [k >= 7 ? .13 : .05, .0001]], 'highpass', 7600, .5);
    if (k >= 2 && s % 8 === 4) { noise(band, at, [[.002, .34], [.09, .0001]], 'bandpass', 1750, 1.4); noise(far, at, [[.002, .3], [.1, .0001]], 'bandpass', 1500, 1); }
    if (k >= 4) noise(band, at, [[.012, s % 4 === 0 ? .1 : s % 2 ? .16 : .22], [.05, .0001]], 'bandpass', 5600, 1.2);
    if (k >= 5) { const m = [...chord, chord[0] + 12, chord[2] + 12][[0, 2, 4, 1, 3, 5, 2, 4][s % 8]] + 12, g = gain(0, band), b = filter('lowpass', 1500 + 250 * k, 2, g); osc(b, hz(m), at, .16, 'triangle'); shape(g.gain, at, [[.004, .13], [.14, .0001]]); g.connect(gain(.35, echo)); }
  }
  // ---- things that change while playing ----
  const hold = (p, v, at, t) => { p.cancelScheduledValues(at); p.setTargetAtTime(v, at, t); };
  const tension = (on, at) => hold(hush.frequency, on ? 420 : 19000, at, on ? .05 : .12);
  const mg = gain(0, limit), mm = mouth(mg, 'uh', 1.6), ms = ctx.createBufferSource(); ms.buffer = nb; ms.loop = true; ms.connect(gain(.5, mm)); for (const f of [138, 171, 205, 262, 311]) { const o = osc(gain(.035, mm), f, 0, 1e6, 'sawtooth'), l = osc(gain(f * .05, o.frequency), rnd(.9, .3), 0, 1e6); void l; } ms.start(0);
  const murmur = (v, at) => hold(mg.gain, v * .16, at, .5);
  const volumes = (effects, music) => { fxOut.gain.value = wet.gain.value = effects; musicOut.gain.value = music; };
  return { out, sfx, step, stepLength, tension, murmur, volumes };
}

// ---- what the game uses ----
let sound = null, ctx = null, on = true, next = 0, count = 0, tight = false, mix = [1, 1];
export function audio() { if (window.testMode === 'rules') return; try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); sound = createSound(ctx); setSound(on); sound.volumes(...mix); } ctx.resume?.(); } catch (e) { console.error(e); ctx = sound = null; } }
export function setSound(v) { on = v; if (sound) sound.out.gain.value = v ? 1 : 0; }
export function setMix(effects, music) { mix = [effects, music]; sound?.volumes(effects, music); }
export const play = (name, delay = 0, ...a) => sound?.sfx[name](ctx.currentTime + .005 + delay, ...a);
export const murmur = v => sound?.murmur(v, ctx.currentTime);
export const tension = v => { if (v === tight) return; tight = v; sound?.tension(v, ctx.currentTime); };
export function music(k) { if (!sound || ctx.state !== 'running') return; if (next < ctx.currentTime - .3) next = ctx.currentTime + .06; while (next < ctx.currentTime + .2) { sound.step(count++, k, next); next += sound.stepLength(k); } }
export const restartMusic = () => { count = 0; };
