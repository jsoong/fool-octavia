// Shared by the browser checks.
export const JOB = Number(process.env.JOB || 0);

/** Opens a page and collects anything that goes wrong on it. mode: undefined = normal, 'step' or 'rules' = test modes. */
export async function open(page, { mode, url = '/' } = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  if (mode) await page.addInitScript((m) => (window.testMode = m), mode);
  await page.goto(url);
  if (mode)
    await page
      .waitForFunction(() => window.game, null, { timeout: 15_000 })
      .catch(() => {
        throw new Error(`The game did not start. ${errors.join(' ') || 'window.game is missing.'}`);
      });
  return errors;
}

/** Runs inside the page: a seeded player, so the same seed always gives the same game. */
export function installPlayer() {
  window.seed = (n) => {
    let a = n >>> 0;
    Math.random = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const between = (a, b) => a + Math.random() * (b - a);
  const wobble = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.8;
  const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  /** People go for corners about half the time, and rarely shoot at the same spot or straight at her. */
  const pickSpot = (last) => {
    for (;;) {
      const corner = Math.random() < 0.5;
      const x = corner ? (Math.random() < 0.5 ? -3.2 : 3.2) + wobble() * 0.45 : between(-3.6, 3.6);
      const y = corner ? (Math.random() < 0.5 ? 0.6 : 2.6) + wobble() * 0.4 : between(0.4, 2.8);
      const again = last && far({ x, y }, last) < 1.6 && Math.random() < 0.7;
      if (!again && far({ x, y }, { x: 0, y: 1.45 }) > 0.95) return { x, y };
    }
  };
  /**
   * Plays one whole game. eyes: how often it reads her eyes. fakes: how often it feints.
   * settle: seconds it hovers before clicking. slip: how badly it misses the spot it wanted.
   */
  window.playGame = ({ eyes = 0.3, fakes = 0.3, settle = 0.3, slip = 0.15, stopAfter = Infinity } = {}) => {
    const { S, start, step, shoot, point } = window.game;
    start();
    let plan = null,
      last = null;
    for (let i = 0; i < 60 * 600 && S.mode !== 'over' && S.shots < stopAfter; i++) {
      if (S.mode === 'pick' && S.clock < 4)
        shoot([-2.55, 0, 2.55][Math.floor(Math.random() * 3)] + wobble() * 0.4, 1.9);
      else if (S.mode === 'aim') {
        const used = S.max - S.clock;
        if (!plan) {
          let to = S.star && Math.random() < 0.5 ? { ...S.star } : pickSpot(last);
          if (Math.random() < eyes) for (let k = 0; k < 8 && far(to, S.tell) < 1.25; k++) to = pickSpot(last);
          const fake = Math.random() < fakes ? { x: -to.x * 0.8, y: between(1, 2.4) } : null;
          to = { x: to.x + wobble() * slip * 2, y: to.y + wobble() * slip * 2 };
          plan = { to, fake, at: Math.min(S.max * 0.72, between(0.75, 1.05)) };
        }
        const { to, at, fake } = plan;
        if (used >= at - settle) point(to.x, to.y);
        else if (fake) point(fake.x, fake.y);
        else if (last) point(last.x / 2, last.y);
        if (used >= at) {
          last = to;
          plan = null;
          shoot(to.x, to.y);
        }
      }
      step(1 / 60);
    }
    return S;
  };
}
