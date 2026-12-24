# Job 5: crowd screen

Read `AGENTS.md`, then sections 1, 2, 5.2 and 6 of `SPEC.md`.

Build `screen.html`, the page for the TV beside the booth.

## Steps

1. `src/link.js`, and send the messages from the game.
2. `src/crowd.js`. It must not touch the page.
3. `screen.html` and `src/screen.js`, with its own style file `src/screen.css` that reuses the game's colors and font.
4. Try it with the game in one window and `http://localhost:5173/screen.html` in another. Play a game and watch the screen follow.

## Watch out for

- The goal map is the part people stop for. Give it the most space, a drawn goal frame and a short legend.
- It has to look good with 0 games, 1 game and 500 games. Long names and scores of 25,000 must not break the layout.
- The page must keep working for ten hours. Do not add listeners or timers again and again.

## Done when

1. `npm run format`, then `npm run check 5` prints `JOB 5: ALL CHECKS PASSED.` If a check fails, fix the code, not the check, and run it again.
2. You have added a row to the log in `WORKFLOW.md` with today's date, "Job 5", the tool and model you are, and one sentence on what you did. Leave the "What I changed" column empty.
3. You end with three short lines: what now works, how to see it in the game, and anything you noticed but did not change.

Do not commit.
