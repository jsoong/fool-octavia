# Job 4: leaderboard and booth flow

Read `AGENTS.md`, then sections 1, 2 and 5 of `SPEC.md`.

Build the leaderboard, the friendly names and the automatic reset.

## Steps

1. `src/names.js` (5.1).
2. `src/store.js` (5.2). It must not touch the page, so the checks can run it alone.
3. Save every finished game in `over`, and show the rank, the name and the "Change name" button on the report card (5.3).
4. Show the day's top 5 on the start card.
5. Add the automatic reset, counted inside `step`.
6. Remove the old personal best.

## Watch out for

- `randomName` must not use up random numbers during a game. Calling it in `over` is fine.
- Going back to the start screen has to clear the shot map and the glow from the goal.
- Look at the start card on a phone and at 1366 by 640. The Play button must be on screen without scrolling.

## Done when

1. `npm run format`, then `npm run check 4` prints `JOB 4: ALL CHECKS PASSED.` If a check fails, fix the code, not the check, and run it again.
2. You have added a row to the log in `WORKFLOW.md` with today's date, "Job 4", the tool and model you are, and one sentence on what you did. Leave the "What I changed" column empty.
3. You end with three short lines: what now works, how to see it in the game, and anything you noticed but did not change.

Do not commit.
