import * as T from 'three';

export const $ = (id) => document.getElementById(id),
  V = (x, y, z) => new T.Vector3(x, y, z),
  lerp = T.MathUtils.lerp,
  clamp = T.MathUtils.clamp,
  rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
export const C = {
  pitch: '#1f6b45',
  pitch2: '#267a50',
  cream: '#fff1d6',
  coral: '#ff6f59',
  coralLight: '#ffb59c',
  teal: '#0f8f8c',
  glove: '#2b63f0',
  gold: '#ffc233',
  plum: '#3b1537',
  plum2: '#5c2150',
  curtain: '#a3213f',
};
// Tests set window.testMode before the page loads. 'step' moves time by hand, 'rules' also skips all drawing.
export const lite = window.testMode === 'rules';
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
