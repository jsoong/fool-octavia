# Job 2b: the finished show, and online

Read `AGENTS.md`, then sections 1 and 4b of `SPEC.md`, then `prototype/changes.diff`. Look things up in `prototype/game.js` when the diff is not clear.

The project still has the old sound and a quiet goal. Bring in the recorded sound and music, the goal celebration and the party after a win, and let GitHub put the game online.

## Steps

`src/sound.js`, `src/party.js`, `src/storm.js`, `src/show.css` and `public/sound` are finished and already here. The game does not start until you have done step 2.

1. In `index.html`, load `/src/show.css` after `/src/style.css`, and add `<div id="edge" aria-hidden="true"></div>` just before `<div id="hud"`. In `src/state.js`, add `dance: 0` to `S`.
2. In `src/game.js`, replace every use of `SFX`, `A` and `master` with the calls in table 4b.1. Search for `SFX` afterwards. Nothing should be left.
3. Create the party and the storm once, at the top level of the file, after the scene, crowd and head exist, and only when `lite` is false.
4. Build the goal (4b.2), then the win (4b.3), then the frame loop (4b.4). Add `frame: tick` to `window.game`.
5. Add `.github/workflows/pages.yml` (4b.5). Look up the current version of each official action instead of guessing.

After step 2, 3 and 4, run `npm run check 2`. It takes about two minutes.

## Watch out for

- `cheer`, `ripple`, `camZ`, `mute` and `best` are `fx.cheer`, `fx.ripple` and so on in this project.
- The order of the calls to `rnd()` during a game must stay the same. The six `burst(...)` calls after a win go away, which is fine because the game is over by then.
- `party` and `storm` are `null` in `rules` mode. Everything the rules use has to work without them.
- `let` and `const` at the top level must come before the first call that uses them, because `hud()` and `size()` run while the file loads.
- The old `aimClock` ring and the display stay as they are in the project. The prototype is older there.

## Done when

1. `npm run format`, then `npm run check 2b` prints `JOB 2b: ALL CHECKS PASSED.` If a check fails, fix the code, not the check, and run it again.
2. You have added a row to the log in `WORKFLOW.md` with today's date, "Job 2b", the tool and model you are, and one sentence on what you did. Leave the "What I changed" column empty.
3. You end with three short lines: what now works, how to see it in the game, and anything you noticed but did not change.

Do not commit.
