// Job 2b: the sounds, the goal celebration, the party and the web address.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { JOB, installPlayer, open } from './help.mjs';

test.beforeEach(() => test.skip(JOB < 2.5, 'Waits for job 2b'));

/** Runs inside the page: aims at the corner that is farthest from her glove, until a shot goes in. */
const scoreOnce = (page) =>
  page.evaluate(() => {
    const { S, step, shoot } = window.game;
    const before = S.goals;
    for (let i = 0; i < 4000 && S.goals === before; i++) {
      if (S.mode === 'aim' && S.max - S.clock > 0.1) {
        S.lives = 3;
        const far = (c) => Math.hypot(c[0] - S.lead.x, c[1] - S.lead.y);
        shoot(
          ...[
            [3.2, 2.5],
            [-3.2, 2.5],
            [3.2, 0.5],
            [-3.2, 0.5],
          ].sort((a, b) => far(b) - far(a))[0],
        );
      }
      step(1 / 60);
    }
    return S.goals - before;
  });
/** Puts the game one goal away from winning, and scores it. */
const win = async (page) => {
  const { mode, won } = await page.evaluate(() => {
    const { S, start, step, shoot, wear } = window.game;
    start();
    Object.assign(S, { round: 8, goals: 24, score: 9000 });
    wear();
    for (let i = 0; i < 20000 && S.mode !== 'over'; i++) {
      Object.assign(S, { lives: 3, boss: Math.max(S.boss, 3) });
      if (S.mode === 'aim' && S.max - S.clock > 0.1) {
        const spots = [-3.4, -1.7, 0, 1.7, 3.4].flatMap((x) => [0.4, 1.5, 2.8].map((y) => [x, y]));
        const room = ([x, y]) => Math.min(...S.gloves.map((g) => Math.hypot(g.x - x, g.y - y)));
        shoot(...spots.sort((a, b) => room(b) - room(a))[S.shots % 3]);
      }
      step(1 / 60);
    }
    return { mode: S.mode, won: S.won };
  });
  return [mode, won];
};
const seconds = (page, n) =>
  page.evaluate((s) => {
    for (let i = 0; i < s * 60; i++) window.game.step(1 / 60);
  }, n);

test('every event has its sound', async ({ page }) => {
  await open(page, { mode: 'rules' });
  await page.evaluate(installPlayer);
  const heard = await page.evaluate(async () => {
    window.heard = [];
    for (let n = 1; n <= 40; n++) {
      window.seed(n);
      window.playGame({ eyes: 0.95, fakes: 0.5, settle: 0.15, slip: 0.12 });
    }
    // One shot over the bar, and then let the clock run out.
    const { S, start, step, shoot } = window.game;
    start();
    while (S.mode !== 'aim') step(1 / 60);
    shoot(6.5, 5);
    for (let i = 0; i < 900; i++) step(1 / 60);
    await new Promise((go) => setTimeout(go, 1000)); // the glove snaps on a moment later
    return [...new Set(window.heard)];
  });
  for (const name of 'press round kick save miss late star heart glove ink beat burst power fake tick over'.split(
    ' ',
  ))
    expect(heard, `the sound "${name}" plays`).toContain(name);
  expect(heard, 'goals pass on how many you have scored in a row').toEqual(
    expect.arrayContaining(['goal 1', 'goal 2', 'goal 3', 'goal 4']),
  );
});

test('every sound file loads, and the music plays', async ({ page }) => {
  const missing = [];
  page.on('console', (m) => m.text().includes('No sound') && missing.push(m.text()));
  const errors = await open(page);
  await page.locator('#play').click();
  const files = readdirSync('public/sound');
  expect(files.length).toBeGreaterThan(50);
  await expect
    .poll(
      () =>
        page.evaluate(
          () => performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.mp3')).length,
        ),
      {
        timeout: 60_000,
      },
    )
    .toBe(files.length);
  expect(missing).toEqual([]);
  expect(errors).toEqual([]);
});

test('a goal is celebrated, and the points are counted up', async ({ page }) => {
  const errors = await open(page, { mode: 'step' });
  await page.evaluate(() => window.game.start());
  expect(await scoreOnce(page)).toBe(1);
  await expect(page.locator('.stamp')).toHaveCount(1);
  await expect(page.locator('.stamp b')).toHaveAttribute('aria-label', /!$/);
  await expect(page.locator('.fly')).toHaveText(/^\+\d+$/);
  await expect(page.locator('#edge')).toHaveClass(/on/);
  // The picture freezes for a blink on the hit, then goes on.
  const clock = await page.evaluate(() => {
    const { S, frame } = window.game;
    const t = [S.t];
    frame(1 / 60);
    t.push(S.t);
    for (let i = 0; i < 30; i++) frame(1 / 60);
    t.push(S.t);
    return t;
  });
  expect(clock[1], 'time stands still on the hit').toBeCloseTo(clock[0], 5);
  expect(clock[2], 'and then goes on').toBeGreaterThan(clock[0] + 0.2);
  await seconds(page, 1.2);
  const score = await page.evaluate(() => window.game.S.score.toLocaleString());
  await expect(page.locator('#score')).toHaveText(score);
  await expect(page.locator('.stamp')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('goals in a row are shown', async ({ page }) => {
  await open(page, { mode: 'step' });
  await page.evaluate(() => {
    window.game.start();
    window.game.S.combo = 4;
  });
  await scoreOnce(page);
  await expect(page.locator('.stamp span')).toContainText('5 in a row');
});

test('winning starts a party before the card shows', async ({ page }) => {
  const errors = await open(page, { mode: 'step' });
  expect(await win(page)).toEqual(['over', true]);
  await expect(page.locator('.stamp.long')).toBeVisible();
  await expect(page.locator('#over')).toBeHidden();
  // The crowd is on the pitch: a lot more happens in the lower half of the picture.
  const colors = () =>
    page.evaluate(() => {
      window.game.render();
      const from = document.querySelector('canvas');
      const small = document.createElement('canvas');
      small.width = 60;
      small.height = 34;
      const g = small.getContext('2d');
      g.drawImage(from, 0, from.height * 0.55, from.width, from.height * 0.45, 0, 0, 60, 34);
      const d = g.getImageData(0, 0, 60, 34).data;
      let odd = 0;
      for (let i = 0; i < d.length; i += 4) if (!(d[i + 1] > d[i] && d[i + 1] > d[i + 2])) odd++; // not grass
      return odd / (60 * 34);
    });
  const before = await colors();
  await seconds(page, 3.6);
  expect(await colors(), 'the crowd is dancing on the pitch').toBeGreaterThan(before + 0.12);
  await expect(page.locator('#over')).toBeHidden();
  await seconds(page, 2);
  await expect(page.locator('#over')).toBeVisible();
  await expect(page.locator('.stamp.long')).toHaveCount(0);
  await expect(page.locator('#head')).toHaveText('You fooled Octavia!');
  await page.locator('#again').click();
  await expect(page.locator('#over')).toBeHidden();
  expect(await page.evaluate(() => [window.game.S.won, window.game.S.lives])).toEqual([false, 3]);
  await seconds(page, 2);
  expect(errors).toEqual([]);
});

test('a click or Enter skips the party', async ({ page }) => {
  await open(page, { mode: 'step' });
  await win(page);
  await seconds(page, 1.5);
  await page.mouse.click(600, 300);
  await expect(page.locator('#over')).toBeVisible();
  await win(page);
  await seconds(page, 1.5);
  await page.keyboard.press('Enter');
  await expect(page.locator('#over')).toBeVisible();
  expect(await page.evaluate(() => window.game.S.mode)).toBe('over');
});

test('losing shows the card at once', async ({ page }) => {
  await open(page, { mode: 'step' });
  await page.evaluate(() => {
    const { S, start, step } = window.game;
    start();
    S.lives = 1;
    for (let i = 0; i < 900 && S.mode !== 'over'; i++) step(1 / 60);
  });
  await expect(page.locator('#over')).toBeVisible();
  await expect(page.locator('.stamp.long')).toHaveCount(0);
});

test('a slow or missing sound file never stops the game', async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 300 });
  await page.route('**/music-bass.mp3', (r) => r.abort());
  await page.route('**/music-lead.mp3', async (r) => {
    await new Promise((go) => setTimeout(go, 5000));
    await r.continue().catch(() => {});
  });
  await page.addInitScript(() => {
    window.pictures = 0;
    const next = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => next((t) => (window.pictures++, f(t)));
  });
  const broken = [];
  page.on('pageerror', (e) => broken.push(e.message));
  await page.goto('/');
  await page.locator('#play').click();
  for (let i = 0; i < 4; i++) {
    const before = await page.evaluate(() => window.pictures);
    await page.mouse.click(i % 2 ? 130 : 350, 70);
    await page.waitForTimeout(2000);
    expect(await page.evaluate(() => window.pictures), 'the game keeps drawing').toBeGreaterThan(before + 1);
  }
  expect(broken).toEqual([]);
});

test('the built game works from a folder, as on GitHub Pages', async ({ page }) => {
  const types = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
  };
  const server = http.createServer((q, r) => {
    const name = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    const file = path.join('dist', name.replace(/^\/fool-octavia\//, '/').replace(/\/$/, '/index.html'));
    if (!name.startsWith('/fool-octavia/') || !existsSync(file)) return void r.writeHead(404).end();
    r.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
    r.end(readFileSync(file));
  });
  await new Promise((go) => server.listen(0, '127.0.0.1', go));
  const lost = [];
  page.on('response', (r) => r.status() >= 400 && lost.push(r.url()));
  await page.goto(`http://127.0.0.1:${server.address().port}/fool-octavia/`);
  await page.locator('#play').click();
  await expect(page.locator('#hud')).toBeVisible();
  await page.waitForTimeout(3000);
  server.close();
  expect(lost).toEqual([]);
  expect(readFileSync('dist/index.html', 'utf8')).not.toMatch(/(?:src|href)="https?:/);
});

test('GitHub can put the game online', () => {
  const file = '.github/workflows/pages.yml';
  expect(existsSync(file), `${file} exists`).toBe(true);
  const text = readFileSync(file, 'utf8');
  for (const part of [
    /branches:\s*\[?\s*-?\s*['"]?main/,
    /workflow_dispatch/,
    /pages:\s*write/,
    /id-token:\s*write/,
    /npm ci/,
    /npm run build/,
    /actions\/upload-pages-artifact@v\d/,
    /path:\s*['"]?\.?\/?dist/,
    /actions\/deploy-pages@v\d/,
    /name:\s*github-pages/,
  ])
    expect(text).toMatch(part);
});
