# Job 1c: put the display where people look

Read `AGENTS.md`, then sections 1, 2 and 3.5 of `SPEC.md`. Section 3.5 is new. Look at `docs/display-wide.png` and `docs/display-phone.png`.

The author played job 1b and said two things:

1. He still did not see the meter.
2. Looking at the top left corner for the hearts and stars takes too much effort. Everything should be close to where he is already looking: the goal.

## Steps

1. **Find out why the meter did not show.** Play the game normally with `npm run dev`, or run the check "the meter shows up in a real game", before you change anything. Say what you found. It is fine if the answer is that it does show.
2. Rebuild the display as section 3.5 describes: `#hud` above the crossbar, `#under` below the goal line.
3. Add the ring around the aim that shows the time left.
4. Move the round titles to the middle of the goal.

## Watch out for

- Remove the old corner layout completely, in `index.html`, `src/style.css` and `src/game.js`.
- Do not add or move any call to `rnd()` or `Math.random()` that happens during a game.
- Do not change the report card, the tips or the rules.

## Done when

1. `npm run format`, then `npm run check 1` prints `JOB 1: ALL CHECKS PASSED.` If a check fails, fix the code, not the check, and run it again.
2. You have added a row to the log in `WORKFLOW.md` with today's date, "Job 1c", the tool and model you are, and one sentence on what you did. Leave the "What I changed" column empty.
3. You end with three short lines: why the meter did not show, what now works, and anything you noticed but did not change.

Do not commit.
