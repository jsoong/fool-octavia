import { describe, expect, test } from 'vitest';
import { need } from './job.mjs';

describe.skipIf(!need(8))('Job 8: stays smooth', async () => {
  const { createQuality } = need(8) ? await import('../../src/quality.js') : {};
  const run = (frames) => {
    const seen = [];
    const q = createQuality((level) => seen.push(level));
    frames.forEach((ms) => q.frame(ms));
    return seen;
  };

  test('leaves a smooth computer alone', () => expect(run(Array(2000).fill(16.7))).toEqual([]));
  test('steps down on a slow one, at most twice', () => expect(run(Array(2000).fill(40))).toEqual([1, 2]));
  test('ignores single hiccups and hidden tabs', () =>
    expect(
      run(Array.from({ length: 2000 }, (_, i) => (i % 90 === 5 ? 120 : i % 200 === 7 ? 4000 : 16.7))),
    ).toEqual([]));
  test('reacts within 100 slow frames', () => expect(run(Array(100).fill(40))).toEqual([1]));
});
