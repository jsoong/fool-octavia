# Job 1: stats report

Read `AGENTS.md`, then sections 1, 2 and 3 of `SPEC.md`. Look at the pictures `docs/report-wide.png`, `docs/report-phone.png` and `docs/meter.png`.

Build the stats report and the meter exactly as section 3 describes.

## Steps

1. In `src/brain.js`, add `cellAt` and `Brain.read` (3.1).
2. In `src/game.js`, record the extra details for each shot (3.2). The shot is logged in `shoot`. Whether it hit a star is only known in `land`.
3. Write `src/stats.js` (3.3). `tests/answers/report.json` holds 61 worked examples. Read a few before you start, and use the first one that fails to find a mistake.
4. Build the report card in `index.html`, `src/style.css` and `over` in `src/game.js` (3.4).
5. Add the meter to the display at the top left (3.5), filled in from `hud`.

## Watch out for

- Do not add or move any call to `rnd()` or `Math.random()` that happens during a game.
- `over` also runs in the `rules` test mode, so it must not need anything to be drawn.

## Done when

1. `npm run format`, then `npm run check 1` prints `JOB 1: ALL CHECKS PASSED.` If a check fails, fix the code, not the check, and run it again.
2. You have added a row to the log in `WORKFLOW.md` with today's date, "Job 1", the tool and model you are, and one sentence on what you did. Leave the "What I changed" column empty.
3. You end with three short lines: what now works, how to see it in the game, and anything you noticed but did not change.

Do not commit.
