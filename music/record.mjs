// Plays every sound once with instruments.js and saves it as an mp3. Needs ffmpeg, and takes about ten minutes.
// node music/record.mjs <folder> [only names that match this]   for example: node music/record.mjs new-sounds ^goal
import { chromium } from '@playwright/test';
import http from 'node:http';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = process.argv[2],
  ONLY = process.argv[3] && new RegExp(process.argv[3]),
  PORT = 4500 + (process.pid % 400);
fs.mkdirSync(OUT, { recursive: true });
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'octavia-'));
const srv = http
  .createServer((q, r) => {
    const p = path.join(path.dirname(fileURLToPath(import.meta.url)), q.url);
    r.writeHead(200, { 'content-type': q.url.endsWith('.js') ? 'text/javascript' : 'text/html' });
    r.end(q.url !== '/' && fs.existsSync(p) ? fs.readFileSync(p) : '<p>');
  })
  .listen(PORT);
const b = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome' }),
  p = await b.newPage();
p.on('pageerror', (e) => console.log(e.message));
await p.goto(`http://localhost:${PORT}/`);
await p.evaluate(() => {
  window.pack = (buf, from, to) => {
    const n = buf.numberOfChannels,
      a = Math.floor(from * buf.sampleRate),
      z = Math.floor(to * buf.sampleRate),
      o = new Int16Array((z - a) * n);
    let pk = 0;
    for (let c = 0; c < n; c++) {
      const d = buf.getChannelData(c);
      for (let i = a; i < z; i++) {
        pk = Math.max(pk, Math.abs(d[i]));
        o[(i - a) * n + c] = Math.round(Math.max(-1, Math.min(1, d[i])) * 32767);
      }
    }
    const u = new Uint8Array(o.buffer);
    let t = '';
    for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768));
    return { n, pk, data: btoa(t) };
  };
});
const save = (name, r, kbps) => {
  const d = Buffer.from(r.data, 'base64'),
    h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + d.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(r.n, 22);
  h.writeUInt32LE(44100, 24);
  h.writeUInt32LE(88200 * r.n, 28);
  h.writeUInt16LE(2 * r.n, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(d.length, 40);
  fs.writeFileSync(`${TMP}/${name}.wav`, Buffer.concat([h, d]));
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-i',
    `${TMP}/${name}.wav`,
    '-b:a',
    kbps + 'k',
    '-map_metadata',
    '-1',
    `${OUT}/${name}.mp3`,
  ]);
  return `${name} ${r.pk.toFixed(2)}`;
};
const FX = {
  kick: [4, 0.9],
  goal: [10, 2.9],
  save: [3, 1.9],
  miss: [2, 1.9],
  late: [1, 1.9],
  fake: [2, 1.1],
  star: [1, 1.6],
  tick: [5, 0.3],
  glove: [2, 1.1],
  beat: [1, 1],
  ink: [2, 1.2],
  burst: [2, 0.8],
  power: [1, 1.9],
  round: [1, 2.3],
  rise: [1, 5.1],
  heart: [1, 1.9],
  over: [1, 2.9],
  win: [1, 5.6],
  press: [1, 0.3],
};
const log = [];
for (const [f, [many, secs]] of Object.entries(FX))
  for (let i = 0; i < many && (!ONLY || ONLY.test(f)); i++) {
    const r = await p.evaluate(
      async ([f, i, secs]) => {
        const { createSound } = await import('/instruments.js'),
          mono = ['kick', 'tick', 'press', 'beat', 'burst'].includes(f),
          c = new OfflineAudioContext(mono ? 1 : 2, 44100 * secs, 44100),
          s = createSound(c, { start: 7 + i * 1013 });
        s.sfx[f](0.004, f === 'tick' ? i / 4 : i);
        return window.pack(await c.startRendering(), 0, secs);
      },
      [f, i, secs],
    );
    log.push(save(many > 1 ? `${f}-${i}` : f, r, r.n === 1 ? 96 : 144));
  }
const { TEMPO, LAYERS, LOUD } = await import('./score.js');
for (const [layer, bars] of Object.entries(LAYERS)) {
  if (ONLY && !ONLY.test('music-' + layer)) continue;
  const L = (bars * 4 * 60) / TEMPO,
    r = await p.evaluate(
      async ([layer, L, loud, bars, TEMPO]) => {
        const { createSound } = await import('/instruments.js'),
          mono = ['bass', 'roll', 'beat', 'shake', 'hook'].includes(layer),
          before = (Math.min(bars, 2) * 240) / TEMPO,
          c = new OfflineAudioContext(mono ? 1 : 2, Math.ceil(44100 * (before + L + 0.8)), 44100),
          s = createSound(c, { raw: loud }),
          n = bars * 16,
          from = Math.min(bars, 2) * 16;
        for (let i = 0; i < from + n + 8; i++) s.step((i - from + n) % n, layer, i * s.stepLength + 0.001);
        return window.pack(await c.startRendering(), before - 0.4, before + L + 0.4);
      },
      [layer, L, LOUD[layer] ?? 1, bars, TEMPO],
    );
  log.push(save('music-' + layer, r, r.n === 1 ? 80 : 128));
}
if (!ONLY || ONLY.test('crowd')) {
  const r = await p.evaluate(async () => {
    const { createSound } = await import('/instruments.js'),
      c = new OfflineAudioContext(2, 44100 * 14, 44100),
      s = createSound(c, { raw: 1 });
    s.murmur(1, 0);
    const b = await c.startRendering(),
      n = 44100 * 8,
      x = 44100 * 2,
      o = new AudioBuffer({ numberOfChannels: 2, length: n + 44100, sampleRate: 44100 });
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch),
        w = o.getChannelData(ch),
        at = (i) => {
          const k = ((i % n) + n) % n;
          return k < x ? d[x + k] * (k / x) ** 0.5 + d[x + n + k] * (1 - k / x) ** 0.5 : d[x + k];
        };
      for (let i = 0; i < w.length; i++) w[i] = at(i - 22050);
    }
    return window.pack(o, 0, 9);
  });
  log.push(save('crowd', r, 112));
}
console.log(log.join(' | '));
await b.close();
srv.close();
