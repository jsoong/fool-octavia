// The party when you beat her: the crowd leaps over the goal, storms the pitch and dances to the music.
// Like party.js it only draws, and it has its own random numbers.
import * as T from 'three';

const TAU = Math.PI * 2;
let seed = 777;
const own = (a = 1, b = 0) => {
  seed = (seed * 16807) % 2147483647;
  return b + (seed / 2147483647) * (a - b);
};
const clamp = T.MathUtils.clamp,
  lerp = T.MathUtils.lerp;
const smooth = (x) => {
  const k = clamp(x, 0, 1);
  return k * k * (3 - 2 * k);
};
const picture = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
};
const light = (map) =>
  new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  });
const BRIGHT = ['#ffc233', '#ff5f7e', '#2fc6bf', '#fff1d6', '#9a6bf0', '#5aa2ff', '#ff8f3d'];
const CONGA = 14,
  RING = { z: 3.5, rx: 4.1, rz: 1.75 };

/** beat() counts the beats of the music, so that everybody dances in time. */
export function createStorm({ scene, fans, crowd, head, cam, calm, beat }) {
  const O = new T.Object3D(),
    tint = new T.Color(),
    group = new T.Group(),
    many = fans.length;
  group.visible = false;
  scene.add(group);
  const instanced = (geometry, material, n, color) => {
    const m = new T.InstancedMesh(geometry, material, n);
    m.frustumCulled = false;
    for (let i = 0; i < n; i++) m.setColorAt(i, tint.set(color(i)));
    group.add(m);
    return m;
  };
  const cloth = (more = {}) => new T.MeshStandardMaterial({ roughness: 0.6, ...more });
  const hats = instanced(new T.ConeGeometry(0.21, 0.48, 16), cloth(), many, (i) => BRIGHT[(i * 3) % 7]);
  const pompoms = instanced(
    new T.SphereGeometry(0.075, 10, 8),
    cloth(),
    many,
    (i) => BRIGHT[(i * 3 + 2) % 7],
  );
  const BALLOONS = 22,
    balloons = instanced(
      new T.SphereGeometry(0.42, 20, 16),
      cloth({ roughness: 0.25 }),
      BALLOONS,
      (i) => BRIGHT[i % 7],
    );
  const air = Array.from({ length: BALLOONS }, () => ({
    x: own(9, -9),
    z: own(3, -3),
    up: own(1.5, 0.8),
    from: own(11),
    sway: own(TAU),
  }));
  const PAPER = 360,
    paper = instanced(
      new T.PlaneGeometry(0.15, 0.24),
      cloth({ side: T.DoubleSide }),
      PAPER,
      (i) => BRIGHT[i % 7],
    );
  const bits = Array.from({ length: PAPER }, () => ({
    x: own(9.5, -9.5),
    z: own(8, -2.5),
    fall: own(2.6, 1.4),
    from: own(9),
    turn: own(TAU),
    swing: own(0.7, 0.2),
  }));
  const beamMap = picture(128, 256, (g, w, h) => {
    for (let y = 0; y < h; y++) {
      const half = 4 + (y / h) * (w / 2 - 6),
        k = g.createLinearGradient(w / 2 - half, 0, w / 2 + half, 0),
        a = 0.75 * (1 - y / h) ** 0.8;
      k.addColorStop(0, 'rgba(255,255,255,0)');
      k.addColorStop(0.5, `rgba(255,255,255,${a})`);
      k.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = k;
      g.fillRect(w / 2 - half, y, half * 2, 1);
    }
  });
  const glowMap = picture(128, 128, (g, w) => {
    const k = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    k.addColorStop(0, 'rgba(255,255,255,.9)');
    k.addColorStop(0.5, 'rgba(255,255,255,.4)');
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, w, w);
  });
  const beams = Array.from({ length: 5 }, (_, i) => {
    const g = new T.PlaneGeometry(4.4, 11);
    g.translate(0, -5.5, 0);
    const m = new T.Mesh(g, light(beamMap));
    m.position.set((i - 2) * 3.6, 9.3, -2.6);
    group.add(m);
    return m;
  });
  const spots = Array.from({ length: 9 }, (_, i) => {
    const m = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), light(glowMap));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.03 + i * 0.002;
    group.add(m);
    return m;
  });
  const pops = Array.from({ length: 3 }, () => {
    const n = 26,
      m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), light(glowMap), n);
    m.frustumCulled = false;
    m.material.opacity = 1;
    group.add(m);
    return {
      m,
      n,
      age: 9,
      wait: own(0.9),
      rays: Array.from({ length: n }, (_, i) => ({ a: (i / n) * TAU + own(0.2), v: own(1.1, 0.75) })),
    };
  });
  const mirror = new T.Mesh(
    new T.SphereGeometry(0.85, 24, 16),
    new T.MeshBasicMaterial({
      fog: false,
      map: picture(256, 128, (g, w, h) => {
        for (let y = 0; y < 16; y++)
          for (let x = 0; x < 32; x++) {
            const v = own(1) ** 1.6;
            g.fillStyle = `hsl(${own(360)} ${30 + 50 * own()}% ${28 + v * 66}%)`;
            g.fillRect((x * w) / 32 + 0.5, (y * h) / 16 + 0.5, w / 32 - 1, h / 16 - 1);
          }
      }),
    }),
  );
  const string = new T.Mesh(
    new T.CylinderGeometry(0.02, 0.02, 6, 6),
    new T.MeshBasicMaterial({ color: '#3b1537' }),
  );
  string.position.y = 3.8;
  mirror.add(string);
  mirror.position.set(0, 12, -1.2);
  group.add(mirror);
  const party = new T.Group();
  {
    const c = new T.Mesh(new T.ConeGeometry(0.36, 0.85, 24), cloth({ color: '#2b63f0' }));
    c.position.y = 0.42;
    const p = new T.Mesh(new T.SphereGeometry(0.13, 14, 10), cloth({ color: '#ffc233' }));
    p.position.y = 0.88;
    party.add(c, p);
    for (const y of [0.16, 0.42, 0.64]) {
      const r = new T.Mesh(
        new T.TorusGeometry(0.36 * (1 - y / 0.85) + 0.012, 0.03, 8, 24),
        cloth({ color: '#fff1d6' }),
      );
      r.rotation.x = Math.PI / 2;
      r.position.y = y;
      party.add(r);
    }
  }
  party.position.set(0.3, 1.2, 0.1);
  party.rotation.z = -0.22;
  party.visible = false;
  head.add(party);
  let age = -1,
    spotsFor = [];

  /** Finds everybody a place to dance that the camera can see, away from Octavia, the posts and the conga line. */
  function places(n) {
    const out = [],
      wide = (z) =>
        Math.min(9.4, Math.tan(T.MathUtils.degToRad(19)) * cam.aspect * (cam.position.z + 1.6 - z) * 0.97);
    for (let gap = 1.15; out.length < n && gap > 0.5; gap -= 0.1)
      for (let i = 0; i < 900 && out.length < n; i++) {
        const z = own(6.8, 0.8),
          x = own(wide(z), -wide(z)),
          ring = Math.abs(Math.hypot(x / RING.rx, (z - RING.z) / RING.rz) - 1);
        if (
          (Math.abs(x) < 2.5 && z < 2.6) ||
          ring < 0.34 ||
          (z > 4.4 && Math.abs(x) < 2.7) ||
          out.some((p) => Math.hypot(p.x - x, p.z - z) < gap)
        )
          continue;
        out.push({ x, z });
      }
    return out;
  }
  const onRing = (a) => ({
    x: Math.sin(a) * Math.min(RING.rx, 4.1 * Math.min(1, cam.aspect * 0.9)),
    z: RING.z + Math.cos(a) * RING.rz,
  });

  function start() {
    age = 0;
    group.visible = true;
    party.visible = false;
    seed = 777;
    let conga = 0;
    const stay = (i) => i >= 56, // the back row keeps the stands alive
      goers = fans.map((_, i) => i).filter((i) => !stay(i)),
      free = places(goers.length - CONGA);
    spotsFor = fans.map((f, i) => {
      if (stay(i)) return null;
      const row = Math.floor(i / 28),
        line = i % 5 === 2 && conga < CONGA,
        spot = line ? null : free.pop();
      if (!line && !spot) return null;
      return {
        wait: 0.12 + row * 0.22 + own(0.85),
        land: { x: f.x * 0.82 + own(0.8, -0.8), z: own(2.3, 0.9) },
        spot,
        line: line ? (conga++ / CONGA) * TAU * 0.8 : null,
        bounce: own(0.55, 0.28),
        lag: own(0.12),
        spin: own() < 0.3 ? (own() < 0.5 ? 1 : -1) : 0,
        lean: own(0.34, 0.12),
        pace: own(6.4, 4.8),
      };
    });
    for (const p of pops) p.age = 9;
  }
  function stop() {
    if (age >= 0) crowd.color.setScalar(1);
    age = -1;
    group.visible = party.visible = false;
  }

  const at = { x: 0, y: 0, z: 0, yaw: 0, tilt: 0, squash: 0 };
  /** Where fan i is right now. */
  function place(i, f) {
    const go = spotsFor[i],
      b = beat() + (go?.lag ?? (i % 7) * 0.02),
      hop = Math.abs(Math.sin(Math.PI * b)),
      ground = 0.6 * f.s;
    if (!go || age < go.wait)
      return Object.assign(at, {
        x: f.x,
        y: f.y + hop * 0.75,
        z: f.z,
        yaw: 0,
        tilt: Math.sin(Math.PI * b * 0.5) * 0.15,
        squash: 0,
      });
    const t = age - go.wait,
      leap = 0.85;
    if (t < leap) {
      const u = t / leap;
      return Object.assign(at, {
        x: lerp(f.x, go.land.x, u),
        y: lerp(f.y, ground, u) + 17 * u * (1 - u),
        z: lerp(f.z, go.land.z, u),
        yaw: 0,
        tilt: Math.sin(u * TAU) * 0.35 * (i % 2 ? 1 : -1),
        squash: 0.15 * Math.sin(u * Math.PI),
      });
    }
    const ring = go.line === null ? null : go.line + age * 0.62,
      goal = ring === null ? go.spot : onRing(ring),
      far = Math.hypot(goal.x - go.land.x, goal.z - go.land.z),
      run = clamp(((t - leap) * go.pace) / Math.max(0.4, far), 0, 1),
      k = smooth(run);
    const x = lerp(go.land.x, goal.x, k),
      z = lerp(go.land.z, goal.z, k),
      feet = run < 1 ? Math.abs(Math.sin(t * 13)) * 0.4 : hop * go.bounce;
    let yaw = 0;
    if (ring !== null) {
      const n = onRing(ring + 0.05);
      yaw = Math.atan2(n.x - goal.x, n.z - goal.z) * 0.8;
    } else if (go.spin && run === 1) yaw = go.spin * smooth((b % 8) - 6) * TAU;
    return Object.assign(at, {
      x,
      y: ground + feet,
      z,
      yaw,
      tilt: Math.sin(Math.PI * b * 0.5 + i) * go.lean,
      squash: feet < 0.08 ? -0.12 : 0.05,
    });
  }
  /** Puts a party hat on fan i, given where its body ended up. */
  const up = new T.Vector3();
  function hat(i, f, body) {
    const wears = spotsFor[i] && age > spotsFor[i].wait ? f.s : 0;
    up.set(0, 0.8 * f.s, 0)
      .applyEuler(body.rotation)
      .add(body.position);
    O.position.copy(up);
    O.rotation.copy(body.rotation);
    O.scale.setScalar(wears);
    O.updateMatrix();
    hats.setMatrixAt(i, O.matrix);
    up.set(0, 1.06 * f.s, 0)
      .applyEuler(body.rotation)
      .add(body.position);
    O.position.copy(up);
    O.updateMatrix();
    pompoms.setMatrixAt(i, O.matrix);
  }

  function update(dt) {
    if (age < 0) return;
    age += dt;
    const b = beat(),
      pulse = Math.exp(-(b % 1) * 3.2),
      show = smooth(age / 0.8);
    crowd.color.setScalar(1 + 1.35 * show);
    hats.instanceMatrix.needsUpdate = pompoms.instanceMatrix.needsUpdate = true;
    party.visible = age > 1.7;
    air.forEach((a, i) => {
      const y = ((a.from + age * a.up) % 11.5) - 1;
      O.position.set(a.x + Math.sin(age * 0.9 + a.sway) * 0.5, y, a.z);
      O.rotation.set(0, 0, Math.sin(age + a.sway) * 0.15);
      O.scale.set(1, 1.2, 1).multiplyScalar(show * smooth((10.4 - y) * 2));
      O.updateMatrix();
      balloons.setMatrixAt(i, O.matrix);
    });
    balloons.instanceMatrix.needsUpdate = true;
    bits.forEach((p, i) => {
      const y = 8.6 - ((p.from + age * p.fall) % 8.6);
      O.position.set(p.x + Math.sin(age * 2 + p.turn) * p.swing, y, p.z);
      O.rotation.set(age * 3 + p.turn, age * 2.3 + p.turn, p.turn);
      O.scale.setScalar(show * (calm ? (i % 3 ? 0 : 1) : 1));
      O.updateMatrix();
      paper.setMatrixAt(i, O.matrix);
    });
    paper.instanceMatrix.needsUpdate = true;
    const hue = calm ? 0.1 : b / 16;
    beams.forEach((m, i) => {
      m.rotation.z = Math.sin(b * Math.PI * 0.25 + i * 1.3) * 0.42;
      m.material.color.setHSL((hue + i * 0.19) % 1, 0.95, 0.58);
      m.material.opacity = show * (0.5 + (calm ? 0 : 0.35 * pulse));
    });
    spots.forEach((m, i) => {
      const a = i * 2.1 + b * 0.2 * (i % 2 ? 1 : -1);
      m.position.x = Math.sin(a) * (2.5 + (i % 4) * 1.7);
      m.position.z = 3.4 + Math.cos(a * 1.3) * 3;
      m.material.color.setHSL((hue * 1.5 + i * 0.13) % 1, 0.95, 0.55);
      m.material.opacity = show * 0.75;
    });
    mirror.position.y = lerp(12, 5.35, 1 - (1 - clamp((age - 0.5) / 1.4, 0, 1)) ** 3);
    mirror.rotation.y += dt * 0.9;
    for (const p of pops) {
      p.age += dt;
      if (p.age > 1.1 + p.wait && !calm) {
        p.age = 0;
        p.wait = own(0.9, 0.25);
        p.m.position.set(own(6.5, -6.5), own(6.4, 4), own(-3, -4.5));
        p.m.material.color.setHSL(own(), 1, 0.62);
      }
      const u = p.age / 1.05,
        d = 2.1 * (1 - (1 - clamp(u, 0, 1)) ** 3);
      p.m.visible = u < 1;
      if (p.m.visible) {
        p.rays.forEach((r, i) => {
          O.position.set(Math.cos(r.a) * d * r.v, Math.sin(r.a) * d * r.v - u * u * 0.8, 0);
          O.rotation.set(0, 0, r.a);
          O.scale.set(0.5 * (1 - u) + 0.12, 0.2 * (1 - u * u), 1);
          O.updateMatrix();
          p.m.setMatrixAt(i, O.matrix);
        });
        p.m.instanceMatrix.needsUpdate = true;
      }
    }
  }
  return {
    start,
    stop,
    place,
    hat,
    update,
    get on() {
      return age >= 0;
    },
    get age() {
      return age;
    },
  };
}
