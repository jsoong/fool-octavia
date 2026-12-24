import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { JOB, installPlayer, open } from './help.mjs';

const need = (job) => test.skip(JOB < job, `Waits for job ${job}`);
const play = (page, seed = 5, player = {}) =>
  page.evaluate(
    ([s, p]) => (window.seed(s), window.playGame(p), { score: window.game.S.score, log: window.game.S.log }),
    [seed, player],
  );
const seconds = (page, n) =>
  page.evaluate((s) => {
    for (let i = 0; i < s * 20; i++) window.game.step(0.05);
    return window.game.S.mode;
  }, n);

test('Job 1: every shot is recorded for the report', async ({ page }) => {
  need(1);
  await open(page, { mode: 'rules' });
  await page.evaluate(installPlayer);
  const all = [];
  for (const seed of [1, 2, 3, 4]) all.push(...(await play(page, seed, { eyes: 0.9, fakes: 0.6 })).log);
  const shots = all.filter((s) => s.kind !== 'late');
  for (const s of shots) {
    expect(s.used).toBeGreaterThan(0.3);
    expect(s.read).toBeGreaterThanOrEqual(0);
    expect(s.read).toBeLessThanOrEqual(1);
    expect(typeof s.fake).toBe('boolean');
    expect([true, false, null]).toContain(s.told);
  }
  expect(shots.some((s) => s.fake)).toBe(true);
  expect(shots.some((s) => s.told === true)).toBe(true);
  expect(shots.some((s) => s.told === null)).toBe(true);
  expect(shots.some((s) => s.star)).toBe(true);
  const gaps = shots.filter((s) => s.kind === 'goal' && s.gap !== null);
  expect(gaps.length).toBeGreaterThan(5);
  for (const s of gaps) expect(s.gap).toBeGreaterThanOrEqual(0);
});

test('Job 1: the report shows after a game', async ({ page }) => {
  need(1);
  const errors = await open(page, { mode: 'rules' });
  await page.evaluate(installPlayer);
  await play(page);
  await expect(page.locator('#stats dt')).toHaveText([
    'Shots scored',
    'Best streak',
    'She read you',
    'Fakes that worked',
    'Average shot',
    'Closest call',
  ]);
  await expect(page.locator('#stats dd').first()).toHaveText(/^\d+ of \d+$/);
  for (const id of ['type', 'why', 'tip', 'key']) await expect(page.locator('#' + id)).not.toBeEmpty();
  await expect(page.locator('#over')).not.toContainText(/NaN|undefined|null|Infinity/);
  for (const [width, height] of [
    [1200, 700],
    [1366, 640],
    [390, 780],
    [820, 1100],
  ]) {
    await page.setViewportSize({ width, height });
    const card = await page.locator('#over').boundingBox();
    expect(card.y, `card top at ${width}x${height}`).toBeGreaterThanOrEqual(0);
    expect(card.y + card.height, `card bottom at ${width}x${height}`).toBeLessThanOrEqual(height);
    await expect(page.locator('#again')).toBeInViewport({ ratio: 1 });
  }
  expect(errors).toEqual([]);
});

test('Job 1: the recorded numbers are right', async ({ page }) => {
  need(1);
  await open(page, { mode: 'rules' });
  await page.evaluate(installPlayer);
  const wrong = await page.evaluate(() => {
    const { S, shoot } = window.game;
    const inside = (v, a, b) => Math.max(a, Math.min(b, v));
    const bad = [];
    const seen = { gap: 0, noGap: 0, told: 0 };
    // Work every number out again, separately, straight after each shot.
    window.game.shoot = (x, y) => {
      const was = {
        mode: S.mode,
        pow: { ...S.pow },
        hist: [...S.hist],
        used: S.max - S.clock,
        round: S.round,
      };
      shoot(x, y);
      if (was.mode !== 'aim') return;
      const shot = S.log.at(-1);
      const cx = inside(x, -7, 7);
      const cy = inside(y, 0.2, 5.4);
      const single = !(was.pow.triple > 0) && !(was.pow.cannon > 0 && !(S.pow.cannon > 0));
      const near = Math.min(...S.gloves.map((g) => Math.hypot(g.x - cx, g.y - cy)));
      const old = was.hist.filter((p) => p.t <= S.t - 0.3).at(-1);
      const canSee = was.round > 1 && !(was.pow.blind > 0) && old && Math.abs(old.x) < 4.3 && old.y < 3.6;
      const want = {
        used: was.used,
        read: S.brain.read(inside(cx, -3.95, 3.95), inside(cy, 0.05, 3.15)),
        gap: single ? near - 0.53 * (was.pow.butter > 0 ? 0.62 : 1) : null,
        told: canSee ? Math.hypot(old.x - cx, old.y - cy) < 0.8 : null,
      };
      seen[want.gap === null ? 'noGap' : 'gap']++;
      if (want.told !== null) seen.told++;
      for (const [key, v] of Object.entries(want)) {
        const same = typeof v === 'number' ? Math.abs(shot[key] - v) < 0.01 : shot[key] === v;
        if (!same)
          bad.push(`${key}: recorded ${shot[key]}, should be ${v} (${shot.kind}, round ${was.round})`);
      }
    };
    for (let n = 1; n <= 25; n++) {
      window.seed(n);
      window.playGame({ eyes: 0.9, fakes: 0.4, settle: 0.15, slip: 0.1 });
    }
    if (Math.min(...Object.values(seen)) < 5) bad.push('Too few shots to judge: ' + JSON.stringify(seen));
    return bad.slice(0, 6);
  });
  expect(wrong).toEqual([]);
});

test('Job 1: the meter appears after three shots', async ({ page }) => {
  need(1);
  await open(page, { mode: 'step' });
  await page.evaluate(installPlayer);
  await page.evaluate(() => (window.seed(5), window.playGame({ stopAfter: 2 })));
  await expect(page.locator('#read')).toBeHidden();
  await page.evaluate(() => (window.seed(5), window.playGame({ stopAfter: 4 })));
  await expect(page.locator('#read')).toBeVisible();
  await expect(page.locator('#read')).toHaveText(/She reads you\s+\d+%/);
});

test.describe('Job 1: the display', () => {
  test.use({ deviceScaleFactor: 1.5 }); // like Windows at 150%

  // Where the goal is on each screen, measured in the game.
  const screens = [
    { width: 1200, height: 700, bar: 213, line: 485, left: 235, right: 925, wide: 400, text: 20 },
    { width: 1536, height: 730, bar: 222, line: 506, left: 390, right: 1095, wide: 400, text: 20 },
    { width: 390, height: 780, bar: 324, line: 455, left: 15, right: 375, wide: 280, text: 15 },
  ];

  for (const { width, height, bar, line, left, right, wide, text } of screens) {
    test(`everything is next to the goal at ${width}x${height}`, async ({ page }) => {
      need(1);
      await page.setViewportSize({ width, height });
      await open(page, { mode: 'step' });
      await page.evaluate(installPlayer);
      await page.evaluate(() => (window.seed(5), window.playGame({ stopAfter: 5 })));
      const mode = await page.evaluate(() => {
        const { S, step, render } = window.game;
        S.lives = 3;
        for (let i = 0; i < 3000 && S.mode !== 'aim'; i++) step(1 / 60);
        Object.assign(S, { lives: 2, stars: 2, combo: 7, score: 24500, pow: { triple: 2, cannon: 1 } });
        S.mode = 'ready'; // starts a fresh turn, which draws the display again
        S.wait = 0;
        for (let i = 0; i < 40; i++) {
          step(1 / 60);
          S.clock = 2;
        }
        render();
        return S.mode;
      });
      expect(mode).toBe('aim');
      // Measure only when nothing is moving: a bump makes the meter bigger for a moment.
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .map((a) => Promise.race([a.finished.catch(() => {}), new Promise((r) => setTimeout(r, 3000))])),
        ),
      );
      const box = async (id) => {
        const b = await page.locator('#' + id).boundingBox();
        expect(b, `#${id} is on screen`).not.toBeNull();
        return { ...b, right: b.x + b.width, bottom: b.y + b.height };
      };
      for (const id of ['hearts', 'score', 'stars', 'read', 'gloves', 'next', 'power']) {
        const b = await box(id);
        expect(b.x, `#${id} is not off to the left`).toBeGreaterThanOrEqual(left - 15);
        expect(b.right, `#${id} is not off to the right`).toBeLessThanOrEqual(right + 40);
      }
      for (const id of ['hearts', 'score', 'stars', 'read']) {
        const b = await box(id);
        expect(b.bottom, `#${id} is above the crossbar`).toBeLessThanOrEqual(bar + 3);
        expect(b.y, `#${id} is close to the crossbar`).toBeGreaterThan(bar - 135);
      }
      for (const id of ['gloves', 'next', 'power']) {
        const b = await box(id);
        expect(b.y, `#${id} is below the goal`).toBeGreaterThanOrEqual(line);
        expect(b.y, `#${id} is close to the goal`).toBeLessThan(line + 110);
      }
      const read = await box('read');
      const score = await box('score');
      expect(Math.abs((read.x + read.right) / 2 - width / 2), 'the meter is centered').toBeLessThan(6);
      expect(read.y, 'the meter does not cover the score').toBeGreaterThanOrEqual(score.bottom - 1);
      expect(read.width, 'the meter is wide').toBeGreaterThanOrEqual(wide);
      const words = await page.evaluate(() => {
        const number = [...document.querySelectorAll('#read *')]
          .filter((e) => /\d+%/.test(e.textContent))
          .at(-1);
        const combo = getComputedStyle(document.querySelector('#combo'));
        return [getComputedStyle(number).backgroundColor, combo.textShadow];
      });
      expect(words[0], 'the number has no colored box behind it').toBe('rgba(0, 0, 0, 0)');
      expect(words[1], 'the combo badge has no shadow behind its text').toBe('none');
      const size = await page.locator('#read').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      expect(size, 'the meter text is big enough').toBeGreaterThanOrEqual(text);
      const off = () =>
        page.evaluate(() => {
          const fill = document.querySelector('#read-fill');
          const shown = parseInt(document.querySelector('#read').textContent.match(/\d+/)[0]);
          const share = fill.getBoundingClientRect().width / fill.parentElement.getBoundingClientRect().width;
          return Math.abs(100 * share - shown);
        });
      await expect.poll(off, { message: 'the bar matches the number', timeout: 10_000 }).toBeLessThan(4);
      // It must not sit on top of the round title.
      await page.evaluate(() => window.game.enter());
      await expect(page.locator('#read')).toBeHidden();
    });
  }

  test('the aim shows how much time is left', async ({ page }) => {
    need(1);
    await open(page, { mode: 'step' });
    const thickness = await page.evaluate(() => {
      const { S, start, step, aim } = window.game;
      start();
      while (S.mode !== 'aim') step(1 / 60);
      const at = (share) => {
        S.clock = S.max * share;
        step(0.001);
        return aim.children.map((m) => m.geometry.drawRange.count);
      };
      const full = at(0.95);
      const low = at(0.3);
      const i = full.findIndex((n, k) => Number.isFinite(n) && low[k] < n * 0.5);
      if (i < 0) return 0;
      const { innerRadius, outerRadius } = aim.children[i].geometry.parameters ?? {};
      return outerRadius - innerRadius || 0; // a plain line has no thickness and is almost invisible
    });
    expect(thickness).toBeGreaterThanOrEqual(0.07);
  });
});

test('Job 1: the meter shows up in a real game', async ({ page }) => {
  need(1);
  test.setTimeout(200_000);
  await page.setViewportSize({ width: 480, height: 320 });
  const errors = await open(page); // no test mode: this is the game as people play it
  await page.locator('#play').click();
  let left = true;
  await expect(async () => {
    if (await page.locator('#again').isVisible()) await page.locator('#again').click();
    left = !left;
    await page.mouse.click(left ? 145 : 345, 110);
    expect(await page.locator('#read').isVisible()).toBe(true);
  }).toPass({ timeout: 180_000, intervals: [300] });
  await expect(page.locator('#read')).toHaveText(/She reads you\s+\d+%/);
  expect(errors).toEqual([]);
});

test('Job 4: a finished game goes on the board with a friendly name', async ({ page }) => {
  need(4);
  const errors = await open(page, { mode: 'rules' });
  await page.evaluate(installPlayer);
  await expect(page.locator('#today')).toBeHidden(); // nothing to show yet
  const { score } = await play(page);
  await expect(page.locator('#rank')).toContainText('1st today');
  const name = await page.locator('#name').textContent();
  await expect(async () => {
    await page.locator('#rename').click();
    expect(await page.locator('#name').textContent()).not.toBe(name);
  }).toPass();
  const renamed = await page.locator('#name').textContent();
  await page.reload();
  await page.waitForFunction(() => window.game);
  await expect(page.locator('#board li')).toHaveCount(1);
  await expect(page.locator('#board li')).toContainText(renamed);
  await expect(page.locator('#board li')).toContainText(score.toLocaleString('en-US'));
  expect(errors).toEqual([]);
});

test('Job 4: the booth resets itself when nobody is there', async ({ page }) => {
  need(4);
  await open(page, { mode: 'rules' });
  await page.evaluate(installPlayer);
  await play(page);
  expect(await seconds(page, 12)).toBe('over');
  await expect(page.locator('#idle')).toBeEmpty();
  expect(await seconds(page, 6)).toBe('over');
  await expect(page.locator('#idle')).toHaveText(/Back to the start in \d+/);
  await page.mouse.move(300, 300); // someone is still here
  await page.mouse.move(340, 320);
  expect(await seconds(page, 12)).toBe('over');
  expect(await seconds(page, 14)).toBe('title');
  await expect(page.locator('#title')).toBeVisible();
  await expect(page.locator('#over')).toBeHidden();
  await expect(page.locator('#board li')).toHaveCount(1);
});

test('Job 5: the crowd screen follows the game', async ({ page, context }) => {
  need(5);
  const screen = await context.newPage();
  const errors = await open(screen, { url: '/screen.html' });
  await expect(screen.locator('#games')).toHaveText('0');
  await open(page, { mode: 'rules' });
  await page.evaluate(installPlayer);
  await page.evaluate(() => (window.seed(5), window.playGame({ stopAfter: 5 })));
  await expect(screen.locator('#live')).toContainText('round');
  const { score } = await play(page);
  await expect(screen.locator('#games')).toHaveText('1');
  await expect(screen.locator('#today li')).toHaveCount(1);
  await expect(screen.locator('#today li')).toContainText(score.toLocaleString('en-US'));
  await expect(screen.locator('#scored')).toHaveText(/^\d+%$/);
  await expect(screen.locator('#hardest')).toHaveText('Not enough shots yet');
  await expect(screen.locator('#live')).toHaveText('Step up and play');
  const painted = await screen.evaluate(() => {
    const c = document.querySelector('#map');
    return c
      .getContext('2d')
      .getImageData(0, 0, c.width, c.height)
      .data.some((v, i) => i % 4 === 3 && v > 0);
  });
  expect(painted).toBe(true);
  expect(errors).toEqual([]);
});

test('Job 6: staff can run the day', async ({ page }) => {
  need(6);
  const errors = await open(page, { mode: 'rules' });
  await page.evaluate(installPlayer);
  await play(page, 5);
  await page.keyboard.press('Control+Shift+KeyO');
  await expect(page.locator('#staff')).toBeHidden(); // only from the start screen
  await play(page, 6);
  await page.reload();
  await page.waitForFunction(() => window.game);
  await page.keyboard.press('Control+Shift+KeyO');
  const staff = page.locator('#staff');
  await expect(staff).toBeVisible();
  await expect(staff.getByRole('button', { name: 'Remove' })).toHaveCount(2);
  await staff.getByRole('button', { name: 'Remove' }).first().click();
  await expect(staff.getByRole('button', { name: 'Remove' })).toHaveCount(1);
  await staff.getByLabel('Volume').fill('0.3');
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    staff.getByRole('button', { name: 'Download CSV' }).click(),
  ]);
  expect(
    readFileSync(await file.path(), 'utf8')
      .trim()
      .split(/\r?\n/),
  ).toHaveLength(2);
  await staff.getByRole('button', { name: 'New day' }).click();
  await staff.getByRole('button', { name: 'Cancel' }).click();
  await expect(staff.getByRole('button', { name: 'Remove' })).toHaveCount(1);
  await staff.getByRole('button', { name: 'New day' }).click();
  await staff.getByRole('button', { name: 'Yes, clear' }).click();
  await expect(staff.getByRole('button', { name: 'Remove' })).toHaveCount(0);
  await expect(staff.getByRole('button', { name: 'Open crowd screen' })).toBeVisible();
  await expect(staff.getByRole('button', { name: 'Full screen' })).toBeVisible();
  await staff.getByRole('button', { name: 'Close' }).click();
  await expect(staff).toBeHidden();
  await expect(page.locator('#today')).toBeHidden();
  await page.reload();
  await page.waitForFunction(() => window.game);
  await page.keyboard.press('Control+Shift+KeyO');
  await expect(staff.getByLabel('Volume')).toHaveValue('0.3');
  expect(errors).toEqual([]);
});

test('Job 7: plays without internet after the first visit', async ({ page, context }) => {
  need(7);
  await open(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  await page.waitForTimeout(500);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#hud')).toBeVisible();
  const fonts = await page.evaluate(() => document.fonts.load('700 50px Fredoka').then((f) => f.length));
  expect(fonts).toBeGreaterThan(0);
  await page.goto('/screen.html');
  await expect(page.locator('#games')).toHaveText('0');
  const outside = readFileSync('dist/index.html', 'utf8') + readFileSync('dist/screen.html', 'utf8');
  expect(outside).not.toMatch(/(?:src|href)="https?:/);
  await context.setOffline(false);
});
