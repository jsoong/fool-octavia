# Working on Fool Octavia

A 3D penalty shootout for event booths, made with Three.js and plain JavaScript modules. `SPEC.md` says how everything works. `prompts/` holds one job per file.

## Every job

1. Read the job file and the parts of `SPEC.md` it names before you change anything.
2. Do only that job. If you notice something else, write it at the end of your answer instead of fixing it.
3. Run `npm run format`, then `npm run check <job number>`. The job is done only when it prints `ALL CHECKS PASSED`.
4. Add one row to the table in `WORKFLOW.md`. Leave the "What I changed" column empty; the author fills it in.
5. Do not commit, push, or create branches. The author reviews the changes and commits.

## Never

- Never change anything in `tests/` or `tools/`, or the two config files in the main folder. The one exception is `tools/offline.mjs`, in job 7. If a check looks wrong, stop and say why.
- Never change `prototype/`, `music/` or `public/sound/`. They are finished.
- Never change how the game plays: scores, timing, the odds, or the order of the calls to `Math.random()` and `rnd()` during a game. The replay check will catch it.
- Never add a package, a web font, a tracker, or anything loaded from the internet while the game runs.
- Never use names, characters, logos or art from Cloud9, JetBrains, Riot Games or any other game.
- Never collect real names, emails or anything else about players.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the game at http://localhost:5173 |
| `npm run format` | Formats the code |
| `npm run check 1` | Runs everything job 1 has to pass (0 to 9, and 2b) |
| `npm run bots` | Plays 250 games and prints how hard the game is |

## Code style

- Small functions, clear names, one statement per line. Prettier decides the layout.
- A short comment where the reason is not obvious. No comments that repeat the code.
- Put anything that can work without drawing into its own file, so it can be tested alone.
- Build page elements with `textContent` and `createElement`, never by joining strings into `innerHTML`, apart from the fixed icons.
- Wrap every use of `localStorage` in `try`/`catch`. The game has to keep working when saving fails.
