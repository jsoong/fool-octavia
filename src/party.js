// What a goal looks like: a flash and rays where the ball went in, sparks, confetti cannons, a crowd that jumps, a big
// word and points that fly to the score. It only draws. It never touches the game, not even its random numbers.
import * as T from 'three';

const TAU = Math.PI * 2;
let seed = 4242;
const own = (a = 1, b = 0) => {
  seed = (seed * 16807) % 2147483647;
  return b + (seed / 2147483647) * (a - b);
};
const picture = (size, draw) => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size / 2);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
};
const light = (map, more = {}) =>
  new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    blending: T.AdditiveBlending,
    ...more,
  });
// the longer the streak, the hotter the color
const HEAT = [
  '#ffd05a',
  '#ffc233',
  '#ffa53d',
  '#ff8650',
  '#ff6f8a',
  '#ff72c8',
  '#c58bff',
  '#8fb4ff',
  '#7fe3ff',
];
const PAPER = ['#ffc233', '#ff6f59', '#17b3ae', '#fff1d6', '#9a6bf0', '#ff72c8'];

export function createParty({ scene, home, post, crowd, back, calm }) {
  const group = new T.Group(),
    O = new T.Object3D(),
    tint = new T.Color();
  scene.add(group);
  const rayMap = picture(512, (g, r) => {
    g.translate(r, r);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU,
        w = i % 3 ? 0.055 : 0.1,
        k = g.createRadialGradient(0, 0, 0, 0, 0, r);
      k.addColorStop(0, 'rgba(255,255,255,.95)');
      k.addColorStop(0.35, 'rgba(255,255,255,.42)');
      k.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = k;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, r, a - w, a + w);
      g.fill();
    }
  });
  const glowMap = picture(128, (g, r) => {
    const k = g.createRadialGradient(r, r, 0, r, r, r);
    k.addColorStop(0, '#fff');
    k.addColorStop(0.3, 'rgba(255,255,255,.5)');
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, r * 2, r * 2);
  });
  const ringMap = picture(256, (g, r) => {
    const k = g.createRadialGradient(r, r, r * 0.6, r, r, r);
    k.addColorStop(0, 'rgba(255,255,255,0)');
    k.addColorStop(0.72, 'rgba(255,255,255,.95)');
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, r * 2, r * 2);
  });
  const flat = new T.PlaneGeometry(1, 1),
    put = (m, z) => {
      const o = new T.Mesh(flat, m);
      o.position.z = z;
      o.visible = false;
      group.add(o);
      return o;
    };
  const rays = put(light(rayMap), -2.3),
    glow = put(light(glowMap), 0.5),
    rings = [put(light(ringMap), 0.45), put(light(ringMap), 0.4)];
  // sparks: thin lights that shoot out from the ball
  const SPARKS = 34,
    sparks = new T.InstancedMesh(flat, light(glowMap, { opacity: 1 }), SPARKS),
    sparkle = Array.from({ length: SPARKS }, () => ({ a: 0, v: 0, d: 0, len: 0 }));
  sparks.frustumCulled = false;
  sparks.visible = false;
  scene.add(sparks);
  // paper from two cannons beside the goal
  const PIECES = 240,
    paper = new T.InstancedMesh(
      new T.PlaneGeometry(0.16, 0.25),
      new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.6 }),
      PIECES,
    );
  const bits = Array.from({ length: PIECES }, (_, i) => {
    paper.setColorAt(i, tint.set(PAPER[i % PAPER.length]));
    return { p: new T.Vector3(0, -9, 0), v: new T.Vector3(), r: own(6), l: 0 };
  });
  paper.frustumCulled = false;
  paper.visible = false;
  scene.add(paper);
  // camera flashes in the crowd
  const flashes = Array.from({ length: 12 }, () => {
    const o = put(light(glowMap), -4.2);
    return { o, at: 0 };
  });
  const look = { z: 0, x: 0, y: 0 };
  let age = 9,
    power = 0,
    side = 1,
    bitI = 0,
    shock = 0;
  const cream = new T.Color(),
    gold = new T.Color('#ffb020');
  cream.copy(post.color);
  const fade = (t, from, len) => Math.max(0, 1 - Math.max(0, t - from) / len);

  /** x, y: where the ball went in. streak: goals in a row, from 1. extra: a star, a smashed glove or a fake. */
  function goal(x, y, streak, extra) {
    age = 0;
    shock = 1;
    power = Math.min(1, 0.72 + streak * 0.05 + (extra ? 0.12 : 0));
    side = Math.sign(x) || 1;
    const color = HEAT[Math.min(HEAT.length - 1, streak - 1)];
    for (const o of [rays, glow, ...rings]) {
      o.position.x = x;
      o.position.y = y;
      o.material.color.set(color);
      o.visible = true;
    }
    glow.material.color.set('#fff3d0');
    rays.rotation.z = own(TAU);
    sparks.material.color.set(color);
    sparks.visible = true;
    sparks.position.set(x, y, 0.4);
    for (const s of sparkle) Object.assign(s, { a: own(TAU), v: own(17, 6), d: 0.25, len: own(0.95, 0.35) });
    const many = calm ? 12 : 26 + Math.min(8, streak) * 5;
    paper.visible = true;
    for (const s of [-1, 1])
      for (let i = 0; i < many; i++) {
        const b = bits[bitI++ % PIECES];
        b.p.set(s * 4.35 + home().position.x, 0.25, 0.9);
        b.v.set(-s * own(6.2, 0.4), own(12.5, 6), own(2.4, -1.4));
        b.l = own(2.3, 1.4);
      }
    for (const f of flashes) {
      f.at = own(0.75, 0.03);
      f.o.position.x = own(6.6, -6.6);
      f.o.position.y = own(3.6, 0.9);
      f.o.visible = !calm;
    }
    return calm ? 0 : 0.05 + 0.035 * power; // how long to freeze the picture on the hit
  }
  /** How high a fan at x jumps: a wave that starts beside the ball. */
  const jump = (x, k) => {
    const t = age - 0.03 - Math.abs(x - side * 3) * 0.022;
    return t > 0 && t < 0.92
      ? Math.abs(Math.sin((t / 0.46) * Math.PI)) * (t < 0.46 ? 1 : 0.55) * (0.65 + k * 0.4) * power
      : 0;
  };

  function update(dt) {
    age += dt;
    shock = fade(age, 0.35, 0.3);
    if (age > 3) {
      group.visible = sparks.visible = paper.visible = false;
      look.z = look.x = look.y = 0;
      return;
    }
    group.visible = true;
    const out = 1 - (1 - Math.min(1, age / 0.55)) ** 3;
    rays.scale.setScalar(5 + 13 * out * power);
    rays.material.opacity = 0.85 * power * fade(age, 0.12, 0.7) ** 1.5;
    if (!calm) rays.rotation.z += dt * 0.7;
    glow.scale.setScalar(3.2 + 3.5 * out);
    glow.material.opacity = 0.95 * fade(age, 0.02, 0.24) ** 1.6;
    rings.forEach((o, i) => {
      const t = Math.max(0, age - i * 0.09),
        k = 1 - (1 - Math.min(1, t / 0.5)) ** 3;
      o.scale.setScalar(0.4 + (i ? 5 : 8) * k * power);
      o.material.opacity = (i ? 0.6 : 0.95) * fade(t, 0, 0.5) ** 1.3;
    });
    const warm = fade(age, 0.1, 0.65) ** 1.4 * power;
    post.color.lerpColors(cream, gold, warm);
    post.emissive.copy(gold).multiplyScalar(warm * 1.1);
    if (warm) crowd.color.setScalar(1 + warm * 0.95);
    back.material.color.multiplyScalar(1 + warm * 0.3);
    for (const { o, at } of flashes) {
      const t = age - at;
      o.scale.setScalar(1.5);
      o.material.opacity = t > 0 && t < 0.12 ? 0.9 * (1 - t / 0.12) : 0;
    }
    sparks.visible = age < 0.6;
    if (sparks.visible) {
      sparkle.forEach((s, i) => {
        s.d += s.v * dt;
        s.v *= Math.exp(-dt * 6.5);
        const life = fade(age, 0.05, 0.5);
        O.position.set(Math.cos(s.a) * s.d, Math.sin(s.a) * s.d, 0);
        O.rotation.set(0, 0, s.a);
        O.scale.set(s.len * (0.35 + life), 0.13 * life, 1);
        O.updateMatrix();
        sparks.setMatrixAt(i, O.matrix);
      });
      sparks.instanceMatrix.needsUpdate = true;
    }
    bits.forEach((b, i) => {
      if (b.l > 0) {
        b.l -= dt;
        b.v.y -= 11 * dt;
        b.v.multiplyScalar(Math.exp(-dt * 1.5));
        b.p.addScaledVector(b.v, dt);
        if (b.p.y < 0.03) {
          b.p.y = 0.03;
          b.v.set(0, 0, 0);
        }
      }
      O.position.copy(b.p);
      O.rotation.set(age * 9 + b.r, age * 7 + b.r * 2, b.r);
      O.scale.setScalar(b.l > 0 ? Math.min(1, b.l * 2) : 0);
      O.updateMatrix();
      paper.setMatrixAt(i, O.matrix);
    });
    paper.instanceMatrix.needsUpdate = true;
    // the camera lunges at the ball and floats back before the next shot
    const push = calm ? 0 : Math.min(1, age / 0.06) * Math.exp(-Math.max(0, age - 0.06) * 6.5) * power;
    look.z = -2.1 * push;
    look.x = rays.position.x * 0.22 * push;
    look.y = (rays.position.y - 1.65) * 0.22 * push;
  }
  return { goal, update, jump, look, shock: () => shock };
}

// ---------- words and numbers on top of the picture ----------
/** The big word over the goal, with a smaller line under it. */
export function stamp(parent, word, line, hot, stay = 0) {
  const box = document.createElement('div'),
    big = document.createElement('b'),
    small = document.createElement('span');
  box.className = `stamp${hot ? ' hot' : ''}${stay ? ' long' : ''}`;
  [...word].forEach((letter, i) => {
    const e = document.createElement('i');
    e.textContent = letter;
    e.style.setProperty('--i', i);
    big.append(e);
  });
  big.setAttribute('aria-label', word);
  small.textContent = line;
  box.append(big);
  if (line) box.append(small);
  parent.append(box);
  setTimeout(() => box.remove(), stay || 950);
}
/** Points leave the ball and land in the score. */
export function flyPoints(parent, text, from, target) {
  const e = document.createElement('b'),
    t = target.getBoundingClientRect();
  e.className = 'fly';
  e.textContent = text;
  e.style.left = `${from.x}px`;
  e.style.top = `${from.y}px`;
  e.style.setProperty('--dx', `${t.left + t.width / 2 - from.x}px`);
  e.style.setProperty('--dy', `${t.top + t.height / 2 - from.y}px`);
  parent.append(e);
  setTimeout(() => e.remove(), 620);
}
