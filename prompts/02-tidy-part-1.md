# Job 2: tidy the code, part 1

Read `AGENTS.md`, then section 4 of `SPEC.md`, and all of `src/game.js`.

`src/game.js` holds almost the whole game in one long file. In this job, move only the parts marked **2** in the table: `base.js`, `state.js` and `sound.js`. Job 3 does the rest.

## Steps

Do one file at a time. After each one, run `npm run check 1`, and go on only when it passes.

1. `src/base.js`: the small helpers, the colors, `lite` and `calm`.
2. `src/state.js`: `S`, `LAG` and the new `fx` object. Replace every use of `cheer`, `ripple`, `camZ`, `mute` and `best` with `fx.cheer` and so on.
3. `src/sound.js`: everything under the "sound" heading, and the music.

## Watch out for

- Move the code as it is. Do not rewrite, shorten or rename it.
- Remove what you moved from `src/game.js`, so nothing exists twice.
- The sound button in `src/game.js` changes the volume directly. Export what it needs from `sound.js`.

## Done when

1. `npm run format`, then `npm run check 2` prints `JOB 2: ALL CHECKS PASSED.` If a check fails, fix the code, not the check, and run it again.
2. You have added a row to the log in `WORKFLOW.md` with today's date, "Job 2", the tool and model you are, and one sentence on what you did. Leave the "What I changed" column empty.
3. You end with three short lines: what now works, how to see it in the game, and anything you noticed but did not change.

Do not commit.
