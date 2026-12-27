import {
  ACCENT,
  BRASS,
  CHORDS,
  GATE,
  KEYS,
  PARTY_CHORDS,
  PARTY_TUNE,
  PLUCK,
  SCALE,
  TEMPO,
  TUNE,
} from './score.js';
const LEVEL = 0.5; // the music sits well below the game
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// raw: how loud to record one layer of the music, with the limiter left out so that the layers can be added up later
export function createSound(ctx, { start = 7, raw = 0 } = {}) {
  let seed = start;
  const rnd = (a = 1, b = 0) => {
    seed = (seed * 16807) % 2147483647;
    return b + (seed / 2147483647) * (a - b);
  };
  const gain = (v, to) => {
    const g = ctx.createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  };
  const filter = (type, f, q, to) => {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    if (to) b.connect(to);
    return b;
  };
  // ---- the mixing desk ----
  const limit = ctx.createDynamicsCompressor();
  Object.assign(limit.threshold, { value: -8 });
  limit.knee.value = 5;
  limit.ratio.value = 14;
  limit.attack.value = 0.003;
  limit.release.value = 0.14;
  const out = gain(1, ctx.destination),
    trim = gain(0.8, out);
  limit.connect(trim);
  const room = (len, dark) => {
    const n = Math.floor(ctx.sampleRate * len),
      b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let y = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n,
          k = dark + (1 - dark) * t * 0.9;
        y = y * k + rnd(1, -1) * (1 - k);
        d[i] = y * (1 - t) ** 3.2 * (i < 300 ? i / 300 : 1);
      }
    }
    const v = ctx.createConvolver();
    v.buffer = b;
    return v;
  };
  const hall = room(1.5, 0.25),
    space = room(3.4, 0.55);
  hall.connect(gain(0.9, limit));
  const fxOut = gain(1, limit),
    send = gain(0.32, hall);
  fxOut.connect(send);
  const fx = gain(1, fxOut),
    wet = gain(1, hall),
    musicOut = raw ? gain(1.34 * raw, trim) : gain(1, limit);
  const level = gain(LEVEL, musicOut),
    hush = filter('lowpass', 19000, 0.5, level),
    band = gain(1, hush),
    air = gain(0.55, hush);
  space.connect(air);
  const far = gain(1, space);
  const echo = ctx.createDelay(1.5),
    back = gain(0.42),
    soft = filter('lowpass', 2200, 0.3);
  echo.delayTime.value = (60 / TEMPO) * 0.75;
  echo.connect(soft);
  soft.connect(back);
  back.connect(echo);
  soft.connect(gain(0.5, band));
  soft.connect(gain(0.5, far));
  const pump = gain(1, band),
    pumpFar = gain(0.5, far);
  pump.connect(pumpFar);
  const nb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  {
    const d = nb.getChannelData(0);
    let p = 0;
    for (let i = 0; i < d.length; i++) {
      const w = rnd(1, -1);
      p = 0.97 * p + 0.03 * w;
      d[i] = w * 0.75 + p * 2.2;
    }
  }
  // ---- building blocks ----
  const shape = (p, at, pts) => {
    p.setValueAtTime(0.0001, at);
    for (const [t, v] of pts) p.exponentialRampToValueAtTime(Math.max(0.0001, v), at + t);
  };
  const osc = (to, f, at, len, type = 'sine') => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    o.connect(to);
    o.start(at);
    o.stop(at + len);
    return o;
  };
  const thump = (to, f0, f1, at, len, v, type = 'sine') => {
    const g = gain(0, to),
      o = osc(g, f0, at, len + 0.03, type);
    o.frequency.exponentialRampToValueAtTime(f1, at + len * 0.7);
    shape(g.gain, at, [
      [0.003, v],
      [len, 0.0001],
    ]);
  };
  const noise = (to, at, pts, type, f, q = 1, f1 = 0) => {
    const s = ctx.createBufferSource(),
      g = gain(0, to),
      b = filter(type, f, q, g),
      len = pts.at(-1)[0];
    s.buffer = nb;
    s.loop = true;
    if (f1) {
      b.frequency.setValueAtTime(f, at);
      b.frequency.exponentialRampToValueAtTime(f1, at + len);
    }
    shape(g.gain, at, pts);
    s.connect(b);
    s.start(at, rnd(2.5));
    s.stop(at + len + 0.02);
    return b;
  };
  // a mouth: buzzing voices through the resonances of a vowel
  const VOWEL = {
    ah: [
      [730, 1],
      [1150, 0.6],
      [2500, 0.22],
    ],
    oh: [
      [460, 1],
      [850, 0.55],
      [2400, 0.1],
    ],
    uh: [
      [600, 1],
      [1050, 0.45],
      [2350, 0.12],
    ],
    ee: [
      [330, 1],
      [2200, 0.5],
      [2950, 0.3],
    ],
  };
  const mouth = (to, vowel, q = 6) => {
    const g = gain(1);
    for (const [f, v] of VOWEL[vowel]) {
      const b = filter('bandpass', f, q);
      g.connect(b);
      b.connect(gain(v * 2.2, to));
    }
    return g;
  };
  const crowd = (at, len, v, vowel, bend, count = 16) => {
    const g = gain(0, fx),
      m = mouth(g, vowel, 3.2);
    g.connect(gain(0.9, wet));
    shape(g.gain, at, [
      [0.09, v * 0.7],
      [0.3, v],
      [len * 0.55, v * 0.6],
      [len, 0.0001],
    ]);
    for (let i = 0; i < count; i++) {
      const f = rnd(1, 0) < 0.5 ? rnd(210, 120) : rnd(430, 230),
        a = at + rnd(0.16),
        o = osc(gain(0.05, m), f * (bend > 1 ? 0.8 : 1.06), a, len, 'sawtooth');
      o.frequency.linearRampToValueAtTime(f * bend, a + 0.28 + rnd(0.2));
      o.frequency.linearRampToValueAtTime(f * (bend > 1 ? 0.92 : bend * 0.85), at + len);
    }
    noise(
      m,
      at,
      [
        [0.12, 0.55],
        [len * 0.5, 0.3],
        [len, 0.0001],
      ],
      'bandpass',
      1100,
      0.5,
    );
    noise(
      g,
      at,
      [
        [0.15, 0.16],
        [len * 0.6, 0.08],
        [len, 0.0001],
      ],
      'highpass',
      3000,
      0.4,
    );
  };
  const octavia = (at, notes, v = 0.5) => {
    for (const [t, f0, f1, len, vowel] of notes) {
      const g = gain(0, fx),
        m = mouth(g, vowel, 7);
      g.connect(gain(0.35, wet));
      shape(g.gain, at + t, [
        [0.018, v],
        [len * 0.6, v * 0.8],
        [len, 0.0001],
      ]);
      for (const d of [0.995, 1.006])
        osc(gain(0.32, m), f0 * d, at + t, len + 0.02, 'sawtooth').frequency.exponentialRampToValueAtTime(
          f1 * d,
          at + t + len,
        );
      osc(gain(0.25, g), f0, at + t, len + 0.02).frequency.exponentialRampToValueAtTime(f1, at + t + len);
    }
  };
  // electric piano: one sine bends another, with a small metal ping on top
  const keys = (to, m, at, len, v, bright = 1) => {
    const f = hz(m),
      g = gain(0, filter('highpass', 90, 0.5, to)),
      c = osc(g, f, at, len),
      d = gain(0);
    osc(d, f, at, len);
    d.connect(c.frequency);
    d.gain.setValueAtTime(f * 1.5 * bright * v ** 0.5, at);
    d.gain.exponentialRampToValueAtTime(f * 0.12, at + len * 0.5);
    shape(g.gain, at, [
      [0.006, v],
      [0.25, v * 0.5],
      [len, 0.0001],
    ]);
    const p = gain(0, to);
    osc(p, f * 7.02, at, 0.25);
    shape(p.gain, at, [
      [0.003, v * 0.1 * bright],
      [0.22, 0.0001],
    ]);
  };
  const bell = (to, m, at, len, v) => {
    const f = hz(m);
    for (const [r, a, l] of [
      [1, 1, 1],
      [2.01, 0.45, 0.7],
      [3.02, 0.2, 0.45],
      [5.43, 0.1, 0.25],
    ]) {
      const g = gain(0, to);
      osc(g, f * r, at, len * l + 0.02);
      shape(g.gain, at, [
        [0.004, v * a],
        [len * l, 0.0001],
      ]);
    }
  };
  // a wooden bar hit with a soft stick: round, bright, no edge
  const mallet = (to, m, at, len, v) => {
    const f = hz(m);
    for (const [r, a, l] of [
      [1, 1, 1],
      [2, m > 86 ? 0.14 : 0.32, 0.5],
      [3.98, m > 80 ? 0.02 : 0.1, 0.16],
    ]) {
      const g = gain(0, to);
      osc(g, f * r, at, len * l + 0.02);
      shape(g.gain, at, [
        [0.005, v * a],
        [len * l * 0.35, v * a * 0.42],
        [len * l, 0.0001],
      ]);
    }
    const h = gain(0, wet);
    osc(h, f * 1.003, at, len + 0.02);
    shape(h.gain, at, [
      [0.01, v * 0.22],
      [len, 0.0001],
    ]);
  };
  // a happy crowd some way off: warm, never hissy
  const cheer = (at, len, v) => {
    const soft = filter('lowpass', 1500, 0.4, gain(0.55, fx)),
      g = gain(0, soft),
      m = mouth(g, 'ah', 2);
    soft.connect(gain(0.9, wet));
    shape(g.gain, at, [
      [0.22, v],
      [len * 0.5, v * 0.7],
      [len, 0.0001],
    ]);
    noise(
      g,
      at,
      [
        [0.2, 0.5],
        [len * 0.6, 0.3],
        [len, 0.0001],
      ],
      'bandpass',
      700,
      0.45,
    );
    for (let i = 0; i < 12; i++) {
      const f = rnd(1) < 0.5 ? rnd(190, 130) : rnd(360, 240),
        a = at + rnd(0.2),
        o = osc(gain(0.028, m), f * 0.85, a, len, 'triangle');
      o.frequency.linearRampToValueAtTime(f * 1.18, a + 0.35);
      o.frequency.linearRampToValueAtTime(f, at + len);
    }
  };
  const dip = (at, len, to = 0.4) => {
    const g = level.gain;
    g.cancelScheduledValues(at);
    g.setValueAtTime(LEVEL, at);
    g.linearRampToValueAtTime(LEVEL * to, at + 0.04);
    g.setValueAtTime(LEVEL * to, at + len);
    g.linearRampToValueAtTime(LEVEL, at + len + 0.5);
  };
  const deg = (i) => SCALE[Math.max(0, Math.min(SCALE.length - 1, i))];
  const sfx = {
    kick(at) {
      const p = rnd(1.07, 0.94);
      thump(fx, 165 * p, 46, at, 0.19, 1.1);
      thump(fx, 460 * p, 150, at, 0.09, 1, 'triangle');
      noise(
        fx,
        at,
        [
          [0.002, 3.4],
          [0.06, 0.0001],
        ],
        'bandpass',
        1300 * p,
        0.8,
      );
      noise(
        fx,
        at,
        [
          [0.002, 1.8],
          [0.12, 0.0001],
        ],
        'lowpass',
        700,
        0.7,
      );
      noise(
        fx,
        at,
        [
          [0.001, 0.5],
          [0.012, 0.0001],
        ],
        'highpass',
        4200,
        0.5,
      );
      noise(
        fx,
        at + 0.04,
        [
          [0.26, 0.28],
          [0.37, 0.0001],
        ],
        'bandpass',
        500,
        1.6,
        2100,
      );
    },
    // The reward, in four parts: the ball punches the net, two quick notes jump up ("got it!"), a wide major chord opens,
    // and the crowd goes up. Each goal in a row plays the next step of the scale, so a streak becomes a tune.
    goal(at, combo = 0) {
      const c = Math.min(combo, 9),
        top = SCALE[4 + c],
        hit = at + 0.1,
        big = 1 + c * 0.045,
        side = (v, to) => {
          const p = ctx.createStereoPanner();
          p.pan.value = v;
          p.connect(to);
          return p;
        };
      thump(fx, 150, 41, at, 0.36, 1.25);
      thump(fx, 400, 130, at, 0.075, 0.6, 'triangle');
      noise(
        fx,
        at,
        [
          [0.002, 1.7],
          [0.06, 0.0001],
        ],
        'bandpass',
        1150,
        0.7,
      );
      noise(
        fx,
        at,
        [
          [0.03, 0.34],
          [0.26, 0.0001],
        ],
        'bandpass',
        2300,
        0.6,
        800,
      );
      mallet(fx, SCALE[2 + c], at + 0.012, 0.2, 0.3);
      mallet(fx, top, hit, 1.5, 0.27);
      mallet(fx, top - 12, hit, 1.2, 0.15);
      bell(wet, top, hit, 1.9, 0.12);
      const chord = [41, 53, 57, 60, 65, 69].concat(c > 2 ? [72] : [], c > 5 ? [77] : []);
      for (const [i, m] of chord.entries())
        for (const d of [-9, 0, 9]) {
          const g = gain(0, side((d / 12) * (i % 2 ? 1 : -1), fx)),
            b = filter('lowpass', 700, 0.7, g);
          osc(b, hz(m) * 2 ** (d / 1200), hit, 1.25, 'sawtooth');
          b.frequency.setValueAtTime(700, hit);
          b.frequency.linearRampToValueAtTime(3100 * big, hit + 0.05);
          b.frequency.exponentialRampToValueAtTime(900, hit + 0.9);
          shape(g.gain, hit, [
            [0.012, 0.125],
            [0.22, 0.1],
            [0.6, 0.042],
            [1.2, 0.0001],
          ]);
        }
      thump(fx, 98, 49, hit, 0.4, 0.7);
      for (const m of [65, 69, 72]) keys(fx, m, hit, 1.3, 0.06, 0.6);
      const run = 6 + (c >> 1);
      for (let i = 0; i < run; i++) {
        const m = SCALE[Math.min(13, 4 + (c % 5) + (i % 6))] + (i > 5 ? 12 : 0);
        bell(side(i % 2 ? 0.6 : -0.6, wet), m, hit + 0.13 + i * 0.052, 0.6, 0.075);
        bell(side(i % 2 ? 0.6 : -0.6, fx), m, hit + 0.13 + i * 0.052, 0.3, 0.035);
      }
      cheer(at + 0.04, 2.2 + c * 0.05, 2 + c * 0.17);
      for (let i = 0; i < 34 + c * 5; i++) {
        const t = 0.16 + rnd(1.5);
        noise(
          side(rnd(0.9, -0.9), rnd(1) < 0.5 ? wet : fx),
          at + t,
          [
            [0.001, rnd(0.9, 0.35) * (1.75 - t)],
            [rnd(0.028, 0.012), 0.0001],
          ],
          'bandpass',
          rnd(1900, 850),
          1.3,
        );
      }
      if (c > 2) {
        const g = gain(0, wet),
          o = osc(g, 1350, at + 0.34, 0.5);
        o.frequency.exponentialRampToValueAtTime(2100, at + 0.5);
        o.frequency.exponentialRampToValueAtTime(1500, at + 0.8);
        shape(g.gain, at + 0.34, [
          [0.05, 0.07],
          [0.3, 0.05],
          [0.48, 0.0001],
        ]);
      }
    },
    save(at) {
      dip(at, 0.5, 0.55);
      const p = rnd(1.08, 0.93);
      thump(fx, 230 * p, 62, at, 0.17, 1.15);
      noise(
        fx,
        at,
        [
          [0.002, 2],
          [0.055, 0.0001],
        ],
        'bandpass',
        950 * p,
        0.9,
      );
      noise(
        fx,
        at,
        [
          [0.002, 1.2],
          [0.14, 0.0001],
        ],
        'lowpass',
        480,
        0.8,
      );
      const g = gain(0, fx),
        o = osc(g, 300 * p, at + 0.03, 0.26, 'triangle');
      o.frequency.exponentialRampToValueAtTime(170 * p, at + 0.1);
      o.frequency.exponentialRampToValueAtTime(260 * p, at + 0.17);
      o.frequency.exponentialRampToValueAtTime(190 * p, at + 0.25);
      shape(g.gain, at + 0.03, [
        [0.01, 0.4],
        [0.22, 0.0001],
      ]);
      thump(fx, 330, 980, at + 0.19, 0.05, 0.5);
      crowd(at + 0.1, 1.2, 0.3, 'oh', 0.8, 12);
      octavia(
        at + 0.42,
        [
          [0, 330, 290, 0.1, 'uh'],
          [0.14, 310, 270, 0.1, 'uh'],
          [0.28, 290, 230, 0.17, 'uh'],
        ],
        0.4,
      );
    },
    miss(at) {
      dip(at, 0.3, 0.65);
      noise(
        fx,
        at,
        [
          [0.05, 0.9],
          [0.34, 0.0001],
        ],
        'bandpass',
        2400,
        1.3,
        420,
      );
      crowd(at + 0.1, 1.3, 0.32, 'oh', 0.74, 12);
      octavia(at + 0.5, [[0, 390, 520, 0.15, 'ee']], 0.28);
    },
    late(at) {
      dip(at, 0.5, 0.5);
      for (const [t, len] of [
        [0, 0.13],
        [0.18, 0.42],
      ]) {
        const g = gain(0, fx),
          trem = gain(0.55, g),
          l = osc(gain(0.45, trem.gain), 34, at + t, len + 0.02, 'triangle');
        void l;
        for (const f of [2310, 2465]) osc(gain(0.22, trem), f, at + t, len + 0.02);
        g.connect(gain(0.8, wet));
        shape(g.gain, at + t, [
          [0.012, 0.8],
          [len * 0.8, 0.7],
          [len, 0.0001],
        ]);
        noise(
          g,
          at + t,
          [
            [0.01, 0.25],
            [len, 0.0001],
          ],
          'bandpass',
          2600,
          2,
        );
      }
      crowd(at + 0.3, 1.1, 0.24, 'oh', 0.78, 10);
    },
    fake(at) {
      octavia(
        at,
        [
          [0, 250, 470, 0.24, 'uh'],
          [0.27, 480, 430, 0.13, 'ah'],
        ],
        0.5,
      );
    },
    star(at) {
      [4, 6, 8, 10].forEach((d, i) => {
        bell(fx, deg(d) + 12, at + i * 0.07, 0.9, 0.2);
        bell(wet, deg(d) + 12, at + i * 0.07, 0.9, 0.2);
      });
    },
    tick(at, hurry = 0) {
      thump(fx, 1250 * (1 + hurry * 0.35), 850, at, 0.05, 0.8, 'triangle');
      noise(
        fx,
        at,
        [
          [0.001, 1.1],
          [0.014, 0.0001],
        ],
        'bandpass',
        3000,
        2,
      );
    },
    glove(at) {
      const g = gain(0, fx),
        b = filter('bandpass', 500, 3, g),
        o = osc(b, 95, at, 0.36, 'sawtooth');
      o.frequency.exponentialRampToValueAtTime(260, at + 0.33);
      b.frequency.setValueAtTime(500, at);
      b.frequency.exponentialRampToValueAtTime(1900, at + 0.33);
      shape(g.gain, at, [
        [0.05, 0.5],
        [0.3, 0.9],
        [0.34, 0.0001],
      ]);
      noise(
        fx,
        at + 0.33,
        [
          [0.001, 2],
          [0.04, 0.0001],
        ],
        'bandpass',
        2100,
        0.8,
      );
      thump(fx, 560, 130, at + 0.33, 0.09, 0.9);
    },
    beat(at) {
      for (const [t, v] of [
        [0, 1],
        [0.21, 0.7],
      ]) {
        thump(fx, 88, 44, at + t, 0.2, v);
        thump(fx, 330, 140, at + t, 0.1, v * 0.9, 'triangle');
      }
    },
    ink(at) {
      noise(
        fx,
        at,
        [
          [0.004, 1.8],
          [0.24, 0.0001],
        ],
        'lowpass',
        1300,
        2,
        190,
      );
      thump(fx, 260, 70, at, 0.22, 0.8);
      for (let i = 0; i < 6; i++) {
        const f = rnd(420, 180);
        thump(fx, f, f * 2.3, at + 0.1 + i * 0.06 + rnd(0.03), 0.055, 0.3);
      }
    },
    burst(at) {
      noise(
        fx,
        at,
        [
          [0.001, 2.4],
          [0.045, 0.0001],
        ],
        'highpass',
        900,
        0.6,
      );
      thump(fx, 520, 90, at, 0.08, 1);
      noise(
        wet,
        at,
        [
          [0.001, 1.2],
          [0.06, 0.0001],
        ],
        'bandpass',
        1800,
        0.6,
      );
    },
    power(at) {
      [0, 2, 4, 5].forEach((d, i) => keys(fx, deg(d) + 12, at + i * 0.08, 1.2, 0.15));
      noise(
        fx,
        at,
        [
          [0.4, 0.22],
          [0.6, 0.0001],
        ],
        'bandpass',
        900,
        1.2,
        5200,
      );
    },
    round(at) {
      thump(fx, 140, 42, at, 0.55, 1.1);
      thump(fx, 420, 120, at, 0.06, 0.4, 'triangle');
      noise(
        fx,
        at,
        [
          [0.004, 0.5],
          [1.3, 0.0001],
        ],
        'bandpass',
        4800,
        0.5,
      );
      noise(
        wet,
        at,
        [
          [0.004, 0.9],
          [1.8, 0.0001],
        ],
        'bandpass',
        3600,
        0.5,
      );
      [50, 57, 62, 65, 69].forEach((m, k) => keys(fx, m + 12, at + k * 0.012, 1.6, 0.1));
    },
    // five seconds that climb: exactly as long as you have to choose a power
    rise(at) {
      noise(
        fx,
        at,
        [
          [2.5, 0.05],
          [4.9, 0.3],
          [5, 0.0001],
        ],
        'bandpass',
        420,
        0.9,
        6000,
      );
      noise(
        wet,
        at,
        [
          [3, 0.04],
          [4.9, 0.22],
          [5, 0.0001],
        ],
        'bandpass',
        800,
        0.7,
        7500,
      );
      for (const m of [50, 57, 62])
        for (const d of [-9, 9]) {
          const g = gain(0, fx),
            b = filter('lowpass', 350, 1.5, g),
            o = osc(b, hz(m) * 2 ** (d / 1200), at, 5, 'sawtooth');
          o.frequency.exponentialRampToValueAtTime(hz(m + 12) * 2 ** (d / 1200), at + 4.95);
          b.frequency.setValueAtTime(350, at);
          b.frequency.exponentialRampToValueAtTime(3200, at + 4.9);
          shape(g.gain, at, [
            [0.3, 0.012],
            [3, 0.03],
            [4.9, 0.06],
            [5, 0.0001],
          ]);
          g.connect(gain(0.6, wet));
        }
    },
    heart(at) {
      [
        [65, 0],
        [69, 0.11],
        [74, 0.22],
      ].forEach(([m, t]) => {
        keys(fx, m + 12, at + t, 1, 0.2);
        bell(wet, m + 24, at + t, 0.7, 0.08);
      });
    },
    over(at) {
      dip(at, 1, 0.5);
      [
        [77, 0],
        [74, 0.22],
        [69, 0.44],
        [62, 0.7],
      ].forEach(([m, t]) => keys(fx, m, at + t, 1.6, 0.2, 0.7));
    },
    win(at) {
      thump(fx, 150, 38, at, 0.8, 1.2);
      noise(
        fx,
        at,
        [
          [0.004, 0.6],
          [1.8, 0.0001],
        ],
        'bandpass',
        4600,
        0.5,
      );
      cheer(at, 5.4, 2.6);
      cheer(at + 0.4, 4.6, 2);
      cheer(at + 1.6, 3.6, 1.6);
      for (let q = 0; q < 150; q++) {
        const t = 0.1 + rnd(4.6);
        noise(
          rnd(1) < 0.5 ? wet : fx,
          at + t,
          [
            [0.001, rnd(0.6, 0.2) * (1.2 - t / 5)],
            [rnd(0.028, 0.012), 0.0001],
          ],
          'bandpass',
          rnd(1900, 850),
          1.3,
        );
      }
      for (const [t, f] of [
        [0.5, 1400],
        [1.5, 1700],
        [2.6, 1500],
      ]) {
        const g = gain(0, wet),
          o = osc(g, f, at + t, 0.6);
        o.frequency.exponentialRampToValueAtTime(f * 1.5, at + t + 0.18);
        o.frequency.exponentialRampToValueAtTime(f * 1.1, at + t + 0.55);
        shape(g.gain, at + t, [
          [0.05, 0.08],
          [0.35, 0.06],
          [0.56, 0.0001],
        ]);
      }
    },
    press(at) {
      thump(fx, 520, 300, at, 0.05, 0.5, 'triangle');
      noise(
        fx,
        at,
        [
          [0.001, 0.4],
          [0.012, 0.0001],
        ],
        'bandpass',
        2600,
        1.5,
      );
    },
  };
  // ---- the music. Every part is recorded by itself, and the game mixes them while you play ----
  const stepLength = 60 / TEMPO / 4;
  // Many slightly out-of-tune saws spread from left to right: the big sound of trance. They start early, each at its own
  // moment, so that they never begin in step (that would click).
  const saws = (to, m, at, len, v, { voices = 7, spread = 17, width = 0.85 } = {}) => {
    for (let i = 0; i < voices; i++) {
      const x = voices > 1 ? (i / (voices - 1)) * 2 - 1 : 0,
        p = ctx.createStereoPanner(),
        o = ctx.createOscillator();
      p.pan.value = (i % 2 ? 1 : -1) * Math.abs(x) * width;
      p.connect(gain(v * (x ? 0.7 : 1), to));
      o.type = 'sawtooth';
      o.frequency.value = hz(m);
      o.detune.value = x * spread;
      o.connect(p);
      o.start(Math.max(0, at - rnd(0.04)));
      o.stop(at + len);
    }
  };
  const line = (p, pts) => {
    p.setValueAtTime(pts[0][1], pts[0][0]);
    for (const [t, v] of pts.slice(1)) p.linearRampToValueAtTime(v, t);
  };
  const PUMP = { warm: 0.1, gate: 0.15, lead: 0.55, pluck: 0.5, hook: 0.6, top: 0.5, party: 0.3 }; // how deep each part ducks under the kick
  function step(n, layer, at) {
    const i = n % 1024,
      bar = i >> 4,
      s = i % 16,
      turn = (bar >> 3) & 1,
      len = stepLength,
      [root, ...chord] = layer === 'party' ? PARTY_CHORDS[bar % 16] : CHORDS[bar % 32],
      on = (...l) => l.includes(layer),
      voices = [...chord, chord[1] + 12, chord[2] + 12];
    if (PUMP[layer] && s % 4 === 0)
      line(pump.gain, [
        [at, 1],
        [at + 0.012, PUMP[layer]],
        [at + len * 0.9, PUMP[layer] + (1 - PUMP[layer]) * 0.35],
        [at + len * 3.2, 1],
      ]);
    const pad = (open, v) => {
      const g = gain(0, pump),
        b = filter('lowpass', open, 0.5, filter('highpass', 130, 0.4, g)),
        end = at + len * 16;
      for (const m of chord) saws(b, m, at, len * 16 + 1, v, { voices: 5, spread: 13 });
      line(b.frequency, [
        [at, open * 0.7],
        [at + len * 8, open],
        [end + 0.9, open * 0.6],
      ]);
      line(g.gain, [
        [at, 0],
        [at + 0.25, 1],
        [end, 1],
        [end + 0.9, 0],
      ]);
      g.connect(gain(0.35, far));
    };
    const tune = (play, notes = TUNE[bar]) => {
      for (const [q, m, l] of notes) if (q === s) play(m, l * len, q % 4 === 0 ? 1 : 0.85);
    };
    const pluck = (m, v, bright, side) => {
      const p = ctx.createStereoPanner(),
        g = gain(0, p),
        b = filter('lowpass', 500, 2.2, filter('highpass', 160, 0.5, g));
      p.pan.value = side;
      p.connect(pump);
      p.connect(gain(0.42, echo));
      p.connect(gain(0.3, far));
      saws(b, m, at, 0.3, 0.5, { voices: 3, spread: 9, width: 0 });
      b.frequency.setValueAtTime(bright, at);
      b.frequency.exponentialRampToValueAtTime(420, at + 0.15);
      shape(g.gain, at, [
        [0.003, v],
        [0.09, v * 0.4],
        [0.24, 0.0001],
      ]);
    };
    // two lows an octave apart: a clean one to feel and a rough one to hear
    const bass = (m, l, v, open) => {
      const g = gain(0, band),
        w = filter('lowpass', open, 2.5, gain(1, g));
      osc(gain(0.62, g), hz(m), at, len * l + 0.04);
      for (const d of [-5, 5])
        osc(gain(0.62, w), hz(m + 12) * 2 ** (d / 1200), at, len * l + 0.04, 'sawtooth');
      w.frequency.setValueAtTime(open, at);
      w.frequency.exponentialRampToValueAtTime(330, at + len * l);
      shape(g.gain, at, [
        [0.006, v],
        [len * l * 0.7, v * 0.75],
        [len * l, 0.0001],
      ]);
    };
    const low = root < 32 ? root + 12 : root;
    // a kick you can feel: the pitch falls fast, then the low part rings on
    const kick = () => {
      const g = gain(0, band),
        o = osc(g, 240, at, 0.3);
      o.frequency.exponentialRampToValueAtTime(96, at + 0.018);
      o.frequency.exponentialRampToValueAtTime(54, at + 0.075);
      o.frequency.exponentialRampToValueAtTime(46, at + 0.28);
      shape(g.gain, at, [
        [0.002, 1],
        [0.06, 0.85],
        [0.15, 0.5],
        [0.22, 0.16],
        [0.29, 0.0001],
      ]);
      thump(band, 900, 190, at, 0.035, 0.4, 'triangle');
    };
    // twenty voices shouting "hey!"
    const hey = (t) => {
      const g = gain(0, band),
        a = mouth(g, 'ah', 3),
        e = mouth(g, 'ee', 3);
      g.connect(gain(0.8, far));
      shape(g.gain, t, [
        [0.02, 0.34],
        [0.12, 0.26],
        [0.26, 0.0001],
      ]);
      for (let q = 0; q < 20; q++) {
        const f = rnd(1) < 0.5 ? rnd(190, 130) : rnd(380, 250),
          o = osc(gain(0.045, q % 3 ? a : e), f * 0.9, t + rnd(0.02), 0.3, 'sawtooth');
        o.frequency.linearRampToValueAtTime(f * 1.15, t + 0.08);
        o.frequency.linearRampToValueAtTime(f * 0.85, t + 0.28);
      }
      noise(
        a,
        t,
        [
          [0.01, 0.4],
          [0.05, 0.0001],
        ],
        'bandpass',
        1500,
        0.6,
      );
    };
    if (on('warm')) {
      if (s === 0) pad(1500, 0.02);
      if (KEYS.includes(s)) for (const m of chord.slice(1)) keys(pump, m, at, 0.8, 0.07, 0.8);
    }
    if (on('hook'))
      tune((m, l, v) => {
        const g = gain(1, pump);
        g.connect(gain(0.45, echo));
        g.connect(gain(0.4, far));
        keys(g, m, at, l + 0.5, 0.2 * v, 0.9);
        keys(g, m + 12, at, l + 0.2, 0.07 * v, 0.6);
        bell(g, m + 12, at, 0.7, 0.03 * v);
      });
    if (on('pluck')) {
      const loud = ACCENT.includes(s),
        wave = 0.5 - 0.5 * Math.cos((i / 128) * Math.PI * 2);
      pluck(
        voices[PLUCK[turn][s]] + 12,
        loud ? 0.15 : 0.09,
        (loud ? 3000 : 1700) + 1500 * wave,
        s % 2 ? 0.45 : -0.45,
      );
    }
    if (on('bass') && s % 4 === 2) bass(low + (turn && s === 14 ? 12 : 0), 1.8, 0.34, 1700);
    if (on('bass') && turn && s === 7) bass(low, 0.9, 0.2, 1300);
    if (on('roll') && s % 4)
      bass(
        low + (s % 8 === 7 || (turn && s % 8 === 2) ? 12 : 0),
        0.94,
        [0, 0.27, 0.31, 0.34][s % 4],
        1000 + (1300 * (bar % 8)) / 7,
      );
    // everything at once: brass, a bouncing bass, claps, bells and a crowd that shouts along
    if (on('party')) {
      if (s % 4 === 0) kick();
      if (s % 4 === 2) {
        bass(low, 1.7, 0.3, 2000);
        noise(
          band,
          at,
          [
            [0.003, 0.4],
            [0.12, 0.0001],
          ],
          'bandpass',
          7400,
          0.9,
        );
      } else if (s % 8 === 7) bass(low + 12, 0.9, 0.24, 1700);
      if (s % 8 === 4)
        for (const t of [0, 0.011, 0.022, 0.034])
          noise(
            band,
            at + t,
            [
              [0.001, 0.5],
              [t > 0.03 ? 0.15 : 0.012, 0.0001],
            ],
            'bandpass',
            1450,
            0.9,
          );
      noise(
        band,
        at,
        [
          [0.005, [0.12, 0.22, 0.16, 0.3][s % 4]],
          [0.05, 0.0001],
        ],
        'bandpass',
        6400,
        1.2,
      );
      if (BRASS.includes(s)) {
        const l = s === 12 ? 0.34 : 0.17,
          g = gain(0, pump),
          b = filter('lowpass', 900, 1.1, filter('highpass', 150, 0.5, g));
        for (const m of [...chord, chord[1] + 12]) saws(b, m, at, l + 0.1, 0.045, { voices: 5, spread: 12 });
        line(b.frequency, [
          [at, 900],
          [at + 0.035, 3900],
          [at + l, 1500],
        ]);
        line(g.gain, [
          [at, 0],
          [at + 0.01, 1],
          [at + l * 0.7, 0.7],
          [at + l, 0],
        ]);
        g.connect(gain(0.3, far));
      }
      tune(
        (m, l, v) => {
          const g = gain(1, pump);
          g.connect(gain(0.3, echo));
          g.connect(gain(0.4, far));
          mallet(g, m, at, 0.8, 0.21 * v);
          bell(g, m + 12, at, 0.6, 0.045 * v);
          const h = gain(0, g),
            b = filter('lowpass', 4200, 0.7, filter('highpass', 240, 0.5, h));
          saws(b, m, at, l + 0.1, 0.064 * v, { spread: 17 });
          line(h.gain, [
            [at, 0],
            [at + 0.01, 1],
            [at + l * 0.85, 0.7],
            [at + l + 0.06, 0],
          ]);
        },
        PARTY_TUNE[bar % 16],
      );
      if (bar % 4 > 1 && (s === 4 || s === 12)) hey(at);
      if (bar % 8 === 7 && s > 7 && s % 2 === 0) hey(at);
      if (bar % 8 === 0 && s === 0) {
        noise(
          far,
          at,
          [
            [0.004, 0.8],
            [2, 0.0001],
          ],
          'bandpass',
          5200,
          0.5,
        );
        noise(
          band,
          at,
          [
            [0.004, 0.35],
            [1.1, 0.0001],
          ],
          'bandpass',
          6200,
          0.6,
        );
      }
    }
    if (on('beat')) {
      if (s % 4 === 0) {
        kick();
        noise(
          band,
          at,
          [
            [0.001, 0.5],
            [0.01, 0.0001],
          ],
          'bandpass',
          2600,
          0.8,
        );
      }
      if (s % 4 === 2)
        noise(
          band,
          at,
          [
            [0.003, 0.55],
            [0.12, 0.0001],
          ],
          'bandpass',
          7400,
          0.9,
        );
    }
    if (on('clap')) {
      if (s % 8 === 4) {
        for (const t of [0, 0.011, 0.022])
          noise(
            band,
            at + t,
            [
              [0.001, 0.45],
              [t === 0.022 ? 0.13 : 0.012, 0.0001],
            ],
            'bandpass',
            1450,
            0.9,
          );
        noise(
          far,
          at,
          [
            [0.002, 0.5],
            [0.16, 0.0001],
          ],
          'bandpass',
          1500,
          1,
        );
      }
      if (bar % 4 === 3 && s >= 12) {
        const k = ((s - 11) / 4) * (bar % 8 === 7 ? 1 : 0.6);
        noise(
          band,
          at,
          [
            [0.001, 0.5 * k],
            [0.08, 0.0001],
          ],
          'bandpass',
          1500,
          0.8,
        );
        thump(band, 230, 150, at, 0.07, 0.35 * k, 'triangle');
      }
      if (bar % 8 === 7 && s === 8)
        noise(
          far,
          at,
          [
            [len * 7.8, 0.55],
            [len * 8.2, 0.0001],
          ],
          'bandpass',
          2400,
          0.8,
          7000,
        ); // a wave that rolls in
      if (bar % 8 === 0 && s === 0) {
        noise(
          far,
          at,
          [
            [0.004, 0.8],
            [2, 0.0001],
          ],
          'bandpass',
          5200,
          0.5,
        );
        noise(
          band,
          at,
          [
            [0.004, 0.3],
            [1.1, 0.0001],
          ],
          'bandpass',
          6200,
          0.6,
        );
      } // and breaks
    }
    if (on('shake'))
      noise(
        band,
        at,
        [
          [0.005, [0.16, 0.26, 0.2, 0.34][s % 4]],
          [s % 4 === 3 ? 0.06 : 0.04, 0.0001],
        ],
        'bandpass',
        6400,
        1.2,
      );
    if (on('gate') && s === 0) {
      const g = gain(0, pump),
        b = filter('lowpass', 1500, 0.8, filter('highpass', 220, 0.5, g)),
        open = 1500 + (2300 * (bar % 8)) / 7;
      for (const m of [...chord, chord[1] + 12])
        saws(b, m, at, len * 16 + 0.1, 0.034, { voices: 5, spread: 16 });
      line(b.frequency, [
        [at, open],
        [at + len * 16, open + 300],
      ]);
      GATE[turn].forEach((v, q) => {
        const t = at + q * len;
        if (v)
          line(g.gain, [
            [t, 0],
            [t + 0.006, 1],
            [t + len * 0.62, 0.85],
            [t + len * 0.95, 0],
          ]);
      });
      g.connect(gain(0.35, far));
      g.connect(gain(0.22, echo));
    }
    if (on('lead'))
      tune((m, l, v) => {
        const g = gain(0, pump),
          b = filter('lowpass', 1600, 0.7, filter('highpass', 240, 0.5, g));
        g.connect(gain(0.4, echo));
        g.connect(gain(0.55, far));
        saws(b, m, at, l + 0.2, 0.062 * v, { spread: 19 });
        saws(b, m - 12, at, l + 0.2, 0.03 * v, { voices: 3, spread: 8 });
        if (l > 0.4) saws(b, m + 12, at, l + 0.2, 0.012 * v, { voices: 3, spread: 11 });
        line(b.frequency, [
          [at, 1600],
          [at + 0.05, 4600],
          [at + l + 0.15, 3000],
        ]);
        line(g.gain, [
          [at, 0],
          [at + 0.012, 1],
          [at + 0.12, 0.82],
          [at + l * 0.92, 0.72],
          [at + l + 0.12, 0],
        ]);
      });
    if (on('top')) {
      if (s % 2 === 0 || s % 8 === 3) {
        const g = gain(1, pump);
        g.connect(gain(0.4, echo));
        bell(g, voices[(s * 3 + bar) % 6] + 24, at, 0.4, 0.05);
      }
      if (s % 4 === 2)
        noise(
          band,
          at,
          [
            [0.002, 0.2],
            [0.26, 0.0001],
          ],
          'bandpass',
          8400,
          1.6,
        );
    }
    // the start screen: the same song, half asleep
    if (on('calm')) {
      if (s === 0) pad(1050, 0.024);
      tune((m, l, v) => {
        if (s % 6 === 0 || s === 9) {
          const g = gain(1, band);
          g.connect(gain(0.6, echo));
          g.connect(gain(0.5, far));
          keys(g, m, at, l + 0.9, 0.17 * v, 0.7);
        }
      });
      if (s % 4 === 2) pluck(voices[PLUCK[turn][s]] + 12, 0.06, 1300, s % 8 === 2 ? 0.5 : -0.5);
    }
    // round 6, lights out: the drums fall away and only a heartbeat stays
    if (on('dark')) {
      if (s === 0) pad(620, 0.034);
      if (s === 0 || s === 3) thump(band, 92, 43, at, 0.3, s ? 0.55 : 0.8);
      if (s === 0 || s === 6 || s === 11) bass(low, 2.4, 0.26, 700);
      pluck(voices[PLUCK[turn][s]], ACCENT.includes(s) ? 0.1 : 0.05, 1100, s % 2 ? 0.6 : -0.6);
    }
  }
  // ---- things that change while playing ----
  const hold = (p, v, at, t) => {
    p.cancelScheduledValues(at);
    p.setTargetAtTime(v, at, t);
  };
  const tension = (on, at) => hold(hush.frequency, on ? 420 : 19000, at, on ? 0.05 : 0.12);
  const mg = gain(0, limit),
    mm = mouth(mg, 'uh', 1.6),
    ms = ctx.createBufferSource();
  ms.buffer = nb;
  ms.loop = true;
  ms.connect(gain(0.5, mm));
  for (const f of [138, 171, 205, 262, 311]) {
    const o = osc(gain(0.035, mm), f, 0, 1e6, 'sawtooth'),
      l = osc(gain(f * 0.05, o.frequency), rnd(0.9, 0.3), 0, 1e6);
    void l;
  }
  ms.start(0);
  const murmur = (v, at) => hold(mg.gain, v * 0.16, at, 0.5);
  const volumes = (effects, music) => {
    fxOut.gain.value = wet.gain.value = effects;
    musicOut.gain.value = music;
  };
  return { out, sfx, step, stepLength, tension, murmur, volumes };
}
