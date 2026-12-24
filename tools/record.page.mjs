import { writeFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { installPlayer, open } from '../tests/browser/help.mjs';

const players = [
  { eyes: 0.1, fakes: 0, settle: 0.5, slip: 0.14 },
  { eyes: 0.8, fakes: 0.2, settle: 0.3, slip: 0.1 },
  { eyes: 0.9, fakes: 0.9, settle: 0.15, slip: 0 },
];

test('record', async ({ page }) => {
  await open(page, { mode: 'rules' });
  await page.evaluate(installPlayer);
  const games = Array.from({ length: 60 }, (_, i) => ({ seed: 1000 + i * 37, player: players[i % 3] }));
  const out = await page.evaluate(
    (list) =>
      list.map(({ seed, player }) => {
        window.seed(seed);
        const S = window.playGame(player);
        return { seed, player, score: S.score, goals: S.goals, shots: S.shots, round: S.round, won: S.won };
      }),
    games,
  );
  writeFileSync(
    'tests/answers/replays.json',
    '[\n' + out.map((g) => '  ' + JSON.stringify(g)).join(',\n') + '\n]\n',
  );
});
