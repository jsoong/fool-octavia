import base from '../playwright.config.mjs';

// `npm run bots`: plays 250 games and prints how hard the game is. It never fails a job.
export default { ...base, testDir: '.', testMatch: 'bots.mjs', timeout: 300_000 };
