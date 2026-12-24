// The goalkeeper's brain and the rules. No drawing here, so it can be tested by itself.
export const GOAL = { w: 8, h: 3.2 },
  REACH = 0.53,
  BODY = { x: 0, y: 1.45, r: 0.78 },
  BALL = 0.2;
const NX = 25,
  NY = 10,
  cells = [];
for (let j = 0; j < NY; j++)
  for (let i = 0; i < NX; i++)
    cells.push({ x: ((i + 0.5) / NX) * GOAL.w - GOAL.w / 2, y: ((j + 0.5) / NY) * GOAL.h });
const N = cells.length,
  bump = (c, x, y, s) => Math.exp(-((c.x - x) ** 2 + (c.y - y) ** 2) / (2 * s * s));
export const cellAt = (x, y) =>
  Math.max(0, Math.min(NX - 1, Math.floor(((x + GOAL.w / 2) / GOAL.w) * NX))) +
  NX * Math.max(0, Math.min(NY - 1, Math.floor((y / GOAL.h) * NY)));
const norm = (a) => {
  let t = 0;
  for (const v of a) t += v;
  return a.map((v) => v / t);
};
const fill = (f) => norm(cells.map(f));
const EVEN = fill(() => 1);
// Before she knows you: most people aim for the sides and corners, and avoid her body.
const START_AT = (c) =>
  bump(c, -3, 0.6, 0.9) + bump(c, 3, 0.6, 0.9) + bump(c, -3, 2.6, 0.9) + bump(c, 3, 2.6, 0.9);
const START = fill(
  (c) =>
    0.25 +
    bump(c, -3, 0.6, 0.8) +
    bump(c, 3, 0.6, 0.8) +
    0.8 * bump(c, -3, 2.6, 0.8) +
    0.8 * bump(c, 3, 2.6, 0.8),
);
export class Brain {
  constructor(rand = Math.random) {
    this.rand = rand;
    this.shots = [];
    this.w = [0.32, 0.13, 0.11, 0.11, 0.09, 0.07, 0.09, 0.05, 0.03];
    this.p = EVEN;
  }
  // hover: roughly where you were aiming a moment before you clicked. She never sees the click itself.
  think(star, hover = null) {
    const S = this.shots,
      n = S.length,
      last = S[n - 1],
      mix = (f, e = 0.15) => {
        const a = fill(f);
        return a.map((v, i) => (1 - e) * v + e * EVEN[i]);
      };
    const E = [EVEN, START, null, null, null, null, null, null, null];
    if (hover) {
      E[7] = mix((c) => bump(c, hover.x, hover.y, 0.5) + 1e-5, 0.1);
      E[8] = mix((c) => (1 - bump(c, hover.x, hover.y, 1.6)) * (0.3 + START_AT(c)) + 1e-3);
    }
    if (n) {
      E[2] = mix((c) => {
        let v = 1e-4;
        for (let i = 0; i < n; i++) v += 0.93 ** (n - 1 - i) * bump(c, S[i].x, S[i].y, 0.6);
        return v;
      });
      E[4] = mix((c) => 1 - bump(c, last.x, last.y, 1.7) + 0.02);
      E[5] = mix((c) => bump(c, -last.x, last.y, 0.8) + 0.5 * bump(c, -last.x, GOAL.h - last.y, 0.8) + 1e-4);
    }
    if (n > 1)
      E[3] = mix((c) => {
        let v = 1e-3;
        for (let i = 1; i < n; i++) v += bump(S[i - 1], last.x, last.y, 1) * bump(c, S[i].x, S[i].y, 0.6);
        return v;
      });
    if (star) E[6] = mix((c) => bump(c, star.x, star.y, 0.4) + 1e-5);
    const act = E.map((e, i) => (e ? this.w[i] : 0)),
      t = act.reduce((a, b) => a + b, 0);
    this.p = cells.map((_, i) => E.reduce((a, e, k) => a + (e ? (act[k] / t) * e[i] : 0), 0));
    this.E = E;
    return this.p;
  }
  // Put each glove where it catches the most of what is still uncovered.
  gloves(k, first = null) {
    const left = this.p.map((v, i) =>
        Math.hypot(cells[i].x - BODY.x, cells[i].y - BODY.y) < BODY.r ? 0 : v,
      ),
      out = [];
    if (first) {
      out.push(first);
      for (let i = 0; i < N; i++)
        if ((cells[i].x - first.x) ** 2 + (cells[i].y - first.y) ** 2 < REACH * REACH) left[i] = 0;
    }
    for (let g = out.length; g < k; g++) {
      let best = -1,
        at = null;
      for (const c of cells) {
        if (Math.hypot(c.x - BODY.x, c.y - BODY.y) < BODY.r + 0.25) continue;
        let v = 0;
        for (let i = 0; i < N; i++)
          if (left[i] && (cells[i].x - c.x) ** 2 + (cells[i].y - c.y) ** 2 < REACH * REACH) v += left[i];
        v *= 1 + 0.06 * this.rand();
        if (v > best) {
          best = v;
          at = c;
        }
      }
      out.push({ x: at.x, y: Math.max(0.35, Math.min(GOAL.h - 0.3, at.y)), sure: best });
      for (let i = 0; i < N; i++)
        if ((cells[i].x - at.x) ** 2 + (cells[i].y - at.y) ** 2 < REACH * REACH) left[i] = 0;
    }
    return out;
  }
  read(x, y) {
    const v = this.p[cellAt(x, y)];
    let total = 0;
    for (const chance of this.p) {
      if (chance < v) total += chance;
      else if (chance === v) total += chance / 2;
    }
    return total;
  }
  learn(x, y) {
    const i = cellAt(x, y);
    const m = this.w.map((w, k) => w * (this.E[k] ? this.E[k][i] : this.p[i])),
      t = m.reduce((a, b) => a + b, 0);
    this.w = m.map((v) => (0.94 * v) / t + 0.06 / 9);
    this.shots.push({ x, y });
    const over = this.w[7] - 0.28;
    if (over > 0) {
      this.w[7] = 0.28;
      this.w[0] += over;
    } // she never trusts your aim completely
  }
}
export const GRID = { nx: NX, ny: NY, cells };
export const glovesFor = (goals) => Math.min(8, 1 + Math.floor(goals / 3));
export const clockFor = (shot) => Math.max(1.25, 3 - shot * 0.055);
export const ROUNDS = [
  '',
  'Watch her eyes',
  'Now she watches your aim',
  'Ink!',
  'Can you trust her eyes?',
  'Moving goal',
  'Lights out',
  'Everything at once',
  'All eight gloves',
];
export const TO_WIN = 4;
export function judge(x, y, gloves, grip = 1) {
  if (Math.abs(x) > GOAL.w / 2 - BALL * 0.5 || y > GOAL.h - BALL * 0.5) return { kind: 'miss' };
  let near = 9,
    by = -1;
  gloves.forEach((g, i) => {
    const d = Math.hypot(g.x - x, g.y - y);
    if (d < near) {
      near = d;
      by = i;
    }
  });
  if (near < REACH * grip) return { kind: 'save', by };
  if (Math.hypot(x - BODY.x, y - BODY.y) < BODY.r) return { kind: 'save', by: -1 };
  return { kind: 'goal', close: near < REACH * grip + 0.3 };
}
