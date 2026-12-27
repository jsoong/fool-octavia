// npm run check <job number>: runs everything that has to pass before that job is done.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
process.chdir(root);
const LOCK = 'tools/locked.json';
const files = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => path.join(path.relative(root, path.resolve(f.parentPath)), f.name).replaceAll('\\', '/'));
const hash = (f) =>
  createHash('sha256').update(readFileSync(f, 'utf8').replaceAll('\r\n', '\n')).digest('hex').slice(0, 16);
const locked = () =>
  Object.fromEntries(
    [...files('tests'), ...files('tools'), 'playwright.config.mjs', 'vite.config.mjs']
      .filter((f) => f !== LOCK && f !== 'tools/offline.mjs' && !f.includes('test-results'))
      .sort()
      .map((f) => [f, hash(f)]),
  );

if (process.argv[2] === '--lock') {
  writeFileSync(LOCK, JSON.stringify(locked(), null, 2) + '\n');
  console.log('Locked the current checks.');
  process.exit(0);
}

// '2' is job 2. '2b' comes after it, so it counts as 2.5.
const name = String(process.argv[2] ?? '').toLowerCase();
const job = /^\db?$/.test(name) ? parseInt(name) + (name.endsWith('b') ? 0.5 : 0) : NaN;
if (Number.isNaN(job)) {
  console.log('Say which job to check, for example: npm run check 1   (0 checks the starter)');
  process.exit(1);
}

const node = (title, file, ...args) => ({
  title,
  run: () =>
    spawnSync(process.execPath, [file, ...args], {
      stdio: 'inherit',
      env: { ...process.env, JOB: String(job) },
    }).status === 0,
});
const pages = ['index.html', 'screen.html'].filter((f) => existsSync(f));
const steps = [
  {
    title: 'The checks themselves are untouched',
    run: () => {
      const want = JSON.parse(readFileSync(LOCK, 'utf8'));
      const now = locked();
      const changed = [...new Set([...Object.keys(want), ...Object.keys(now)])].filter(
        (f) => want[f] !== now[f],
      );
      if (changed.length)
        console.log(
          `Changed, added or missing: ${changed.join(', ')}\nPut these back with: git checkout -- tests tools playwright.config.mjs vite.config.mjs`,
        );
      return !changed.length;
    },
  },
  node(
    'The code is formatted (npm run format fixes this)',
    'node_modules/prettier/bin/prettier.cjs',
    '--check',
    '--log-level',
    'warn',
    'src',
    'tools/offline.mjs',
    ...pages,
  ),
  node('Rules, scores and stats are right', 'node_modules/vitest/vitest.mjs', 'run', '--reporter=dot'),
  node('It works in a real browser', 'node_modules/@playwright/test/cli.js', 'test'),
];

for (const { title, run } of steps) {
  console.log(`\n--- ${title}`);
  if (!run()) {
    console.log(`\nJOB ${name} IS NOT DONE. This failed: ${title}`);
    process.exit(1);
  }
}
console.log(`\nJOB ${name}: ALL CHECKS PASSED.`);
