import { describe, expect, test } from 'vitest';
import { cellAt } from '../../src/brain.js';
import { need } from './job.mjs';

const crowd = (kicks, more = {}) => {
  const grid = { shots: Array(250).fill(0), goals: Array(250).fill(0) };
  for (const [x, y, shots, goals] of kicks) {
    grid.shots[cellAt(x, y)] += shots;
    grid.goals[cellAt(x, y)] += goals;
  }
  return { games: 9, shots: 40, goals: 26, won: 1, read: 61, grid, ...more };
};

describe.skipIf(!need(5))('Job 5: crowd stats', async () => {
  const { summary } = need(5) ? await import('../../src/crowd.js') : {};

  test('finds the hardest and easiest parts of the goal', () => {
    const s = summary(
      crowd([
        [-3, 0.5, 20, 5],
        [3, 2.5, 12, 9],
        [0, 2.8, 10, 8],
        [3, 0.5, 9, 0],
      ]),
    );
    expect(s).toEqual({
      games: 9,
      won: 1,
      read: 61,
      scored: 65,
      hardest: { place: 'low left', scored: 25 },
      easiest: { place: 'high center', scored: 80 },
    }); // low right has only 9 shots, so it does not count yet
  });

  test('says nothing when there is too little to go on', () => {
    expect(summary(crowd([[-3, 0.5, 20, 5]]))).toMatchObject({ hardest: null, easiest: null });
    expect(summary(crowd([], { games: 0, shots: 0, goals: 0, won: 0, read: null }))).toEqual({
      games: 0,
      won: 0,
      read: null,
      scored: null,
      hardest: null,
      easiest: null,
    });
  });
});
