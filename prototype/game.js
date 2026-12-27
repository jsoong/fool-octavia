import * as T from 'three';
import { Brain, judge, glovesFor, clockFor, GOAL, GRID, REACH, ROUNDS, TO_WIN } from './brain.js';
import { report, reading } from './stats.js';
import { createParty, flyPoints, stamp } from './party.js';
import { createStorm } from './storm.js';
import { audio, beat, music, murmur, play, rise, setSound, tension } from './sound.js';
const $ = (id) => document.getElementById(id),
  V = (x, y, z) => new T.Vector3(x, y, z),
  lerp = T.MathUtils.lerp,
  clamp = T.MathUtils.clamp,
  rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const C = {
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
const lite = window.testMode === 'rules';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- stage ----------
const R = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, 2));
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFShadowMap;
R.toneMapping = T.ACESFilmicToneMapping;
R.toneMappingExposure = 1.12;
const scene = new T.Scene();
scene.background = new T.Color(C.plum);
scene.fog = new T.Fog(C.plum, 22, 44);
const cam = new T.PerspectiveCamera(38, 1, 0.1, 80);
let camZ = 13;
function size() {
  const w = innerWidth,
    h = innerHeight;
  R.setSize(w, h, false);
  cam.aspect = w / h;
  camZ = Math.max(12.4, 4.9 / (Math.tan(T.MathUtils.degToRad(19)) * cam.aspect));
  scene.fog.near = camZ + 9;
  scene.fog.far = camZ + 31;
  cam.updateProjectionMatrix();
  cam.position.set(0, 2.35, camZ);
  cam.lookAt(0, 1.65, 0);
  cam.updateMatrixWorld();
  const screenY = (point) => Math.round(((1 - point.project(cam).y) * h) / 2),
    bar = screenY(V(0, GOAL.h, 0)),
    line = screenY(V(0, 0, 0)),
    ballY = screenY(V(0, HOME.y, HOME.z)),
    under = h > w ? `${ballY + 8}px` : 'calc(var(--line) + 12px)';
  document.documentElement.style.setProperty('--bar', `${bar}px`);
  document.documentElement.style.setProperty('--line', `${line}px`);
  document.documentElement.style.setProperty('--under', under);
}
addEventListener('resize', size);
const sky = new T.HemisphereLight('#ffe2c4', '#2c3b4f', 1.15);
scene.add(sky);
const G = new T.Group();
scene.add(G); // everything that moves with the goal
const lamp = new T.SpotLight('#fff0c8', 0, 40, 0.13, 0.55, 1.1);
lamp.position.set(0, 5, 13);
scene.add(lamp, lamp.target);
const sun = new T.DirectionalLight('#ffd7a0', 3.1);
sun.position.set(-6, 11, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -4, near: 1, far: 34 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 5;
scene.add(sun);
const rim = new T.PointLight('#ff86c8', 60, 16, 1.6);
rim.position.set(4.5, 5, -3);
scene.add(rim);
const rim2 = new T.PointLight('#66d9ff', 34, 14, 1.6);
rim2.position.set(-5, 3.6, -3);
scene.add(rim2);
const paint = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const felt = paint(256, 256, (g, w, h) => {
  const d = g.createImageData(w, h);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 110 + Math.random() * 90;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
});
felt.wrapS = felt.wrapT = T.RepeatWrapping;
felt.repeat.set(4, 4);
felt.colorSpace = T.NoColorSpace;
const mat = (color, o = {}) =>
  new T.MeshStandardMaterial({ color, roughness: 0.86, bumpMap: felt, bumpScale: 0.9, ...o });
const mesh = (geo, m, x = 0, y = 0, z = 0, cast = true) => {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = cast;
  o.receiveShadow = true;
  return o;
};
const ball3 = (r, m, x, y, z) => mesh(new T.SphereGeometry(r, 32, 24), m, x, y, z);

const grass = paint(1024, 1024, (g, w, h) => {
  for (let i = 0; i < 10; i++) {
    g.fillStyle = i % 2 ? C.pitch : C.pitch2;
    g.fillRect(0, (i * h) / 10, w, h / 10 + 1);
  }
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,190' : '0,30,20'},${Math.random() * 0.09})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 5);
  }
  g.strokeStyle = 'rgba(255,244,220,.85)';
  g.lineWidth = 7;
});
grass.wrapS = grass.wrapT = T.RepeatWrapping;
grass.repeat.set(3, 3);
const floor = mesh(
  new T.PlaneGeometry(90, 90),
  new T.MeshStandardMaterial({ map: grass, roughness: 0.95, bumpMap: felt, bumpScale: 1.5 }),
  0,
  0,
  0,
  false,
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);
const line = (w, d, x, z) => {
  const l = mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshStandardMaterial({ color: '#fff4dc', roughness: 1 }),
    x,
    0.012,
    z,
    false,
  );
  l.rotation.x = -Math.PI / 2;
  scene.add(l);
};
line(17, 0.12, 0, 0);
line(0.12, 3, -5.9, 1.5);
line(0.12, 3, 5.9, 1.5);
line(11.9, 0.12, 0, 5 - 2);
const spot = mesh(
  new T.CircleGeometry(0.24, 32),
  new T.MeshStandardMaterial({ color: '#fff4dc' }),
  0,
  0.014,
  5.6,
  false,
);
spot.rotation.x = -Math.PI / 2;
scene.add(spot);

// goal and net
const post = mat(C.cream, { roughness: 0.5 }),
  W = GOAL.w,
  H = GOAL.h,
  cyl = (l, r = 0.11) => new T.CylinderGeometry(r, r, l, 20);
G.add(mesh(cyl(H + 0.1), post, -W / 2, H / 2, 0), mesh(cyl(H + 0.1), post, W / 2, H / 2, 0));
{
  const b = mesh(cyl(W + 0.22), post, 0, H, 0);
  b.rotation.z = Math.PI / 2;
  G.add(b);
}
const netTex = (u, v) => {
  const t = paint(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    g.strokeStyle = 'rgba(255,246,226,.92)';
    g.lineWidth = 5;
    g.strokeRect(0, 0, 64, 64);
  });
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(u, v);
  return t;
};
const netMat = (u, v) =>
  new T.MeshStandardMaterial({
    map: netTex(u, v),
    transparent: true,
    side: T.DoubleSide,
    roughness: 1,
    depthWrite: false,
    opacity: 0.8,
  });
const net = new T.Mesh(new T.PlaneGeometry(W, H, 40, 16), netMat(24, 10));
net.position.set(0, H / 2, -1.7);
G.add(net);
const netRest = net.geometry.attributes.position.array.slice();
for (const s of [-1, 1]) {
  const n = new T.Mesh(new T.PlaneGeometry(1.7, H), netMat(5, 10));
  n.position.set((s * W) / 2, H / 2, -0.85);
  n.rotation.y = Math.PI / 2;
  G.add(n);
}
{
  const n = new T.Mesh(new T.PlaneGeometry(W, 1.7), netMat(24, 5));
  n.position.set(0, H, -0.85);
  n.rotation.x = Math.PI / 2;
  G.add(n);
}
let ripple = null;
function rippleNet(t) {
  const p = net.geometry.attributes.position,
    a = p.array;
  for (let i = 0; i < p.count; i++) {
    let z = Math.sin(t * 1.3 + netRest[i * 3] * 1.1) * 0.025;
    if (ripple) {
      const d = Math.hypot(netRest[i * 3] - ripple.x, netRest[i * 3 + 1] + H / 2 - ripple.y);
      z -= ripple.a * Math.exp(-d * d * 0.9) * Math.cos(ripple.t * 13 - d * 2.2);
    }
    a[i * 3 + 2] = z;
  }
  p.needsUpdate = true;
}

// theater: curtains, bunting, bulbs, crowd
const curtain = (s) => {
  const g = new T.PlaneGeometry(5.4, 13, 60, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setZ(i, Math.sin(p.getX(i) * 5.2) * 0.34 + Math.sin(p.getX(i) * 11) * 0.08);
  g.computeVertexNormals();
  const m = mesh(g, mat(C.curtain, { side: T.DoubleSide, roughness: 0.75 }), s * 9.6, 5.4, -3.4, false);
  m.rotation.y = -s * 0.32;
  return m;
};
const curtains = [curtain(-1), curtain(1)];
scene.add(...curtains);
{
  const g = new T.PlaneGeometry(30, 2.6, 160, 6),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    p.setZ(i, Math.sin(x * 4.6) * 0.22);
    if (y < -1.2) p.setY(i, y - Math.abs(Math.sin(x * 0.78)) * 0.7);
  }
  g.computeVertexNormals();
  scene.add(mesh(g, mat('#8b1a38', { side: T.DoubleSide, roughness: 0.75 }), 0, 7.9, -3, false));
}
const back = mesh(
  new T.PlaneGeometry(44, 20),
  new T.MeshBasicMaterial({
    map: paint(512, 256, (g, w, h) => {
      const k = g.createLinearGradient(0, 0, 0, h);
      k.addColorStop(0, '#3a1440');
      k.addColorStop(0.55, '#a83a56');
      k.addColorStop(1, '#ffa45c');
      g.fillStyle = k;
      g.fillRect(0, 0, w, h);
      g.globalAlpha = 0.1;
      g.fillStyle = '#fff2c9';
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.moveTo(w / 2, h * 1.1);
        g.arc(w / 2, h * 1.1, 700, -Math.PI + i * 0.36, -Math.PI + i * 0.36 + 0.17);
        g.fill();
      }
    }),
    fog: false,
  }),
  0,
  6,
  -13,
  false,
);
scene.add(back);
const FLAGS = ['#ffc233', '#ff6f59', '#0f8f8c', '#fff1d6', '#7a4bd1'],
  flags = [];
{
  const sh = new T.Shape();
  sh.moveTo(-0.24, 0);
  sh.lineTo(0.24, 0);
  sh.lineTo(0, -0.52);
  const g = new T.ShapeGeometry(sh);
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 25; i++) {
      const u = i / 24,
        m = mesh(
          g,
          mat(FLAGS[(i + r) % 5], { side: T.DoubleSide }),
          (u - 0.5) * 17,
          5.9 + r * 0.5 - Math.sin((u * Math.PI * 2) % Math.PI) * 0.75,
          -4.4 - r * 2.2,
          false,
        );
      flags.push(m);
      scene.add(m);
    }
}
const crowdN = 84,
  crowd = new T.InstancedMesh(new T.SphereGeometry(0.55, 18, 14), mat('#ffffff'), crowdN),
  eyesI = new T.InstancedMesh(
    new T.SphereGeometry(0.075, 10, 8),
    new T.MeshStandardMaterial({ color: '#1b0d1c', roughness: 0.25 }),
    crowdN * 2,
  ),
  fans = [],
  O = new T.Object3D();
for (let i = 0; i < crowdN; i++) {
  const r = Math.floor(i / 28),
    x = ((i % 28) - 13.5) * 0.98 + rnd(0.2, -0.2) + (r % 2) * 0.45;
  fans.push({ x, y: 0.75 + r * 0.95, z: -5 - r * 1.25, p: rnd(6.28), s: rnd(1.12, 0.8), k: rnd(1.4, 0.7) });
  crowd.setColorAt(
    i,
    new T.Color(
      ['#f2a65a', '#e76f8a', '#6fb7a9', '#8b7fd6', '#f2d06b', '#d9694f', '#73a7de'][(i * 5) % 7],
    ).multiplyScalar(0.42),
  );
}
scene.add(crowd, eyesI);
let cheer = 0,
  party = null,
  storm = null;
const eyeAt = V(0, 0, 0),
  body = { position: V(0, 0, 0), rotation: new T.Euler() };
function moveCrowd(t) {
  fans.forEach((f, i) => {
    if (storm?.on) {
      const p = storm.place(i, f);
      O.position.set(p.x, p.y, p.z);
      O.rotation.set(0, p.yaw, p.tilt);
      O.scale.set(f.s * (1 - p.squash * 0.5), f.s * (1.12 + p.squash), f.s * (1 - p.squash * 0.5));
    } else {
      const hop =
        Math.abs(Math.sin(t * (3 + cheer * 6) * f.k + f.p)) * (0.05 + cheer * 0.3) +
        (party?.jump(f.x, f.k - 0.7) ?? 0);
      O.position.set(f.x, f.y + hop, f.z);
      O.rotation.set(0, 0, Math.sin(t * 2 + f.p) * 0.07);
      O.scale.set(f.s * (1 - hop * 0.12), f.s * (1.12 + hop * 0.2), f.s);
    }
    O.updateMatrix();
    crowd.setMatrixAt(i, O.matrix);
    storm?.on && storm.hat(i, f, O);
    body.position.copy(O.position);
    body.rotation.copy(O.rotation);
    for (const s of [0, 1]) {
      eyeAt.set((s ? 0.17 : -0.17) * f.s, 0.16 * f.s, 0.5 * f.s).applyEuler(body.rotation);
      O.position.copy(body.position).add(eyeAt);
      O.scale.setScalar(f.s);
      O.updateMatrix();
      eyesI.setMatrixAt(i * 2 + s, O.matrix);
    }
  });
  crowd.instanceMatrix.needsUpdate = eyesI.instanceMatrix.needsUpdate = true;
}

// ---------- Octavia ----------
const oct = new T.Group();
G.add(oct);
const skin = mat(C.coral, { roughness: 0.62, bumpScale: 0.6 });
const head = new T.Group();
head.position.set(0, 1.42, 0);
oct.add(head);
{
  const g = new T.SphereGeometry(1, 48, 36),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      k = 1 + 0.1 * Math.max(0, y) - 0.16 * Math.max(0, -y);
    p.setXYZ(i, p.getX(i) * k * 0.96, y * (y > 0 ? 1.18 : 0.82), p.getZ(i) * k * 0.86);
  }
  g.computeVertexNormals();
  head.add(mesh(g, skin, 0, 0.12, 0));
}
for (const [x, y, z, r] of [
  [-0.5, 1, 0.42, 0.12],
  [-0.2, 1.17, 0.4, 0.08],
  [0.55, 0.92, 0.42, 0.1],
  [0.33, 1.14, 0.36, 0.06],
  [-0.7, 0.72, 0.42, 0.07],
]) {
  const s = ball3(r, mat('#e2513f'), x, y, z);
  s.scale.z = 0.4;
  head.add(s);
}
for (const s of [-1, 1]) {
  const c = ball3(0.17, mat('#ff9a8a'), s * 0.66, -0.2, 0.62);
  c.scale.z = 0.35;
  head.add(c);
}
const white = new T.MeshStandardMaterial({ color: '#fffdf6', roughness: 0.18 }),
  dark = new T.MeshStandardMaterial({ color: '#1a0b1e', roughness: 0.08 }),
  glint = new T.MeshBasicMaterial({ color: '#fff' });
const eyes = [-1, 1].map((s) => {
  const g = new T.Group();
  g.position.set(s * 0.4, 0.22, 0.66);
  g.add(ball3(0.35, white, 0, 0, 0));
  const pu = new T.Group();
  const d = ball3(0.2, dark, 0, 0, 0);
  d.scale.z = 0.45;
  pu.add(d);
  const l = new T.Mesh(new T.SphereGeometry(0.055, 10, 8), glint);
  l.position.set(-0.06, 0.08, 0.09);
  pu.add(l);
  g.add(pu);
  const lid = mesh(new T.SphereGeometry(0.375, 28, 14, 0, 6.2832, 0, Math.PI / 2), skin);
  g.add(lid);
  head.add(g);
  return { g, pu, lid, s };
});
const mouth = mesh(new T.TorusGeometry(0.17, 0.042, 10, 24, Math.PI), dark, 0, -0.3, 0.83, false);
head.add(mouth);
const gape = ball3(0.17, dark, 0, -0.38, 0.76);
gape.castShadow = false;
gape.visible = false;
head.add(gape);
const grip = { v: 1 };
class Tentacle {
  constructor(i) {
    this.i = i;
    const side = i % 2 ? 1 : -1,
      n = i >> 1;
    this.side = side;
    this.root = V(side * (0.28 + n * 0.15), 0.82 - n * 0.12, 0.35 - n * 0.2);
    this.tip = V(0, 0, 0);
    this.vel = 0;
    this.on = 0;
    this.want = 0;
    this.dive = 0;
    this.to = V(0, 0, 0);
    this.ph = i * 1.3;
    const S = (this.S = 22),
      Q = (this.Q = 12),
      n2 = (S + 1) * (Q + 1),
      pos = new Float32Array(n2 * 3),
      nor = new Float32Array(n2 * 3),
      col = new Float32Array(n2 * 3),
      uv = new Float32Array(n2 * 2),
      ix = [];
    const a = new T.Color(C.coral),
      b = new T.Color(C.coralLight);
    for (let s = 0; s <= S; s++)
      for (let q = 0; q <= Q; q++) {
        const k = s * (Q + 1) + q,
          f = Math.sin((q / Q) * 6.2832),
          c = f > 0.8 && s % 2 ? b : a;
        col.set([c.r, c.g, c.b], k * 3);
        uv.set([(s / S) * 2, q / Q], k * 2);
        if (s < S && q < Q) ix.push(k, k + Q + 1, k + 1, k + 1, k + Q + 1, k + Q + 2);
      }
    const g = (this.g = new T.BufferGeometry());
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setIndex(ix);
    this.mesh = new T.Mesh(g, mat('#ffffff', { vertexColors: true, roughness: 0.62, bumpScale: 0.5 }));
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    oct.add(this.mesh);
    const gl = (this.glove = new T.Group()),
      m = (this.skin = mat(C.glove, { roughness: 0.5 }));
    const palm = ball3(0.34, m, 0, 0.1, 0);
    palm.scale.set(1, 1.02, 0.62);
    gl.add(palm);
    for (const x of [-0.21, 0, 0.21]) {
      const f = mesh(new T.CapsuleGeometry(0.105, 0.2, 6, 14), m, x, 0.42 - Math.abs(x) * 0.3, 0);
      f.rotation.z = -x * 0.9;
      gl.add(f);
    }
    const th = mesh(new T.CapsuleGeometry(0.1, 0.15, 6, 14), m, -side * 0.36, 0.1, 0.04);
    th.rotation.z = side * 0.95;
    gl.add(th);
    const cuff = mesh(new T.TorusGeometry(0.2, 0.085, 12, 24), mat(C.cream), 0, -0.22, 0);
    cuff.rotation.x = Math.PI / 2;
    gl.add(cuff);
    gl.scale.setScalar(0);
    oct.add(gl);
  }
  update(dt, t, lean) {
    this.on = lerp(this.on, this.want, 1 - Math.exp(-dt * 9));
    const n = this.i >> 1,
      s = this.side,
      w = Math.sin(t * 1.9 + this.ph),
      w2 = Math.cos(t * 1.5 + this.ph * 1.7);
    const up = V(
        s * (1.35 + [0, 0.55, 0.25, 0.75][n]) + w * 0.1 + lean,
        [2.3, 1.45, 3, 0.75][n] + w2 * 0.12,
        0.55,
      ),
      down = V(s * (0.75 + n * 0.5) + w * 0.08, 0.17 + Math.max(0, w2) * 0.08, 0.75 - n * 0.22),
      idle = down.lerp(up, this.on);
    const e = this.dive;
    this.tip.copy(idle).lerp(this.to, e);
    const root = this.root,
      tip = this.tip,
      mid = root.clone().lerp(tip, 0.5);
    mid.y += (0.5 * this.on + 0.06) * (1 - e * 0.75);
    mid.x += s * 0.28 * (1 - e);
    mid.z += 0.25;
    const P = this.g.attributes.position.array,
      M = this.g.attributes.normal.array,
      S = this.S,
      Q = this.Q,
      a = V(0, 0, 0),
      b = V(0, 0, 0),
      tn = V(0, 0, 0),
      nn = V(0, 0, 0),
      bn = V(0, 0, 0),
      z = V(0, 0, 1);
    const at = (u, o) => {
      const k = 1 - u;
      o.set(
        k * k * root.x + 2 * k * u * mid.x + u * u * tip.x,
        k * k * root.y + 2 * k * u * mid.y + u * u * tip.y,
        k * k * root.z + 2 * k * u * mid.z + u * u * tip.z,
      );
      const wig = Math.sin(u * 7 - t * 4 + this.ph) * 0.07 * Math.sin(u * 3.14) * (1 - e * 0.6);
      o.y += wig;
      o.x += wig * 0.5;
      return o;
    };
    for (let i = 0; i <= S; i++) {
      const u = i / S;
      at(u, a);
      at(Math.min(1, u + 0.02), b);
      if (u >= 0.98) {
        b.copy(a);
        at(u - 0.02, a);
        tn.copy(b).sub(a).normalize();
        a.copy(b);
      } else tn.copy(b).sub(a).normalize();
      nn.crossVectors(tn, z).normalize();
      bn.crossVectors(nn, tn);
      if (bn.z < 0) bn.negate();
      const r = lerp(0.25, 0.1, u) * (1 - 0.12 * e);
      for (let q = 0; q <= Q; q++) {
        const an = (q / Q) * 6.2832,
          c = Math.cos(an),
          d = Math.sin(an),
          k = (i * (Q + 1) + q) * 3,
          x = nn.x * c + bn.x * d,
          y = nn.y * c + bn.y * d,
          zz = nn.z * c + bn.z * d;
        P[k] = a.x + x * r;
        P[k + 1] = a.y + y * r;
        P[k + 2] = a.z + zz * r;
        M[k] = x;
        M[k + 1] = y;
        M[k + 2] = zz;
      }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
    this.g.computeBoundingSphere();
    this.glove.position.copy(tip);
    this.glove.rotation.set(0, 0, Math.atan2(-tn.x, tn.y) * (0.35 + 0.65 * e));
    this.glove.scale.setScalar(this.on * (1 + this.vel) * grip.v);
    this.vel *= Math.exp(-dt * 7);
  }
}
const band = new T.Group();
{
  const b = mesh(
    new T.CylinderGeometry(1.24, 1.2, 0.62, 48, 1, true),
    mat(C.cream, { side: T.DoubleSide, roughness: 0.8 }),
    0,
    0.22,
    0,
  );
  b.scale.z = 0.96;
  band.add(b);
  for (const s of [-1, 1]) {
    const t = mesh(
      new T.CapsuleGeometry(0.09, 0.5, 6, 12),
      mat(C.cream),
      1.22 + s * 0.1,
      0.1 + s * 0.12,
      -0.3,
    );
    t.rotation.z = -0.9 + s * 0.4;
    band.add(t);
  }
}
band.visible = false;
head.add(band);
const arms = Array.from({ length: 8 }, (_, i) => new Tentacle(i));
const face = {
  x: 0,
  y: 0,
  tx: 0,
  ty: 0,
  lid: 0.2,
  tlid: 0.2,
  smile: 0.7,
  tsmile: 0.7,
  squash: 0,
  lean: 0,
  tlean: 0,
  hop: 0,
};
function moveOctavia(dt, t) {
  const k = 1 - Math.exp(-dt * 17);
  face.x = lerp(face.x, face.tx, k);
  face.y = lerp(face.y, face.ty, k);
  face.lid = lerp(face.lid, face.tlid, k);
  face.smile = lerp(face.smile, face.tsmile, k * 0.7);
  face.lean = lerp(face.lean, face.tlean, k * 0.6);
  face.squash *= Math.exp(-dt * 6);
  face.hop *= Math.exp(-dt * 3);
  const gasp = party?.shock() ?? 0,
    blink = t % 3.7 < 0.12 && !gasp ? 1 : 0,
    bob = Math.sin(t * 2.2) * 0.045,
    sq = face.squash * Math.sin(t * 26) * 0.5 + bob * 0.4;
  head.scale.set(1 - sq, 1 + sq, 1 - sq);
  head.position.set(face.lean * 0.5, 1.42 + bob + Math.abs(Math.sin(t * 11)) * face.hop * 0.4, 0);
  head.rotation.z = -face.lean * 0.22;
  head.rotation.y = face.x * 0.28;
  head.rotation.x = -face.y * 0.12;
  for (const e of eyes) {
    const d = V(face.x * 1.25, face.y * 1.1, 1).normalize();
    e.pu.position.copy(d).multiplyScalar(0.27 + 0.045 * gasp);
    e.pu.lookAt(e.pu.getWorldPosition(V(0, 0, 0)).add(d));
    e.pu.scale.set(1 - 0.4 * gasp, 1 - 0.4 * gasp, 1);
    e.g.scale.setScalar(1 + 0.2 * gasp);
    e.lid.rotation.x = lerp(-1.05, 0.55, Math.max(face.lid * (1 - gasp), blink));
    e.lid.rotation.z = e.s * (face.smile < 0 ? 0.28 : -0.12);
  }
  mouth.rotation.z = face.smile > 0 ? Math.PI : 0;
  mouth.scale.set(1 + Math.abs(face.smile) * 0.35, Math.max(0.12, Math.abs(face.smile)) * 1.15, 1);
  mouth.position.y = face.smile > 0 ? -0.25 : -0.36;
  mouth.visible = gasp < 0.05;
  gape.visible = !mouth.visible;
  gape.scale.set(0.8 + 0.25 * gasp, 0.7 + 0.75 * gasp, 0.5);
  for (const a of arms) a.update(dt, t, face.lean * 0.5);
}

// ---------- ball, star, reticle, confetti, map ----------
const ballTex = paint(256, 128, (g, w, h) => {
  g.fillStyle = '#fffaf0';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#3b1537';
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 6; i++) {
      const x = ((i + (r % 2) * 0.5) * w) / 6 + 12,
        y = ((r + 0.5) * h) / 4;
      g.beginPath();
      for (let k = 0; k < 5; k++) g.lineTo(x + Math.cos(k * 1.2566) * 11, y + Math.sin(k * 1.2566) * 10);
      g.fill();
    }
});
const ball = mesh(
  new T.SphereGeometry(0.24, 32, 24),
  new T.MeshStandardMaterial({ map: ballTex, roughness: 0.5 }),
);
scene.add(ball);
const HOME = V(0, 0.25, 5.6);
const trail = Array.from({ length: 12 }, (_, i) => {
    const m = new T.Mesh(
      new T.SphereGeometry(0.2 * (1 - i / 13), 14, 10),
      new T.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: 0, depthWrite: false }),
    );
    scene.add(m);
    return m;
  }),
  past = [];
const starShape = new T.Shape();
for (let i = 0; i < 10; i++) {
  const a = (i * Math.PI) / 5 + Math.PI / 2,
    r = i % 2 ? 0.2 : 0.44;
  starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
}
const star = new T.Mesh(
  new T.ExtrudeGeometry(starShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 4,
  }),
  new T.MeshStandardMaterial({
    color: C.gold,
    emissive: '#ff9d00',
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.2,
  }),
);
star.castShadow = true;
star.visible = false;
G.add(star);
const ring = new T.Mesh(
  new T.RingGeometry(0.46, 0.66, 72),
  new T.MeshBasicMaterial({ color: C.gold, transparent: true }),
);
ring.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
ring.position.set(0, 0.03, 5.6);
scene.add(ring);
const aimClock = new T.Mesh(
  new T.RingGeometry(0.34, 0.43, 72),
  new T.MeshBasicMaterial({ color: C.gold, depthTest: false, transparent: true }),
);
aimClock.rotation.z = Math.PI / 2;
aimClock.geometry.setDrawRange(0, 0);
const aim = new T.Group();
aim.add(
  new T.Mesh(
    new T.RingGeometry(0.2, 0.26, 40),
    new T.MeshBasicMaterial({ color: '#fff', depthTest: false, transparent: true }),
  ),
  new T.Mesh(
    new T.CircleGeometry(0.05, 20),
    new T.MeshBasicMaterial({ color: '#fff', depthTest: false, transparent: true }),
  ),
  aimClock,
);
aim.renderOrder = 9;
aim.children.forEach((c) => (c.renderOrder = 9));
scene.add(aim);
aim.visible = false;
const extra = [0, 1].map(() => {
  const m = mesh(ball.geometry, ball.material);
  m.visible = false;
  scene.add(m);
  return m;
});
const inkM = new T.MeshStandardMaterial({ color: '#160a20', roughness: 0.08, metalness: 0.1 }),
  inks = Array.from({ length: 4 }, () => {
    const g = new T.Group();
    g.add(new T.Mesh(new T.SphereGeometry(0.62, 28, 20), inkM));
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + rnd(0.4),
        b = new T.Mesh(new T.SphereGeometry(rnd(0.26, 0.1), 14, 10), inkM);
      b.position.set(Math.cos(a) * rnd(0.86, 0.6), Math.sin(a) * rnd(0.8, 0.55), 0);
      g.add(b);
    }
    g.scale.setScalar(0);
    g.visible = false;
    G.add(g);
    return { g, on: 0 };
  });
const label = (a, b) =>
  lite
    ? null
    : paint(320, 200, (g, w) => {
        g.textAlign = 'center';
        g.fillStyle = '#fff';
        g.font = '700 50px Fredoka, sans-serif';
        g.fillText(a, w / 2, 88, 300);
        g.font = '600 31px Fredoka, sans-serif';
        g.fillText(b, w / 2, 134, 300);
      });
const POWERS = [
  ['triple', 'Triple shot', '3 balls at once', 3, '#e2453c'],
  ['cannon', 'Cannonball', 'smashes one save', 1, '#4a3a66'],
  ['butter', 'Butterfingers', 'her gloves shrink', 4, '#c98a00'],
  ['blind', 'Blindfold', "she can't see you", 4, '#0f7f7c'],
  ['heart', 'Extra heart', 'one more chance', 0, '#d63a78'],
];
const loons = [-2.55, 0, 2.55].map((x) => {
  const g = new T.Group(),
    b = mesh(new T.SphereGeometry(0.98, 36, 28), new T.MeshStandardMaterial({ roughness: 0.22 }));
  b.scale.set(1, 1.08, 0.8);
  g.add(b);
  const t = new T.Mesh(
    new T.PlaneGeometry(1.75, 1.1),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
  );
  t.position.z = 0.84;
  g.add(t);
  const s = mesh(new T.CylinderGeometry(0.015, 0.015, 1.3, 6), post, 0, -1.65, 0);
  g.add(s);
  g.position.set(x, 1.9, 0.6);
  g.visible = false;
  G.add(g);
  return { g, b, t, x };
});
const CN = 170,
  conf = new T.InstancedMesh(
    new T.PlaneGeometry(0.13, 0.2),
    new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.6 }),
    CN,
  ),
  bits = Array.from({ length: CN }, (_, i) => {
    conf.setColorAt(i, new T.Color(FLAGS[i % 5]));
    return { p: V(0, -9, 0), v: V(0, 0, 0), r: rnd(6), l: 0 };
  });
conf.frustumCulled = false;
scene.add(conf);
let bitI = 0;
const burst = (x, y, z, n, f = 5) => {
  for (let i = 0; i < n; i++) {
    const b = bits[bitI++ % CN];
    b.p.set(x, y, z);
    b.v.set(rnd(f, -f), rnd(f * 1.4, f * 0.2), rnd(f, -f * 0.2));
    b.l = rnd(1.9, 1.1);
  }
};
function moveBits(dt, t) {
  bits.forEach((b, i) => {
    if (b.l > 0) {
      b.l -= dt;
      b.v.y -= 9 * dt;
      b.v.multiplyScalar(1 - 1.4 * dt);
      b.p.addScaledVector(b.v, dt);
      if (b.p.y < 0.03) {
        b.p.y = 0.03;
        b.v.set(0, 0, 0);
      }
    }
    O.position.copy(b.p);
    O.rotation.set(t * 5 + b.r, t * 4 + b.r, b.r);
    O.scale.setScalar(b.l > 0 ? Math.min(1, b.l * 2) : 0);
    O.updateMatrix();
    conf.setMatrixAt(i, O.matrix);
  });
  conf.instanceMatrix.needsUpdate = true;
}
const heatC = document.createElement('canvas');
heatC.width = GRID.nx;
heatC.height = GRID.ny;
const heatT = new T.CanvasTexture(heatC);
heatT.colorSpace = T.SRGBColorSpace;
const heat = new T.Mesh(
  new T.PlaneGeometry(W, H),
  new T.MeshBasicMaterial({ map: heatT, transparent: true, opacity: 0, depthWrite: false }),
);
heat.position.set(0, H / 2, -0.05);
G.add(heat);
const marks = new T.Group();
G.add(marks);
const markG = new T.SphereGeometry(0.1, 14, 10),
  markGoal = new T.MeshBasicMaterial({ color: '#ffffff' }),
  markSave = new T.MeshBasicMaterial({ color: C.plum });
function showMap() {
  const g = heatC.getContext('2d'),
    d = g.createImageData(GRID.nx, GRID.ny),
    p = S.brain.think(null),
    m = Math.max(...p);
  if (lite) return;
  for (let j = 0; j < GRID.ny; j++)
    for (let i = 0; i < GRID.nx; i++) {
      const v = p[j * GRID.nx + i] / m,
        k = ((GRID.ny - 1 - j) * GRID.nx + i) * 4;
      d.data[k] = 255;
      d.data[k + 1] = 215 - 165 * v;
      d.data[k + 2] = 60;
      d.data[k + 3] = 255 * Math.min(1, v * 1.15);
    }
  g.putImageData(d, 0, 0);
  heatT.needsUpdate = true;
  S.log.forEach((s) => {
    if (s.kind === 'miss' || s.kind === 'late') return;
    const b = new T.Mesh(markG, s.kind === 'goal' ? markGoal : markSave);
    b.position.set(s.x, s.y, 0.75);
    marks.add(b);
  });
}

if (!lite) party = createParty({ scene, home: () => G, post, crowd: crowd.material, back, calm });
const pulse = () => beat() ?? S.t * 2.2; // the beat of the music, or a steady count without sound
if (!lite) storm = createStorm({ scene, fans, crowd: crowd.material, head, cam, calm, beat: pulse });
let hold = 0; // the picture freezes for a blink when the ball hits the net
let shownScore = 0,
  scoreFrom = 0,
  scoreAt = 1;
let mute = false;
// ---------- game ----------
const LAG = 0.3; // she reacts a third of a second late, so a quick flick fools her
let best = 0;
try {
  best = +localStorage.getItem('octavia-best') || 0;
} catch {
  /* fine */
}
const S = {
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
const ICON = {
  heart:
    '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2 12 2 8a5.200 5.200 0 0 1 10-2 5.200 5.200 0 0 1 10 2c0 4-3 7.500-10 13z"/></svg>',
  glove:
    '<svg viewBox="0 0 24 24"><path d="M6 21v-6L3.500 11a1.700 1.700 0 0 1 2.800-1.900L7.500 11V5a1.500 1.500 0 0 1 3 0V3.500a1.500 1.500 0 0 1 3 0V5a1.500 1.500 0 0 1 3 0v2a1.500 1.500 0 0 1 3 0v7l-2 4v3z"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 2 3 6.700 7.200.8-5.400 4.900 1.500 7.100L12 17.900l-6.300 3.600 1.500-7.100L1.800 9.500 9 8.700z"/></svg>',
};
let shownRead = null,
  shownLives = 3;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`,
  mult = () => Math.min(5, 1 + Math.floor(S.combo / 3));
function hud() {
  if (lite) return;
  const k = S.round,
    set = (id, n, on, icon) => {
      $(id).innerHTML = Array.from(
        { length: n },
        (_, i) => `<i class="${i < on ? 'on' : ''}">${icon}</i>`,
      ).join('');
    };
  set('hearts', Math.max(3, S.lives), S.lives, ICON.heart);
  set('gloves', 8, k, ICON.glove);
  set('stars', 3, S.stars, ICON.star);
  const read = reading(S.log, 6);
  if (read !== null) {
    const color = read <= 45 ? 'read-blue' : read <= 64 ? 'read-gold' : 'read-red',
      changed = read !== shownRead;
    $('read-value').textContent = `${read}%`;
    $('read-value').className = color;
    $('read-fill').style.width = `${read}%`;
    $('read-fill').className = color;
    $('read-track').setAttribute('aria-valuenow', read);
    if (changed) {
      shownRead = read;
      if (S.shots >= 3 && !calm) {
        $('read').classList.remove('bump');
        void $('read').offsetWidth;
        $('read').classList.add('bump');
      }
    }
  }
  $('hearts').setAttribute('aria-label', plural(S.lives, 'heart') + ' left');
  $('gloves').setAttribute('aria-label', `She has ${k} of 8 gloves`);
  const lostLife = S.lives < shownLives;
  shownLives = S.lives;
  $('hearts').classList.remove('shake');
  if (lostLife && !calm) {
    void $('hearts').offsetWidth;
    $('hearts').classList.add('shake');
  }
  if (scoreAt >= 1) {
    shownScore = S.score;
    $('score').textContent = shownScore.toLocaleString();
  }
  const m = mult();
  $('combo').textContent = m > 1 ? `x${m}` : '';
  $('next').textContent =
    k === 8
      ? `${plural(TO_WIN - S.boss, 'goal')} to beat her`
      : `Next glove in ${plural(3 - (S.goals % 3), 'goal')}`;
  $('power').innerHTML = '';
  for (const [id, name] of POWERS)
    if (S.pow[id] > 0) {
      const b = document.createElement('b');
      b.textContent = `${name} ${id === 'cannon' ? 'ready' : 'x' + S.pow[id]}`;
      $('power').append(b);
    }
}
function placeRead() {
  const meter = $('read');
  const hidden =
    S.shots < 3 ||
    shownRead === null ||
    S.mode === 'ready' ||
    S.mode === 'pick' ||
    S.mode === 'pickfly' ||
    S.mode === 'picked';
  meter.classList.toggle('is-hidden', hidden);
  meter.setAttribute('aria-hidden', hidden);
}
function pop(text, cls = '', x = 0, y = 2) {
  if (lite) return;
  const v = V(x + S.sway, y, 0.4).project(cam),
    e = document.createElement('b');
  e.className = 'pop ' + cls;
  e.textContent = text;
  e.style.left = clamp((v.x + 1) * 50, 18, 82) + '%';
  e.style.top = clamp((1 - v.y) * 50, 16, 80) + '%';
  $('pops').append(e);
  setTimeout(() => e.remove(), 1100);
}
function banner(big, small) {
  if (lite) return;
  const e = document.createElement('div');
  e.className = 'banner';
  const a = document.createElement('b'),
    b = document.createElement('span');
  a.textContent = big;
  b.textContent = small;
  e.append(a, b);
  $('pops').append(e);
  setTimeout(() => e.remove(), 1350);
}
function start() {
  audio();
  play('press');
  Object.assign(S, {
    mode: 'ready',
    lives: 3,
    goals: 0,
    score: 0,
    shots: 0,
    combo: 0,
    stars: 0,
    boss: 0,
    round: 1,
    brain: new Brain(),
    log: [],
    hist: [],
    pow: {},
    slow: 1,
    won: false,
    dance: 0,
  });
  storm?.stop();
  document.querySelector('.stamp.long')?.remove();
  shownRead = null;
  scoreAt = 1;
  $('mute').classList.remove('over');
  marks.clear();
  heat.material.opacity = 0;
  $('title').hidden = $('over').hidden = true;
  $('hud').hidden = false;
  $('under').hidden = false;
  face.tsmile = 0.7;
  wear();
  enter();
}
const wear = () =>
  arms.forEach((a, i) => {
    a.want = i < S.round ? 1 : 0;
  });
function enter() {
  S.mode = 'ready';
  S.wait = 1.35;
  if (S.round === 8 && S.lives < 3) {
    S.lives++;
    pop('Heart back!', 'hot', 0, 3.2);
  }
  banner(
    S.round === 8 ? 'Final round' : `Round ${S.round}`,
    S.round === 8 ? `Score ${TO_WIN} to beat her` : ROUNDS[S.round],
  );
  play('round');
  hud();
  placeRead();
}
function ready() {
  const k = S.round,
    wide = cam.aspect > 1.2,
    odd = Math.random();
  S.mode = 'aim';
  S.max = S.clock = clockFor(S.shots) * (k === 7 ? 0.9 : 1);
  ball.position.copy(HOME);
  past.length = 0;
  ball.visible = true;
  extra.forEach((b) => (b.visible = false));
  S.hist.length = 0;
  S.wantAmp = k === 5 || (k === 7 && odd < 0.5) ? (wide ? 1.5 : 0.55) : k === 8 ? (wide ? 0.8 : 0.35) : 0;
  S.wantDark = k === 6 || (k === 7 && odd > 0.4 && odd < 0.8) ? 1 : 0;
  if ((k === 3 && odd < 0.75) || (k === 7 && odd > 0.6) || (k > 3 && k !== 7 && odd < 0.16)) {
    inks.forEach((b, i) => {
      b.on = i < (wide ? 4 : 3) ? 1 : 0;
      b.g.visible = true;
      b.g.position.set(-3 + i * 2 + rnd(0.6, -0.6), rnd(2.5, 0.7), 1.5);
      b.g.rotation.z = rnd(6);
    });
    play('ink', 0.1);
    face.squash = 0.3;
  } else inks.forEach((b) => (b.on = 0));
  S.star =
    S.shots >= 2 && Math.random() < 0.42
      ? { x: (Math.random() < 0.5 ? -1 : 1) * rnd(3.35, 1.5), y: rnd(2.6, 0.55) }
      : null;
  star.visible = !!S.star;
  if (S.star) star.position.set(S.star.x, S.star.y, 0.55);
  const blind = S.pow.blind > 0;
  S.brain.think(blind ? null : S.star);
  S.lead = S.brain.gloves(1)[0];
  S.tell = { x: S.lead.x, y: S.lead.y }; // her first dive is fixed here, and her eyes give it away
  if (k >= 4 && Math.random() < 0.3) {
    let far = -1;
    for (let i = 0; i < 24; i++) {
      const q = { x: rnd(3.5, -3.5), y: rnd(2.8, 0.4) },
        d = Math.min(Math.hypot(S.lead.x - q.x, S.lead.y - q.y), Math.hypot(q.x, q.y - 1.45) - 0.3);
      if (d > far) {
        far = d;
        S.tell = q;
      }
    }
  }
  murmur(S.lives === 1 ? 0.25 : Math.min(1, 0.45 + S.combo * 0.06));
  S.glance = 0.3;
  face.tlid = 0.04;
  face.tsmile = S.lives === 1 ? 0.9 : 0.5;
  face.tlean = 0;
  if (S.lives === 1) play('beat');
  hud();
}
function pick() {
  S.mode = 'pick';
  S.max = S.clock = 5;
  ball.position.copy(HOME);
  ball.visible = true;
  past.length = 0;
  star.visible = false;
  S.wantAmp = S.wantDark = 0;
  inks.forEach((b) => (b.on = 0));
  const deck = POWERS.filter((p) => p[0] !== 'heart' || S.lives < 3).sort(() => Math.random() - 0.5);
  loons.forEach((l, i) => {
    const p = (l.p = deck[i]);
    l.g.visible = true;
    l.g.scale.setScalar(0.01);
    l.b.material.color.set(p[4]);
    l.t.material.map?.dispose();
    l.t.material.map = label(p[1], p[2]);
    l.t.material.needsUpdate = true;
  });
  banner('Pick a power', 'Shoot a balloon');
  rise(true);
}
const ray = new T.Raycaster(),
  plane = new T.Plane(V(0, 0, 1), 0),
  pt = V(0, 0, 0);
const toGoal = (e) => {
  const b = R.domElement.getBoundingClientRect();
  ray.setFromCamera(
    new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2),
    cam,
  );
  return ray.ray.intersectPlane(plane, pt) ? { x: pt.x - S.sway, y: Math.max(0.2, pt.y) } : null;
};
function point(x, y) {
  S.aimX = x;
  S.aimY = y;
  if (S.mode === 'aim') {
    S.hist.push({ t: S.t, x, y });
    if (S.hist.length > 240) S.hist.shift();
  }
}
const playing = () => S.mode === 'aim' || S.mode === 'pick';
let touching = false;
R.domElement.addEventListener('pointermove', (e) => {
  const p = toGoal(e);
  if (p) point(p.x, p.y);
  aim.visible = playing() && (e.pointerType === 'mouse' || touching);
});
R.domElement.addEventListener('pointerdown', (e) => {
  audio();
  if (S.dance > 0 && S.dance < 4) return showReport(); // a click skips to the score
  const p = toGoal(e);
  if (!p || !playing()) return;
  point(p.x, p.y);
  if (e.pointerType === 'touch') {
    touching = true;
    aim.visible = true;
  } else shoot(p.x, p.y);
});
R.domElement.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'touch' || !touching) return;
  touching = false;
  const p = toGoal(e);
  if (p && playing()) shoot(p.x, p.y);
});
R.domElement.addEventListener('pointercancel', () => {
  touching = false;
});
const seen = () => {
  let h = null;
  for (const p of S.hist) if (p.t <= S.t - LAG) h = p;
  return h && Math.abs(h.x) < 4.3 && h.y < 3.6 ? h : null;
};
function shoot(x, y) {
  if (S.mode === 'pick') {
    S.mode = 'pickfly';
    S.f = 0;
    S.curve = 0;
    S.shot = { x: clamp(x, -6, 6), y: Math.min(y, 5) };
    aim.visible = false;
    play('kick');
    return;
  }
  if (S.mode !== 'aim') return;
  y = clamp(y, 0.2, 5.4);
  x = clamp(x, -7, 7);
  const k = S.round,
    blind = S.pow.blind > 0,
    h = k > 1 && !blind ? seen() : null,
    guess = h ? { x: h.x + rnd(0.7, -0.7), y: h.y + rnd(0.55, -0.55) } : null;
  S.brain.think(blind ? null : S.star, guess);
  S.gloves = S.brain.gloves(k, S.lead);
  const learnedX = clamp(x, -3.95, 3.95),
    learnedY = clamp(y, 0.05, 3.15);
  const g = S.pow.butter > 0 ? 0.62 : 1,
    r = judge(x, y, S.gloves, g),
    all = [{ x, y, ...r }],
    cannon = S.pow.cannon > 0,
    read = S.brain.read(learnedX, learnedY);
  if (S.pow.triple > 0)
    for (const [a, b] of [
      [-x, y],
      [x, GOAL.h - y],
    ])
      all.push({ x: a, y: Math.max(0.25, b), ...judge(a, Math.max(0.25, b), S.gloves, g) });
  const hit = all.find((b) => b.kind === 'goal');
  let main = hit || all[0];
  if (main.kind === 'save' && S.pow.cannon > 0) {
    S.pow.cannon = 0;
    main.kind = 'goal';
    main.blast = main.by;
    main.close = false;
  }
  S.all = all;
  S.shot = { ...main, quick: S.clock / S.max, fake: !!h && Math.hypot(h.x - x, h.y - y) > 1.6 };
  S.shot.main = all.indexOf(main);
  S.mode = 'fly';
  S.f = 0;
  S.shots++;
  const usedCannon = cannon && !S.pow.cannon,
    gap =
      all.length === 1 && !usedCannon
        ? Math.min(...S.gloves.map((glove) => Math.hypot(glove.x - x, glove.y - y))) - REACH * g
        : null;
  S.log.push({
    x,
    y,
    kind: S.shot.kind,
    by: S.shot.kind === 'save' ? S.shot.by : -1,
    used: S.max - S.clock,
    read,
    fake: S.shot.fake,
    told: h ? Math.hypot(h.x - x, h.y - y) < 0.8 : null,
    gap,
  });
  aim.visible = false;
  play('kick');
  S.brain.learn(learnedX, learnedY);
  for (const p of ['triple', 'butter', 'blind']) if (S.pow[p] > 0) S.pow[p]--;
  S.gloves.forEach((q, i) => arms[i].to.set(q.x, q.y, 0.32));
  if (!blind) {
    face.tx = clamp(x / 3.2, -1, 1);
    face.ty = clamp((y - 1.5) / 1.6, -1, 1);
  }
  face.tlean = clamp(x / 4, -1, 1);
  face.tlid = 0.05;
  S.curve = rnd(0.9, -0.9);
  S.tense = !calm && (S.lives === 1 || r.close || (k === 8 && S.boss === TO_WIN - 1));
}
/** Everything you see when the ball goes in. */
function celebrate(x, y, pts, { word, special }) {
  if (lite) return;
  hold = party.goal(x + S.sway, y, S.combo, special);
  const line =
    S.combo > 2 && S.combo % 3 === 0 && S.combo <= 12
      ? `${S.combo} in a row: points x${mult()}`
      : S.combo > 1
        ? `${S.combo} in a row`
        : '';
  stamp($('pops'), word, line, special || S.combo > 2);
  const v = V(x + S.sway, y, 0.4).project(cam);
  flyPoints(
    $('pops'),
    `+${pts}`,
    { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight },
    $('score'),
  );
  scoreFrom = shownScore;
  scoreAt = -0.42; // the count starts when the points arrive
  const glow = $('edge');
  glow.classList.remove('on');
  void glow.offsetWidth;
  glow.classList.add('on');
}
/** The score counts up to its real value. */
function rollScore(dt) {
  if (scoreAt >= 1) return;
  const before = scoreAt;
  scoreAt = Math.min(1, scoreAt + dt / (scoreAt < 0 ? 1 : 0.4));
  shownScore = scoreAt < 1 ? Math.round(lerp(scoreFrom, S.score, Math.max(0, scoreAt))) : S.score;
  $('score').textContent = shownScore.toLocaleString();
  if (before < 0 && scoreAt >= 0) {
    $('score').classList.remove('bump');
    void $('score').offsetWidth;
    $('score').classList.add('bump');
  }
}
function land() {
  const s = S.shot,
    { x, y } = s;
  S.mode = 'after';
  S.slow = 1;
  ring.visible = false;
  S.next = null;
  if (s.kind === 'goal') {
    S.goals++;
    S.combo++;
    cheer = 1;
    ripple = { x, y, a: s.blast !== undefined ? 1.7 : 1.2, t: 0 };
    const got = S.star && S.all.some((b) => Math.hypot(S.star.x - b.x, S.star.y - b.y) < 0.62);
    let pts = (100 + Math.round(s.quick * 50) + (s.close ? 50 : 0) + (s.fake ? 50 : 0)) * mult();
    if (got) {
      S.log[S.log.length - 1].star = true;
      pts += 200;
      S.stars++;
      star.visible = false;
      burst(S.star.x + S.sway, S.star.y, 0.3, 34, 4);
      play('star', 0.12);
    }
    S.score += pts;
    burst(x + S.sway, y, -0.6, 26, 4);
    play('goal', 0, S.combo);
    if (s.fake) play('fake', 0.4);
    if (s.blast !== undefined) {
      S.shake = 0.45;
      if (s.blast >= 0) arms[s.blast].to.z = -1.4;
    }
    celebrate(x, y, pts, {
      word:
        s.blast !== undefined
          ? 'BOOM!'
          : got
            ? 'STAR!'
            : s.fake
              ? 'FAKED HER!'
              : s.close
                ? 'SO CLOSE!'
                : ['GOAL!', 'FOOLED HER!', 'TOP CLASS!', 'YES!'][S.shots % 4],
      special: got || s.fake || s.close || s.blast !== undefined,
    });
    face.tsmile = -0.9;
    face.tlid = 0.1;
    face.squash = 0.42;
    S.wait = 0.5;
    if (S.stars >= 3) {
      S.stars = 0;
      if (S.lives < 3) {
        S.lives++;
        pop('Heart back!', 'hot', 0, 3.2);
        play('heart', 0.25);
      } else {
        S.score += 500;
        pop('+500', 'gold', 0, 3.2);
      }
    }
    if (S.round === 8) {
      if (++S.boss >= TO_WIN) {
        S.won = true;
        S.score += 5000 + S.lives * 1000;
        S.wait = 0.7;
      }
    } else if (glovesFor(S.goals) > S.round) {
      S.round++;
      wear();
      arms[S.round - 1].vel = 1.1;
      S.wait = 1.15;
      S.next = 'pick';
      const k = S.round;
      setTimeout(() => {
        pop(k === 8 ? 'All 8 gloves!' : `Glove ${k}!`, 'blue', 0, 3.35);
        play('glove');
        face.tsmile = 1;
        face.tlid = 0.45;
        face.hop = 0.6;
      }, 260);
    }
  } else {
    S.combo = 0;
    S.lives--;
    play(s.kind);
    face.tsmile = 1;
    face.tlid = 0.5;
    face.hop = 0.7;
    if (s.kind === 'save') {
      S.shake = 0.3;
      cheer = 0.35;
      pop(s.by < 0 ? 'Right at her!' : 'She read you!', 'bad', x * 0.8, y + 0.6);
      if (s.by >= 0) arms[s.by].vel = 0.35;
    } else
      pop(
        s.kind === 'late' ? 'Too slow!' : 'Wide!',
        'bad',
        s.kind === 'late' ? 0 : clamp(x, -4.5, 4.5),
        s.kind === 'late' ? 2.6 : Math.min(y, 3.6),
      );
    S.wait = 0.85;
  }
  hud();
}
function landPick() {
  rise(false);
  const { x, y } = S.shot,
    l = loons.find((l) => Math.hypot(l.x - x, (1.9 - y) * 0.92) < 1.02);
  loons.forEach((q) => {
    if (q !== l) q.away = true;
  });
  if (l) {
    const [id, name, , n, c] = l.p;
    l.g.visible = false;
    burst(l.x, 1.9, 0.6, 40, 5);
    play('burst');
    play('power', 0.12);
    if (id === 'heart') {
      S.lives++;
    } else S.pow[id] = (S.pow[id] || 0) + n;
    pop(name + '!', 'gold', l.x, 2.4);
  } else pop('Missed!', 'bad', 0, 2.2);
  S.mode = 'picked';
  S.wait = 0.75;
  ball.visible = false;
  ring.visible = false;
  hud();
}
function over() {
  S.mode = 'over';
  murmur(0.35);
  if (!S.won) play('over', 0.35);
  S.wantAmp = S.wantDark = 0;
  $('hud').hidden = true;
  $('under').hidden = true;
  $('power').innerHTML = '';
  star.visible = ball.visible = ring.visible = false;
  extra.forEach((b) => (b.visible = false));
  inks.forEach((b) => (b.on = 0));
  face.tx = face.ty = 0;
  face.tsmile = S.won ? -1 : 1;
  face.tlid = S.won ? 0 : 0.42;
  face.tlean = 0;
  S.pow = {};
  const rec = S.score > best,
    summary = report(S.log, S.won);
  if (rec) {
    best = S.score;
    try {
      localStorage.setItem('octavia-best', best);
    } catch {
      /* fine */
    }
  }
  if (S.won) {
    play('win');
    cheer = 3;
    storm?.start();
    if (!lite) stamp($('pops'), 'YOU FOOLED HER!', `${S.score.toLocaleString()} points`, true, 5200);
  }
  $('head').textContent = S.won
    ? 'You fooled Octavia!'
    : S.round > 5
      ? 'So close to fooling her'
      : 'She figured you out';
  $('final').textContent = S.score.toLocaleString();
  $('line').textContent =
    `${plural(S.goals, 'goal')}, ${S.won ? 'and all eight gloves beaten.' : `round ${S.round} of 8.`}`;
  $('best').textContent = rec ? 'New best score' : `Your best: ${best.toLocaleString()}`;
  $('type').textContent = summary.type[0];
  $('why').textContent = summary.type[1];
  $('tip').textContent = summary.tip;
  $('key').textContent = S.won
    ? 'White balls went in, dark ones were saved.'
    : 'White balls went in, dark ones were saved. The glow is where she expected your next shot.';
  const stats = $('stats');
  stats.replaceChildren();
  for (const [name, value] of summary.rows) {
    const row = document.createElement('div'),
      dt = document.createElement('dt'),
      dd = document.createElement('dd');
    dt.textContent = name;
    dd.textContent = value;
    row.append(dt, dd);
    stats.append(row);
  }
  $('mute').classList.add('over');
  if (S.won && !lite) S.dance = 5;
  else showReport();
}
/** The card with the score. After a win it waits until the party has had its moment. */
function showReport() {
  S.dance = 0;
  document.querySelector('.stamp.long')?.remove();
  $('over').hidden = false;
  showMap();
  $('again').focus({ preventScroll: true });
}
$('play').onclick = $('again').onclick = start;
$('mute').onclick = () => {
  audio();
  mute = !mute;
  setSound(!mute);
  $('mute').textContent = mute ? 'Sound off' : 'Sound on';
};
addEventListener('keydown', (e) => {
  if (
    (e.key === 'Enter' || e.key === ' ') &&
    (S.mode === 'title' || S.mode === 'over') &&
    !e.repeat &&
    e.target.tagName !== 'BUTTON'
  ) {
    e.preventDefault();
    if (S.dance > 0) showReport();
    else start();
  }
});

const RIM = rim.color.clone(),
  RIM2 = rim2.color.clone(),
  GOLD = new T.Color(C.gold),
  BLUE = new T.Color(C.glove),
  ease = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-dt * k));
function step(real) {
  const dt = real * S.slow;
  S.t += dt;
  const t = S.t,
    m = S.mode,
    live = m !== 'title' && m !== 'over';
  const choosing = m === 'pick' || m === 'pickfly' || m === 'picked';
  music(live ? S.round : m === 'over' && S.won ? 'party' : 0, S.combo, choosing);
  tension(S.mode === 'fly' && S.slow < 1);
  if (m === 'ready' || m === 'after' || m === 'picked') {
    S.wait -= dt;
    if (m !== 'after' || S.wait < 0.3) for (const a of arms) a.dive = ease(a.dive, 0, 14, dt);
    if (S.wait <= 0) {
      if (S.won || S.lives <= 0) over();
      else if (m === 'picked') {
        loons.forEach((l) => {
          l.g.visible = l.away = false;
        });
        enter();
      } else if (S.next === 'pick') {
        S.next = null;
        pick();
      } else ready();
    }
  }
  if (m === 'aim' || m === 'pick') {
    const before = S.clock;
    S.clock -= dt;
    for (const a of arms) a.dive = ease(a.dive, 0, 16, dt);
    S.glance -= dt;
    const look = m === 'aim' && S.glance < 0 && S.glance > -0.6,
      h = seen(),
      blind = S.pow.blind > 0;
    face.tx = blind
      ? Math.sin(t * 3) * 0.5
      : look
        ? clamp(S.tell.x / 3, -1, 1)
        : h
          ? clamp(h.x / 5.5, -0.7, 0.7)
          : Math.sin(t * 1.4) * 0.08;
    face.ty = blind
      ? 0
      : look
        ? clamp((S.tell.y - 1.5) / 1.5, -1, 1)
        : h
          ? clamp((h.y - 1.5) / 2.6, -0.6, 0.6)
          : 0.1;
    face.tlid = look ? 0.2 : 0.04;
    face.tlean = h && !blind && S.round > 1 ? clamp(h.x / 7, -0.5, 0.5) : 0;
    if (S.glance < -1.1) S.glance = 0.15;
    ring.visible = true;
    const f = clamp(S.clock / S.max, 0, 1);
    ring.geometry.setDrawRange(0, Math.ceil(72 * f) * 6);
    ring.material.color.set(f < 0.3 ? '#ff4d4d' : C.gold);
    aimClock.geometry.setDrawRange(0, Math.ceil(72 * f) * 6);
    aimClock.material.color.set(f < 0.3 ? '#ff4d4d' : C.gold);
    if (m === 'aim' && f < 0.4 && Math.floor(before * 8) !== Math.floor(S.clock * 8))
      play('tick', 0, 1 - f / 0.4);
    if (S.clock <= 0) {
      aim.visible = false;
      if (m === 'pick') {
        S.shot = { x: 9, y: 9 };
        landPick();
      } else {
        S.shot = { x: 0, y: 1, kind: 'late', by: -1, quick: 0 };
        S.all = [];
        S.log.push(S.shot);
        S.shots++;
        land();
      }
    }
  }
  if (m === 'fly' || m === 'pickfly') {
    S.f = Math.min(1, S.f + dt / 0.4);
    const f = S.f,
      s = S.shot,
      e = 1 - (1 - f) ** 1.5,
      fly = m === 'fly';
    S.slow = fly && S.tense && f > 0.5 && f < 0.97 ? 0.3 : 1;
    const put = (o, b, curve, stop) =>
      o.position.set(
        lerp(0, b.x + S.sway, e) + Math.sin(e * Math.PI) * curve,
        lerp(0.25, b.y, e) + Math.sin(e * Math.PI) * 0.55,
        lerp(5.6, stop, e),
      );
    put(ball, s, S.curve, fly && s.kind === 'save' ? 0.5 : fly ? 0 : 0.6);
    ball.rotation.x -= dt * 22;
    ball.rotation.y += dt * 6;
    past.unshift(ball.position.clone());
    past.length = Math.min(past.length, 24);
    if (fly) {
      const rest = S.all.filter((_, i) => i !== s.main);
      extra.forEach((o, i) => {
        o.visible = !!rest[i];
        if (rest[i]) {
          put(o, rest[i], i ? 0.7 : -0.7, rest[i].kind === 'save' ? 0.5 : 0);
          o.rotation.x -= dt * 22;
        }
      });
      const q = clamp((f - 0.12) / 0.62, 0, 1),
        o = 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2;
      for (let i = 0; i < S.gloves.length; i++) arms[i].dive = o;
    }
    if (f >= 1) fly ? land() : landPick();
  }
  if (S.mode === 'after') {
    const s = S.shot;
    if (s.kind === 'goal') {
      ball.position.x = s.x + S.sway;
      ball.position.z = Math.max(-1.45, ball.position.z - dt * 9);
      if (ball.position.z < -1.3) ball.position.y = Math.max(0.24, ball.position.y - dt * 4);
    } else if (s.kind === 'miss') ball.position.z -= dt * 16;
    else if (s.kind === 'save' && s.by >= 0) ball.position.copy(arms[s.by].tip).add(V(S.sway, 0.1, 0.36));
    else if (s.kind === 'save') {
      ball.position.z += dt * 5;
      ball.position.y = Math.max(0.24, ball.position.y - dt * 3);
    }
    extra.forEach((o) => {
      if (o.visible) o.position.z -= dt * 6;
    });
    past.unshift(ball.position.clone());
    past.length = Math.min(past.length, 24);
  }
  if (S.mode === 'title') {
    ball.visible = ring.visible = false;
    face.tx = Math.sin(t * 0.9) * 0.75;
    face.ty = Math.sin(t * 0.6) * 0.4;
    arms.forEach((a) => (a.want = 1));
  }
  if (S.mode === 'over') {
    for (const a of arms) a.dive = lerp(a.dive, 0, 0.1);
    heat.material.opacity = ease(heat.material.opacity, S.won ? 0 : 0.82, 3, dt);
    if (S.won) {
      const joins = (storm?.age ?? 9) > 1.6,
        b = pulse();
      face.tsmile = joins ? 1 : -1;
      face.tlid = joins ? 0.03 : 0;
      face.tlean = joins ? Math.sin(Math.PI * b * 0.5) * 0.9 : 0;
      face.tx = joins ? Math.sin(b * 0.5) * 0.6 : Math.sin(t * 9) * 0.8;
      face.hop = joins ? Math.max(face.hop, 0.5) : 0;
      arms.forEach((a, i) => {
        a.want = joins ? 1 : 0;
        if (joins && Math.floor(b) % 2 === i % 2) a.vel = Math.max(a.vel, 0.3 * Math.exp(-(b % 1) * 5));
      });
      if (S.dance > 0) {
        S.dance -= real;
        if (S.dance <= 0) showReport();
      }
    }
  }
  // what changes from round to round
  S.amp = ease(S.amp, S.wantAmp, 2.5, dt);
  S.sway = Math.sin(t * 1.25) * S.amp;
  G.position.x = S.sway;
  S.dark = ease(S.dark, S.wantDark, 4, dt);
  const d = S.dark;
  fest = ease(fest, storm?.on ? 1 : 0, 2.5, real);
  sun.intensity = 3.1 * (1 - 0.94 * d) * (1 - 0.5 * fest);
  sky.intensity = 1.15 * (1 - 0.9 * d) * (1 - 0.25 * fest);
  back.material.color.setScalar(1 - 0.88 * d);
  white.emissive.setScalar(0.5 * d);
  star.material.emissiveIntensity = 0.55 + d;
  lamp.intensity = 230 * d;
  aim.position.set((S.aimX || 0) + S.sway, S.aimY || 1.5, 0.3);
  lamp.target.position.lerp(aim.position, 1 - Math.exp(-dt * 14));
  rim.intensity = 60 * (1 - 0.6 * d);
  rim2.intensity = 34 * (1 - 0.4 * d);
  if (fest > 0.01) {
    back.material.color.multiplyScalar(1 - 0.5 * fest);
    const h = calm ? 0.9 : pulse() / 16;
    rim.color.setHSL(h % 1, 0.9, 0.65);
    rim2.color.setHSL((h + 0.45) % 1, 0.9, 0.65);
    rim.intensity *= 1 + 2 * fest;
    rim2.intensity *= 1 + 3 * fest;
  } else {
    rim.color.copy(RIM);
    rim2.color.copy(RIM2);
  }
  S.duck = ease(S.duck, m === 'pick' || m === 'pickfly' || m === 'picked' ? 1 : 0, 7, dt);
  oct.position.y = -1.95 * S.duck;
  const buttered = S.pow.butter > 0 && live ? 1 : 0;
  grip.v = ease(grip.v, buttered ? 0.66 : 1, 8, dt);
  for (const a of arms) a.skin.color.lerpColors(BLUE, GOLD, (1 - grip.v) / 0.34);
  band.visible = S.pow.blind > 0 && live;
  ball.material.color.set(S.pow.cannon > 0 && live ? '#5a5a66' : '#ffffff');
  ball.scale.setScalar(S.pow.cannon > 0 && live ? 1.3 : 1);
  for (const b of inks) {
    const g = b.g,
      s = ease(g.scale.x, b.on, b.on ? 11 : 6, dt);
    g.scale.set(s, s * (1 + 0.1 * Math.sin(t * 3 + g.rotation.z)), s * 0.3);
    g.visible = s > 0.02;
    if (b.on) g.position.y -= dt * 0.06;
  }
  loons.forEach((l, i) => {
    if (!l.g.visible) return;
    l.g.scale.setScalar(ease(l.g.scale.x, l.away ? 0 : 1, 9, dt));
    l.g.position.y = 1.9 + Math.sin(t * 2 + i) * 0.1;
    l.g.rotation.z = Math.sin(t * 1.6 + i * 2) * 0.05;
  });
  trail.forEach((o, i) => {
    const p = past[i * 2];
    o.visible = !!p && !playing();
    if (p) {
      o.position.copy(p);
      o.material.opacity =
        S.mode === 'fly' || S.mode === 'pickfly' ? 0.42 * (1 - i / 12) : o.material.opacity * 0.88;
    }
  });
  if (star.visible) {
    star.rotation.y = Math.sin(t * 2.6) * 0.7;
    star.scale.setScalar(1 + Math.sin(t * 6) * 0.06);
  }
  if (ripple) {
    ripple.t += dt;
    ripple.a *= Math.exp(-dt * 3.6);
    if (ripple.a < 0.01) ripple = null;
  }
  cheer = Math.max(live && S.round === 8 ? 0.22 : 0, cheer - dt * 0.8);
  S.shake = Math.max(0, S.shake - real);
  if (lite) return;
  party.update(real);
  storm.update(real);
  rollScore(real);
  rippleNet(t);
  moveCrowd(t);
  moveOctavia(dt, t);
  moveBits(dt, t);
  flags.forEach((f, i) => {
    f.rotation.x = Math.sin(t * 2 + i) * 0.22;
  });
  const k = calm ? 0 : S.shake * 0.5,
    tight = S.mode === 'title' ? -2.6 : S.mode === 'fly' && !calm ? -0.7 * S.f : 0;
  look = ease(
    look,
    S.mode === 'over'
      ? S.won
        ? S.dance > 0
          ? 1.7
          : cam.aspect > 1
            ? -1.5
            : -2.6
        : cam.aspect > 1
          ? -0.6
          : -1.9
      : S.mode === 'title'
        ? 0.55
        : 1.65,
    5,
    real,
  );
  camZ0 = ease(camZ0, tight, 5, real);
  const lunge = party.look;
  const turn = calm ? 0 : Math.sin(storm.age * 0.4) * 2.2 * fest;
  cam.position.set(
    Math.sin(S.t * 53) * k + lunge.x * 0.5 + turn,
    2.35 + Math.cos(S.t * 47) * k + lunge.y * 0.4 + 2.3 * fest,
    camZ + camZ0 + lunge.z + 1.6 * fest,
  );
  cam.lookAt(lunge.x, look + lunge.y, 0);
  cam.updateMatrixWorld();
  placeRead();
}
let fest = 0, // how much of a party it is, from 0 to 1
  camZ0 = -2.6,
  look = 0.55,
  prev = 0;
size();
hud();
$('best0').textContent = best ? `Your best: ${best.toLocaleString()}` : '';
document.fonts?.load?.('700 50px Fredoka');
/** One picture's worth of time. While it is held on a hit, only the celebration moves. */
function tick(real) {
  if (hold <= 0) return step(real);
  hold -= real;
  step(0);
  party.update(real);
}
const frame = (now) => {
  requestAnimationFrame(frame); // first, so that one mistake can never stop the game
  try {
    tick(Math.min(0.05, (now - prev) / 1000 || 0.016));
  } finally {
    prev = now;
    R.render(scene, cam);
  }
};
if (window.testMode)
  window.game = {
    S,
    step,
    frame: tick,
    shoot,
    start,
    ready,
    pick,
    enter,
    wear,
    point,
    land,
    over,
    render: () => R.render(scene, cam),
    info: R.info,
    arms,
    aim,
    loons,
    inks,
  };
else {
  step(0.016);
  requestAnimationFrame(frame);
}
$('load').remove();
