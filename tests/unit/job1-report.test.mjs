import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { need } from './job.mjs';

const games = JSON.parse(readFileSync('tests/answers/report.json', 'utf8'));

describe.skipIf(!need(1))('Job 1: stats report', async () => {
  const { report, reading, PLACE } = need(1) ? await import('../../src/stats.js') : {};

  test('names the six parts of the goal', () => {
    const spots = [
      [-3, 0.5],
      [0, 1.6],
      [3, 1.61],
      [-1.35, 2],
      [1.36, 1],
    ];
    expect(spots.map(([x, y]) => PLACE({ x, y }))).toEqual([
      'low left',
      'low center',
      'high right',
      'high center',
      'low right',
    ]);
  });

  test.each(games.map((g, i) => [i + 1, g]))(
    'report %i matches the answer key',
    (_, { won, log, expect: want }) => {
      const got = report(log, won);
      expect(got.rows).toEqual(want.rows);
      expect(got.type).toEqual(want.type);
      expect(got.tip).toBe(want.tip);
      expect([got.read, got.streak, got.goals, got.shots]).toEqual([
        want.read,
        want.streak,
        want.goals,
        want.shots,
      ]);
      expect(reading(log, 6)).toBe(want.recent);
    },
  );

  test('does not change the shots it is given', () => {
    const log = structuredClone(games[3].log);
    report(log, false);
    expect(log).toEqual(games[3].log);
  });
});
