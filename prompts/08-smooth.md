# Job 8: smooth

Read `AGENTS.md`, then sections 1 and 9 of `SPEC.md`. If the author has put profiler notes or screenshots in `docs/evidence/`, read those too. They say what is really slow on the author's laptop.

Make the game run smoothly on a normal laptop without a graphics card.

## Steps

1. `src/quality.js`, and connect it to the frame loop.
2. Prepare the shaders before the first game.
3. Fix what the profiler notes show. If there are none, look for objects created on every frame in `step`, the tentacles and the crowd, and reuse them instead.

## Watch out for

- The game must look the same at the highest level.
- Do not change the order of random numbers during a game.

## Done when

1. `npm run format`, then `npm run check 8` prints `JOB 8: ALL CHECKS PASSED.` If a check fails, fix the code, not the check, and run it again.
2. You have added a row to the log in `WORKFLOW.md` with today's date, "Job 8", the tool and model you are, and one sentence on what you did. Leave the "What I changed" column empty.
3. You end with three short lines: what now works, how to see it in the game, and anything you noticed but did not change.

Do not commit.
