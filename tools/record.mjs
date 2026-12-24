// Records the replays that prove the game still plays the same. Run it only after you change the rules on purpose.
import { spawnSync } from 'node:child_process';
import path from 'node:path';

process.chdir(path.resolve(import.meta.dirname, '..'));
const cli = 'node_modules/@playwright/test/cli.js';
const run = spawnSync(process.execPath, [cli, 'test', '--config', 'tools/record.config.mjs'], {
  stdio: 'inherit',
});
if (run.status === 0) console.log('New replays saved. Now run: node tools/check.mjs --lock');
process.exit(run.status ?? 1);
