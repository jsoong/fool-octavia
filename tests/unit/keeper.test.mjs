import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { Brain, clockFor, glovesFor, judge } from '../../src/brain.js';
import { need } from './job.mjs';

const games = JSON.parse(readFileSync('tests/answers/keeper.json', 'utf8'));

describe('Octavia thinks the way she did in the prototype', () => {
  test.each(games.map((steps, i) => [i + 1, steps]))('game %i', (_, steps) => {
    const brain = new Brain(() => 0);
    for (const { star, hover, gloves, shot, expect: want } of steps) {
      brain.think(star, hover);
      const got = brain.gloves(gloves);
      expect(got.length).toBe(want.gloves.length);
      got.forEach((g, i) => {
        expect(g.x).toBeCloseTo(want.gloves[i][0], 3);
        expect(g.y).toBeCloseTo(want.gloves[i][1], 3);
      });
      expect(judge(shot.x, shot.y, got).kind).toBe(want.result);
      if (need(1)) expect(brain.read(shot.x, shot.y), 'Brain.read').toBeCloseTo(want.read, 3);
      brain.learn(shot.x, shot.y);
    }
  });

  test('a new glove every 3 goals, and the clock gets shorter', () => {
    expect([0, 2, 3, 20, 21, 99].map(glovesFor)).toEqual([1, 1, 2, 7, 8, 8]);
    expect(clockFor(0)).toBe(3);
    expect(clockFor(1000)).toBe(1.25);
  });
});
