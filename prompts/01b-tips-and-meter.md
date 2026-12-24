# Job 1b: better tips and a meter you can see

Read `AGENTS.md`, then section 3 of `SPEC.md`. Sections 3.2, 3.3 and 3.5 have changed since job 1. Look at `docs/meter.png` and `docs/meter-phone.png`.

The author played job 1. He noticed the first two problems, and the third showed up in the numbers of his game:

1. The tip was "Watch her eyes just before you shoot." after every game.
2. The meter was so small and far from the goal that he never noticed it.
3. After 20 goals, "Closest call" said 110 cm, which looks far too big.

## Steps

1. **Closest call.** Find out how `gap` is worked out in `shoot`, and compare it with the table in 3.2. The new check "the recorded numbers are right" works every number out separately and names the first ones that differ. Fix what it finds. If nothing is wrong, say so.
2. **Tips.** Change the `tip` part of `report` in `src/stats.js` to the new rules in 3.3. `tests/answers/report.json` has 111 new worked examples.
3. **Meter.** Rebuild it as section 3.5 describes, and remove the old one completely.

## Watch out for

- Do not add or move any call to `rnd()` or `Math.random()` that happens during a game.
- Do not change the report card, the player types or anything else.

## Done when

1. `npm run format`, then `npm run check 1` prints `JOB 1: ALL CHECKS PASSED.` If a check fails, fix the code, not the check, and run it again.
2. You have added a row to the log in `WORKFLOW.md` with today's date, "Job 1b", the tool and model you are, and one sentence on what you did. Leave the "What I changed" column empty.
3. You end with three short lines: what was wrong with "Closest call", what now works, and anything you noticed but did not change.

Do not commit.
