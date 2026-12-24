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

test('Job 1: the meter appears after three shots', async ({ page }) => {
  need(1);
  await open(page, { mode: 'step' });
  await page.evaluate(installPlayer);
  await page.evaluate(() => (window.seed(5), window.playGame({ stopAfter: 2 })));
  await expect(page.locator('#read')).toBeHidden();
  await page.evaluate(() => (window.seed(5), window.playGame({ stopAfter: 4 })));
  await expect(page.locator('#read')).toBeVisible();
  await expect(page.locator('#read')).toHaveText(/She reads you \d+%/);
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
