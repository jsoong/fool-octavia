import { test } from '@playwright/test';
import { installPlayer, open } from '../tests/browser/help.mjs';

const kinds = {
  'First try': { eyes: 0.15, fakes: 0, settle: 0.5, slip: 0.14 },
  'Quick clicker': { eyes: 0.15, fakes: 0, settle: 0.2, slip: 0.22 },
  'Watches her eyes': { eyes: 0.85, fakes: 0, settle: 0.3, slip: 0.14 },
  'Eyes and fakes': { eyes: 0.85, fakes: 0.75, settle: 0.16, slip: 0.16 },
  Expert: { eyes: 0.97, fakes: 0.9, settle: 0.13, slip: 0.1 },
};

test('how hard is it', async ({ page }) => {
  await open(page, { mode: 'rules' });
  await page.evaluate(installPlayer);
  const rows = [];
  for (const [name, player] of Object.entries(kinds)) {
    const games = await page.evaluate(
      (p) =>
        Array.from({ length: 50 }, () => {
          const from = window.game.S.t;
          const S = window.playGame(p);
          return { seconds: S.t - from, goals: S.goals, round: S.round, won: S.won };
        }),
      player,
    );
    const mid = (key) => Math.round(games.map((g) => g[key]).sort((a, b) => a - b)[25]);
    const won = `${games.filter((g) => g.won).length * 2}%`;
    rows.push({
      Player: name,
      'Typical seconds': mid('seconds'),
      Goals: mid('goals'),
      Round: mid('round'),
      Won: won,
    });
  }
  console.table(rows);
});
