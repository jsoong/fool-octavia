import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { installPlayer, open } from './help.mjs';

test('the game starts, runs by itself and reacts to a click', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('#title')).toBeVisible();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#hud')).toBeVisible();
  // One shot, whatever happens to it, changes the score or the hearts. Slow computers get plenty of time.
  await expect(async () => {
    await page.mouse.click(360, 240);
    const score = await page.locator('#score').textContent();
    const hearts = await page.locator('#hearts').getAttribute('aria-label');
    expect(score !== '0' || hearts !== '3 hearts left').toBe(true);
  }).toPass({ timeout: 80_000, intervals: [400] });
  expect(errors).toEqual([]);
});

test('a mouse click away from her glove scores', async ({ page }) => {
  await open(page, { mode: 'step' });
  await page.locator('#play').click();
  const side = await page.evaluate(() => {
    const { S, step, render } = window.game;
    while (S.mode !== 'aim') step(1 / 60);
    for (let i = 0; i < 40; i++) step(1 / 60);
    render();
    return S.lead.x > 0 ? 'left' : 'right';
  });
  await page.mouse.move(600, 500);
  await page.mouse.click(side === 'left' ? 360 : 860, 240);
  const goals = await page.evaluate(() => {
    const { S, step } = window.game;
    for (let i = 0; i < 40; i++) step(1 / 60);
    return S.goals;
  });
  expect(goals).toBe(1);
  // The points may need a moment to arrive.
  await page.evaluate(() => {
    for (let i = 0; i < 90; i++) window.game.step(1 / 60);
  });
  await expect(page.locator('#score')).not.toHaveText('0');
});

test('a whole game ends with a result, and Play again works', async ({ page }) => {
  const errors = await open(page, { mode: 'rules' });
  await page.evaluate(installPlayer);
  const mode = await page.evaluate(() => (window.seed(5), window.playGame().mode));
  expect(mode).toBe('over');
  await expect(page.locator('#over')).toBeVisible();
  await page.locator('#again').click();
  await expect(page.locator('#over')).toBeHidden();
  expect(await page.evaluate(() => [window.game.S.lives, window.game.S.score])).toEqual([3, 0]);
  expect(errors).toEqual([]);
});

test('tidying the code has not changed how the game plays', async ({ page }) => {
  const want = JSON.parse(readFileSync('tests/answers/replays.json', 'utf8'));
  await open(page, { mode: 'rules' });
  await page.evaluate(installPlayer);
  const got = await page.evaluate(
    (games) =>
      games.map(({ seed, player }) => {
        window.seed(seed);
        const S = window.playGame(player);
        return { seed, player, score: S.score, goals: S.goals, shots: S.shots, round: S.round, won: S.won };
      }),
    want.map(({ seed, player }) => ({ seed, player })),
  );
  expect(got).toEqual(want);
});

test('everything fits on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await open(page, { mode: 'step' });
  await page.evaluate(() => {
    const { start, step, S, wear, render } = window.game;
    start();
    S.round = 8;
    wear();
    for (let i = 0; i < 100; i++) step(1 / 60);
    render();
  });
  for (const id of ['hearts', 'gloves', 'next', 'mute']) {
    const box = await page.locator('#' + id).boundingBox();
    expect(box.x, id).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, id).toBeLessThanOrEqual(390);
  }
});
