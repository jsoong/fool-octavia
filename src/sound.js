// Plays the recorded sounds in public/sound. Nothing is generated while you play: each effect is one short file, and the
// music is fourteen layers that run in step the whole time. A round only changes how loud each layer is.
const BEAT = 60 / 132;
const VARIANTS = { kick: 4, goal: 10, save: 3, miss: 2, fake: 2, tick: 5, glove: 2, ink: 2, burst: 2 };
const SINGLE = ['late', 'star', 'beat', 'power', 'round', 'rise', 'heart', 'over', 'win', 'press'];
// Each part of the music, and how many bars it lasts before it repeats
const LAYERS = {
  calm: 32,
  warm: 32,
  hook: 64,
  pluck: 32,
  bass: 32,
  roll: 32,
  beat: 4,
  clap: 16,
  shake: 4,
  gate: 32,
  lead: 64,
  top: 32,
  dark: 32,
  party: 16,
};
const SONG = 64; // bars. It has eight sections of eight bars, and every round starts a different one
const CRISP = ['beat', 'clap', 'shake', 'top', 'party']; // the others have no high notes, so they can be kept in less memory
// The music in each round. 0 is the start screen and the report. Round 6 is the quiet part, so that round 7 can break loose.
const ROUNDS = [
  { calm: 1, bass: 0.55, pluck: 0.5, shake: 0.6 },
  { warm: 1, hook: 1, pluck: 0.9, bass: 1, beat: 1, clap: 0.8, shake: 0.8 },
  { warm: 1, hook: 1, pluck: 1, bass: 1, beat: 1, clap: 1, shake: 1, gate: 0.6 },
  { warm: 0.9, hook: 0.6, lead: 0.75, pluck: 1, roll: 1, beat: 1, clap: 1, shake: 1.1, gate: 0.7 },
  { warm: 0.8, hook: 0.4, lead: 0.9, pluck: 1.05, roll: 1.05, beat: 1.05, clap: 1.05, shake: 1.2, gate: 0.9 },
  { warm: 0.7, lead: 1, pluck: 1.15, roll: 1.1, beat: 1.05, clap: 1.1, shake: 1.3, gate: 1, top: 0.8 },
  { dark: 1, hook: 1, shake: 0.5 },
  { lead: 1.05, hook: 0.3, pluck: 1.2, roll: 1.1, beat: 1.1, clap: 1.15, shake: 1.4, gate: 1.1, top: 1 },
  { lead: 1.1, hook: 0.4, pluck: 1.25, roll: 1.15, beat: 1.1, clap: 1.2, shake: 1.5, gate: 1.2, top: 1.3 },
];
const PARTY = { party: 1.15 }; // when you beat her
// While you choose a power the drums and bass drop out, and they slam back in when the round starts.
const HUSH = { beat: 0, bass: 0, roll: 0, clap: 0, shake: 0.6, lead: 0.35, pluck: 1.25, warm: 1.2 };
// Goals in a row build the music up, and a save drops it back: [goals in a row, layer, how much louder]
const STREAK = [
  [2, 'pluck', 0.35],
  [3, 'lead', 0.45],
  [4, 'shake', 0.5],
  [5, 'gate', 0.5],
  [6, 'top', 0.8],
  [8, 'lead', 0.2],
];
// How far the music steps back for an effect: [how loud it stays, seconds]
const DUCK = {
  goal: [0.5, 0.4],
  save: [0.6, 0.4],
  miss: [0.7, 0.3],
  late: [0.6, 0.5],
  over: [0.55, 1],
  win: [0.7, 0.8],
};

const lite = window.testMode === 'rules';
const sounds = {};
const layers = {};
const turns = {};
let loaded = false; // true once every part of the music is here
let ctx = null,
  desk = null,
  begun = 0,
  playing = '',
  last = { k: 0, choosing: false },
  games = 0,
  on = true,
  mix = [1, 1],
  tight = false;

function buildDesk() {
  const gain = (v, to) => {
    const g = ctx.createGain();
    g.gain.value = v;
    g.connect(to);
    return g;
  };
  const out = gain(1, ctx.destination);
  const safety = ctx.createDynamicsCompressor(); // only touches the rare moment when everything happens at once
  safety.threshold.value = -4;
  safety.knee.value = 4;
  safety.ratio.value = 12;
  safety.attack.value = 0.002;
  safety.release.value = 0.15;
  const trim = gain(0.82, out);
  safety.connect(trim);
  const effects = gain(1, safety),
    music = gain(1, safety),
    duck = gain(1, gain(0.72, music));
  const muffle = ctx.createBiquadFilter();
  muffle.type = 'lowpass';
  muffle.frequency.value = 19000;
  muffle.Q.value = 0.5;
  muffle.connect(duck);
  return { out, effects, music, duck, muffle, crowd: gain(0, effects) };
}
const glide = (param, value, at, speed) => {
  param.cancelScheduledValues(at);
  param.setTargetAtTime(value, at, speed);
};

/** Loads everything while the start screen is showing. */
async function load() {
  if (lite) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'balanced' });
  desk = buildDesk();
  setSoundNow(on);
  setMixNow(...mix);
  const get = async (name) => {
    const file = await fetch(`./sound/${name}.mp3`);
    if (!file.ok) throw new Error(`${name}.mp3 is missing`);
    const layer = name.replace('music-', ''),
      small = layer in LAYERS && !CRISP.includes(layer);
    const buffer = await (small ? new OfflineAudioContext(2, 1, 32000) : ctx).decodeAudioData(
      await file.arrayBuffer(),
    );
    const d = buffer.getChannelData(0);
    let i = 0;
    while (i < d.length && Math.abs(d[i]) < 0.001) i++; // skip the silence mp3 adds
    sounds[name] = { buffer, skip: Math.max(0, i / buffer.sampleRate - 0.002) };
  };
  const effects = [
    ...SINGLE,
    ...Object.entries(VARIANTS).flatMap(([n, many]) => Array.from({ length: many }, (_, i) => `${n}-${i}`)),
  ];
  const all = async (names) =>
    (await Promise.allSettled(names.map(get))).forEach(
      (r) => r.reason && console.warn('No sound:', r.reason.message),
    ); // one bad file must not silence the rest
  await all(effects);
  await all([...Object.keys(LAYERS).map((l) => 'music-' + l), 'crowd']);
  loaded = true;
}
const ready = load().catch((e) => console.warn('No sound:', e));

function loop(name, file, seconds, from, out, volume) {
  const sound = sounds[file];
  if (!sound) return;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain();
  source.buffer = sound.buffer;
  source.loop = true;
  source.loopStart = 0.2;
  source.loopEnd = 0.2 + seconds;
  gain.gain.value = volume;
  source.connect(gain).connect(out);
  source.start(begun, 0.4 + from);
  layers[name] = { source, gain: gain.gain };
}
/** Starts every part of the music together, at the given bar. The old ones fade out in a blink. */
function begin(bar = 0) {
  const now = ctx.currentTime,
    first = !begun;
  begun = now + 0.02;
  for (const name of Object.keys(LAYERS)) {
    if (layers[name]) {
      layers[name].gain.setTargetAtTime(0, now, 0.012);
      layers[name].source.stop(now + 0.12);
    }
    loop(name, 'music-' + name, LAYERS[name] * 4 * BEAT, (bar % LAYERS[name]) * 4 * BEAT, desk.muffle, 0);
  }
  if (first) loop('crowd', 'crowd', 8, 0, desk.crowd, 1);
}
/** Browsers only allow sound after a click, so call this on every one. */
function wake() {
  ctx?.resume?.()?.catch?.(() => {});
}
function setSoundNow(v) {
  on = v;
  if (desk) desk.out.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.02);
}
function setMixNow(effects, music) {
  mix = [effects, music];
  if (desk) {
    desk.effects.gain.value = effects;
    desk.music.gain.value = music;
  }
}
/** arg: goals in a row for a goal (1 to 10), or how much of a hurry a tick is in (0 to 1). */
function playNow(name, delay = 0, arg = 0) {
  if (window.testMode) (window.heard ??= []).push(name === 'goal' ? `goal ${arg}` : name); // the checks listen here
  if (!ctx || ctx.state !== 'running') return;
  const many = VARIANTS[name];
  let which = 0;
  if (name === 'goal') which = Math.max(0, Math.min(9, arg - 1));
  else if (name === 'tick') which = Math.round(Math.max(0, Math.min(1, arg)) * 4);
  else if (many) which = turns[name] = ((turns[name] ?? -1) + 1) % many;
  const sound = sounds[many ? `${name}-${which}` : name];
  if (!sound) return;
  const s = ctx.createBufferSource(),
    at = ctx.currentTime + delay;
  s.buffer = sound.buffer;
  s.connect(desk.effects);
  s.start(at, sound.skip);
  if (DUCK[name]) {
    const [stay, seconds] = DUCK[name],
      g = desk.duck.gain;
    glide(g, stay, at, 0.015);
    g.setTargetAtTime(1, at + seconds, 0.18);
  }
}
/**
 * Call on every frame: the round (0 outside a game, 'party' when you beat her), the goals in a row, and whether you are choosing a power.
 * A new round starts the music again from a strong bar at that very moment, so the drop lands together with the picture.
 * Every other change waits for the next beat.
 */
function musicNow(k, streak = 0, choosing = false) {
  if (!loaded || ctx.state !== 'running') return;
  const party = k === 'party',
    lifts = k > 0 ? STREAK.filter(([from]) => streak >= from) : [],
    want = `${k} ${lifts.length} ${choosing}`;
  if (want === playing) return;
  const drop = party || (k > 0 && !choosing && (last.choosing || !(last.k > 0)));
  if (k === 1 && drop) games++;
  if (!begun || drop) begin(k > 0 ? ((k - 1 + (games - 1) * 3) * 8) % SONG : 0); // the next game starts somewhere else in the song
  playing = want;
  last = { k, choosing };
  const now = ctx.currentTime,
    at = drop ? begun : begun + Math.max(0, Math.ceil((now - begun + 0.01) / BEAT)) * BEAT;
  for (const name of Object.keys(LAYERS)) {
    const level = lifts.reduce(
      (v, [, layer, more]) => (layer === name && k !== 6 ? v + more : v),
      (party ? PARTY : ROUNDS[k])[name] ?? 0,
    );
    layers[name]?.gain.setTargetAtTime(
      level * (choosing ? (HUSH[name] ?? 1) : 1),
      drop ? now : at,
      drop ? 0.004 : 0.02,
    );
  }
}
/** How many beats the music has played, for things that move in time with it. */
const beatNow = () =>
  begun && ctx.state === 'running' ? Math.max(0, (ctx.currentTime - begun) / BEAT) : null;
let climb = null;
/** The five-second climb while you choose a power. It stops the moment you shoot. */
function riseNow(v) {
  if (climb) {
    climb.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    climb.source.stop(ctx.currentTime + 0.3);
    climb = null;
  }
  if (!v || !ctx || ctx.state !== 'running' || !sounds.rise) return;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain();
  source.buffer = sounds.rise.buffer;
  source.connect(gain).connect(desk.effects);
  source.start(0, sounds.rise.skip);
  climb = { source, gain };
}
const murmurNow = (v) => {
  if (desk) glide(desk.crowd.gain, v * 0.8, ctx.currentTime, 0.4);
};
function tensionNow(v) {
  if (v === tight) return;
  tight = v;
  if (desk) glide(desk.muffle.frequency, v ? 420 : 19000, ctx.currentTime, v ? 0.04 : 0.1);
}
// No music in a tab that nobody is looking at.
document.addEventListener('visibilitychange', () => {
  if (begun) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
});

// Sound is an extra. If it ever fails, the game carries on without it, so none of these can throw.
const quiet =
  (f) =>
  (...a) => {
    try {
      return f(...a);
    } catch (e) {
      console.warn('No sound:', e);
      return null;
    }
  };
export const audio = quiet(wake),
  setSound = quiet(setSoundNow),
  setMix = quiet(setMixNow),
  play = quiet(playNow),
  music = quiet(musicNow),
  beat = quiet(beatNow),
  rise = quiet(riseNow),
  murmur = quiet(murmurNow),
  tension = quiet(tensionNow);
export { ready };
