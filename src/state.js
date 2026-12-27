import { Brain } from './brain.js';

export const fx = {
  cheer: 0,
  ripple: null,
  camZ: 13,
  mute: false,
  best: 0,
};
try {
  fx.best = +localStorage.getItem('octavia-best') || 0;
} catch {
  /* fine */
}
export const LAG = 0.3; // she reacts a third of a second late, so a quick flick fools her
export const S = {
  mode: 'title',
  t: 0,
  clock: 0,
  max: 1,
  lives: 3,
  goals: 0,
  score: 0,
  shots: 0,
  combo: 0,
  stars: 0,
  boss: 0,
  round: 1,
  brain: new Brain(),
  gloves: [],
  log: [],
  hist: [],
  pow: {},
  slow: 1,
  shake: 0,
  wait: 0,
  sway: 0,
  amp: 0,
  wantAmp: 0,
  dark: 0,
  wantDark: 0,
  duck: 0,
  dance: 0,
};
