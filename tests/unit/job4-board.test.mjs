import { describe, expect, test } from 'vitest';
import { memory, need, seeded } from './job.mjs';

const game = (score, more = {}) => ({
  name: 'Bold Crab',
  score,
  goals: 2,
  shots: 4,
  round: 2,
  won: false,
  read: 60,
  log: [],
  ...more,
});

describe.skipIf(!need(4))('Job 4: leaderboard', async () => {
  const { createStore } = need(4) ? await import('../../src/store.js') : {};
  const { randomName } = need(4) ? await import('../../src/names.js') : {};

  test('puts the best score first, and the earlier game first in a tie', () => {
    const store = createStore(memory());
    const a = store.add(game(100)),
      b = store.add(game(300)),
      c = store.add(game(300));
    expect([a.rank, b.rank, c.rank]).toEqual([1, 1, 2]);
    expect(store.top(2).map((g) => g.id)).toEqual([b.id, c.id]);
    expect(store.rank(a.id)).toBe(3);
  });

  test('keeps scores after a restart, and starts clean if the saved data is broken', () => {
    const saved = memory();
    const { id } = createStore(saved).add(game(100));
    expect(
      createStore(saved)
        .top(5)
        .map((g) => g.id),
    ).toEqual([id]);
    for (const k of Object.keys(saved.data)) saved.data[k] = '{"games":';
    expect(createStore(saved).top(5)).toEqual([]);
    for (const k of Object.keys(saved.data)) saved.data[k] = '{"games":5}';
    const store = createStore(saved);
    store.add(game(7));
    expect(store.top(5).map((g) => g.score)).toEqual([7]);
  });

  test('keeps working when the browser refuses to save', () => {
    const no = () => {
      throw new Error('full');
    };
    const store = createStore({ getItem: no, setItem: no, removeItem: no });
    store.add(game(50));
    expect(store.top(5).map((g) => g.score)).toEqual([50]);
  });

  test('renames, removes and starts a new day', () => {
    const store = createStore(memory());
    const a = store.add(game(100)),
      b = store.add(game(200));
    store.rename(a.id, 'Zippy Squid');
    expect(store.top(5).map((g) => g.name)).toEqual(['Bold Crab', 'Zippy Squid']);
    store.remove(b.id);
    expect(store.rank(a.id)).toBe(1);
    expect(store.crowd().games).toBe(2); // removing a name does not rewrite the crowd stats
    store.newDay();
    expect([store.top(5), store.crowd().games]).toEqual([[], 0]);
  });

  test('adds every shot to the crowd map, without late or wide ones', () => {
    const store = createStore(memory());
    const log = [
      { kind: 'goal', x: -3.9, y: 0.1 },
      { kind: 'save', x: -3.9, y: 0.1 },
      { kind: 'miss', x: 5, y: 1 },
      { kind: 'late', x: 0, y: 1 },
    ];
    store.add(game(1, { log, read: 40 }));
    store.add(game(2, { won: true, read: null }));
    const c = store.crowd();
    expect({ ...c, grid: 0 }).toEqual({ games: 2, shots: 3, goals: 1, won: 1, read: 40, grid: 0 });
    expect([c.grid.shots.length, c.grid.shots[0], c.grid.goals[0]]).toEqual([250, 2, 1]);
    expect(c.grid.shots.reduce((x, y) => x + y)).toBe(2);
  });

  test('a busy day still fits in the browser', () => {
    const saved = memory();
    const store = createStore(saved, () => 1);
    for (let i = 0; i < 2100; i++) store.add(game(i));
    expect(store.top(1)[0].score).toBe(2099);
    expect(Object.values(saved.data).join('').length).toBeLessThan(1_000_000);
  });

  test('makes a spreadsheet file', () => {
    const store = createStore(memory(), () => Date.UTC(2027, 0, 9, 15));
    store.add(game(120, { won: true }));
    expect(store.csv().trim().split(/\r?\n/)).toEqual([
      'name,score,goals,shots,round,won,time',
      'Bold Crab,120,2,4,2,yes,2027-01-09T15:00:00.000Z',
    ]);
  });

  test('makes friendly names, and plenty of them', () => {
    const rand = seeded(3);
    const names = Array.from({ length: 5000 }, () => randomName(rand));
    for (const n of names) expect(n).toMatch(/^(?=.{5,16}$)[A-Z][a-z]+ [A-Z][a-z]+$/);
    expect(new Set(names).size).toBeGreaterThan(600);
  });
});
