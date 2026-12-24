# Job 3: tidy the code, part 2

Read `AGENTS.md`, then section 4 of `SPEC.md`, and all of `src/game.js`.

Move the parts marked **3** in the table, so that no file in `src` is longer than 500 lines.

## Steps

Do one file at a time, in this order. After each one, run `npm run check 2`, and go on only when it passes.

1. `src/stage.js`
2. `src/octavia.js`
3. `src/props.js`
4. `src/hud.js`, with a function `showReport(...)` that fills in the report card, so `over` stays short
5. `src/play.js`

Then look through `src/game.js`. It should hold only the mouse, touch, keys, buttons, `step`, the frame loop and the test hooks.

## Watch out for

- Move the code as it is. Do not rewrite, shorten or rename it.
- A file may import only from files above it in the table. If you need something from below, it is in the wrong file or should be passed in.
- `window.game` must still offer everything section 1 lists.

## Done when

1. `npm run format`, then `npm run check 3` prints `JOB 3: ALL CHECKS PASSED.` If a check fails, fix the code, not the check, and run it again.
2. You have added a row to the log in `WORKFLOW.md` with today's date, "Job 3", the tool and model you are, and one sentence on what you did. Leave the "What I changed" column empty.
3. You end with three short lines: what now works, how to see it in the game, and anything you noticed but did not change.

Do not commit.
