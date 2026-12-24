import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { need } from './job.mjs';

const lines = (f) => readFileSync('src/' + f, 'utf8').split('\n').length;

describe('Jobs 2 and 3: tidy code', () => {
  test.skipIf(!need(2))('the basics and the sound have their own files', () => {
    const files = readdirSync('src');
    expect(files).toEqual(expect.arrayContaining(['base.js', 'state.js', 'sound.js']));
    expect(readFileSync('src/game.js', 'utf8')).not.toMatch(/createOscillator|createBiquadFilter/);
  });

  test.skipIf(!need(3))('no file is longer than 500 lines', () => {
    const files = readdirSync('src').filter((f) => f.endsWith('.js'));
    expect(files).toEqual(
      expect.arrayContaining(['stage.js', 'octavia.js', 'props.js', 'hud.js', 'play.js']),
    );
    expect(files.filter((f) => lines(f) > 500).map((f) => `${f}: ${lines(f)} lines`)).toEqual([]);
  });
});
