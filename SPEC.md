# Fool Octavia: specification

Built so far: sections 1 to 4b. Sections 5 to 9, and job 3 in section 4, are planned for after the contest.

## 1. The game as it is now

Do not change anything in this section unless a job says so.

- The player clicks anywhere in the goal to shoot. On touch, hold to aim and let go to shoot.
- Octavia starts with 1 glove and gets another every 3 goals, up to 8. Each new glove starts a new round.
- The player has 3 hearts. A save, a wide shot or running out of time costs one. Three stars win one back.
- In round 1 her eyes show where her first glove will go. From round 2 she also sees where the player was aiming 0.3 seconds before the click, so a late flick fools her. From round 4 her eyes lie about 3 times in 10.
- Round 3 adds ink, 5 a moving goal, 6 darkness, 7 a mix. Round 8 needs 4 goals to win.
- Between rounds the player shoots one of three balloons to pick a power.
- A game is meant to last 30 seconds for a beginner and 1 to 2 minutes for a good player. It must stay under 3 minutes.

**Units.** The goal is 8 wide and 3.2 high. `x` runs from -4 to 4, `y` from 0 to 3.2. She covers a grid of 25 by 10 cells.

**State.** One object, `S`, holds the game. `S.mode` is one of `title`, `ready`, `aim`, `fly`, `after`, `pick`, `pickfly`, `picked`, `over`. `step(seconds)` moves everything forward.

### Test hooks

The checks set `window.testMode` before the page loads. In that case the game does not start its own loop. It puts its parts on `window.game` instead: `S, step, frame, shoot, start, ready, pick, enter, wear, point, land, over, render, info, arms, aim, loons, inks`. With `testMode` set to `rules` it also skips all drawing and sound. Keep both working in every job.

## 2. Look and words

- Colors: plum `#3b1537`, cream `#fff1d6`, gold `#ffc233`, coral `#ff6f59`, glove blue `#7fb0ff`, warning red `#ff6b6b`. Font: Fredoka.
- Cards are plum with cream text and rounded corners. One gold button per card.
- Short, plain, friendly sentences. No exclamation marks except on goals and wins.
- Everything must work with a mouse and with touch, fit a 390 by 780 phone, and be readable from two meters on a 1080p screen. Text at least 14 px on a desktop and 13 px on a phone.
- Respect "reduce motion": no new animation when it is on.
- Buttons are real `<button>` elements with clear names.

## 3. Job 1: stats report

### 3.1 How well she reads you

Add to `src/brain.js`:

- `export const cellAt = (x, y)`: the index of the grid cell at that point, kept inside the grid. `learn` already does this sum; make it use `cellAt`.
- `Brain.read(x, y)`: call it after `think()` and before `learn()`. With `v` as the chance she gave that cell, return the sum of every cell's chance that is lower than `v`, plus half of every chance equal to `v`. The result is between 0 and 1. About 0.5 is a fair guess. Higher means the player did what she expected.

### 3.2 What to record for each shot

`S.log` already holds `{ x, y, kind }` for every shot. Add these when the shot is taken:

| Field | Meaning |
|---|---|
| `by` | For a save: which glove, or -1 for her body |
| `used` | Seconds from the start of the turn to the shot (`S.max - S.clock`) |
| `read` | `Brain.read` for this shot, using the same clamped position that `learn` gets |
| `fake` | `S.shot.fake`, which the game already works out |
| `told` | `null` when she could not see the aim. Otherwise `true` if the aim she saw was less than 0.8 from the shot, else `false` |
| `gap` | With one ball and no cannonball: distance from the shot to the nearest glove, minus `REACH` times the glove size in use. Otherwise `null`. Use **all** the gloves she dives with for this shot, which is `S.gloves` after it has been set for this shot. Not only the first one, and not the ones from the shot before |
| `star` | `true` once the shot has hit a star |

A turn that ran out of time stays as it is, with `kind: 'late'` and none of these.

### 3.3 `src/stats.js`

No drawing and no page access. Three exports:

- `PLACE({ x, y })`: `high` if `y > 1.6`, else `low`; then `left` if `x < -1.35`, `right` if `x > 1.35`, else `center`. Example: `low left`.
- `reading(log, last)`: average `read` of the last `last` shots that have one (all of them if `last` is left out), times 100, rounded. `null` if there are none.
- `report(log, won)`: returns `{ type: [name, reason], tip, read, streak, goals, shots, rows }`. `shots` is `log.length`. `streak` is the longest run of goals. It must not change `log`.

In the rules below, **n** is the number of shots that were not late. A share means divided by n. Counts are written `once`, `twice`, then `3 times`.

**`rows`**, in this order:

| Name | Value |
|---|---|
| Shots scored | `8 of 12` (goals of all shots, late ones included) |
| Best streak | `4` |
| She read you | `58%`, or `Not yet` |
| Fakes that worked | `7 of 9` (fakes that scored, of all fakes), or `None tried` |
| Average shot | `1.0 s` (average `used`, one decimal), or `None` when n is 0 |
| Closest call | Smallest `gap` among goals, times 91, rounded, at least 1: `43 cm`. `None` if there is none |

**`type`**. If won: `Octopus Tamer`, "You beat all eight gloves." Otherwise, if n is under 5: `Warming Up`, "A few more shots and she will work you out." Otherwise work out a strength for each row below. The strongest wins, and the earlier row wins a tie. If none reaches 1: `The Improviser`, "No single habit gives you away."

| Type | Strength | Reason |
|---|---|---|
| Creature of Habit | share of the most used place, divided by 0.38 | You went low left 5 times in 12 shots. |
| The Unreadable | (100 - read) divided by 48 | She could hardly guess where you were going. |
| The Trickster | share of fakes that scored, divided by 0.62 | 8 of your fakes fooled her. |
| Quick Draw | 0.85 divided by the average `used` | You took 0.7 seconds a shot. |
| Star Chaser | share of shots that hit a star, divided by 0.16 | You hit 3 of her stars. |
| Corner Hunter | share of corner shots, divided by 0.6 | 9 of your 12 shots went for the corners. |

A corner shot has `x` further than 2.3 from the middle, and `y` under 1.05 or over 2.05. For the most used place, the place that was shot at first wins a tie.

**`tip`**. One sentence, picked like this:

**First**, two tips that always win when they fit. Use the first one that does:

1. Late 2 or more times: "The clock beat you 3 times. Any shot is better than none."
2. `told` is not `null` for at least 4 shots, and `true` for 60% of those or more: "Your aim gave away 6 shots. Point somewhere else, then flick."

**Otherwise**, make a list of every line below that fits, in this order. Use line number `log.length % list.length`, counting from 0. This makes the tips take turns from game to game.

1. The type is Creature of Habit: "Try the opposite side and she has to start over."
2. The type is not Creature of Habit, and the most used place has a share of at least 0.36 and at least 4 shots: "You went low left 4 times. She noticed."
3. 2 or more shots missed the goal: "2 shots missed the goal. Aim just inside the post."
4. 2 or more saves with her body: "2 shots went straight at her. Go around."
5. Among the places where she made 2 or more saves, take the one where she saved the biggest share of shots (the place shot at first wins a tie). If that share is at least 0.4: "She stopped 3 of your 4 shots low left."
6. The best streak is 10 or more, and something ended it. Look at the turn right after the first streak of that length. If it was a save: "She ended your run of 18 goals low left." with the place of that shot. If it missed the goal: "A wide shot ended your run of 18 goals." If it was late: "The clock ended your run of 18 goals."
7. 2 or more fakes, all of them scored, and they are less than half of n: "All 3 of your fakes worked. Use more of them."
8. Fewer than 2 fakes, and n is at least 6: "You hardly faked. Hover over one corner, then shoot at another."
9. n is at least 10, and one of these places was never used. Name the first: high left, high right, low left, low right, high center. "You never shot high left. She never had to guard it."
10. Let **h** be half of n, rounded down. Sort the shots by `used`, keeping their order in a tie. If h is at least 5, and the slowest h have at least h times 0.25 more goals than the quickest h: "You scored 9 of 11 when you took your time, and 6 of 11 when you rushed."
11. h is at least 5, and the average `read` of the last h shots (times 100, rounded) is at least 10 more than that of the first h: "She read you 48% at first and 66% later. Change it up."
12. No stars, and n is at least 8: "Three stars win back a heart. Go get them."
13. The closest call is 4 cm or less: "One goal missed her glove by 3 cm."

If nothing fits: "Watch her eyes just before you shoot."

### 3.4 The report card

`docs/report-wide.png` and `docs/report-phone.png` show the target. Keep the elements that are in `#over` today and add:

| Element | Content |
|---|---|
| `#type`, `#why` | The type and its reason |
| `#stats` | A `<dl>`. Each row is a `<div>` with a `<dt>` for the name and a `<dd>` for the value, with the value shown above the name |
| `#tip` | The tip |
| `#key` | "White balls went in, dark ones were saved. The glow is where she expected your next shot." Leave out the second sentence after a win |

- From 760 px wide, use two columns: the result and the Play again button on the left, the report on the right, up to 920 px wide.
- Below 760 px, use one column. Put Play again beside the score, so it is always on screen.
- `#line` keeps the goals and the round. Drop the sentence about the favorite spot, because the report covers it.
- `#best` reads "New best score", or "Your best: 4,215".
- The card must never cover the goal, where the shot map is. Lower the camera's look-at height on the `over` screen: about -0.6 on wide screens and -1.9 on tall ones.
- While the card is open, move the sound button to the top right.

### 3.5 The display

`docs/display-wide.png` and `docs/display-phone.png` show it. **Players look at the goal, so everything they need sits right above or right below it.** Nothing useful goes in the corners. Only the sound button stays there.

**Above the crossbar: `#hud`**, two rounded plum bars, centered, one on top of the other:

1. `#tally`: `#hearts` on the left, `#score` in the middle (about 42 px), `#stars` on the right. `#combo` ("x3") is a small gold badge on the top right corner of this bar, hidden when it is empty.
2. `#read`, the meter: the words "She reads you", a track, and the number, such as "57%". Inside the track, `#read-fill` is as wide as the number says, with a round eye (white with a dark pupil) at its end.

**Below the goal line: `#under`**, one centered row:

1. `#progress`: `#gloves` (8 small icons), then `#next` ("Next glove in 1 goal").
2. `#power`: the gold labels for powers in use. They wrap to a second row if there is no room.

**Position.** Work out where the crossbar and the goal line are on screen by projecting them with the camera at rest: at `(0, 2.35, camZ)`, looking at `(0, 1.65, 0)`. Do this whenever the window changes size, not during shots, so the display never jumps. Set the results as the CSS variables `--bar` and `--line`. On tall screens the ball is right under the goal line, so put `#under` just below the ball instead.

**The meter.**

- It uses `reading(S.log, 6)`. The fill and the number are blue up to 45, gold up to 64, red from 65.
- When the number changes, the fill slides there and the bar gives one quick bump, unless "reduce motion" is on.
- It appears after 3 shots, and is hidden while a round title or the balloons are showing. Keep its space free while it is hidden, so the bar above it does not move.
- It has to appear in a real game, not only in the test modes. Do not make it depend on timers or on elements that the test modes skip.

**Time left.** Add a second ring around the aim, `aimClock`, that shrinks with the clock and turns red like the ring around the ball. The ring around the ball stays, for touch screens.

**Losing a heart** gives `#hearts` a short shake.

**Round titles** ("Round 3", "Pick a power") move down to the middle of the goal, so they do not cover the display.

**Sizes.** Hearts about 30 px, stars 27 px, gloves 21 px, text at least 17 px. On phones: hearts 22, stars 20, gloves 17, text at least 15 px.

## 4. Jobs 2 and 3: tidy code

Move code only. Do not improve, rename or reorder what runs during a game.

| File | What moves there | Job |
|---|---|---|
| `base.js` | `$`, `V`, `lerp`, `clamp`, `rnd`, the colors `C`, `lite`, `calm` | 2 |
| `state.js` | `S`, `LAG`, and `fx` (see below) | 2 |
| `sound.js` | Everything under "sound", with the music | 2 |
| `stage.js` | Renderer, scene, camera, lights, floor, goal, net, curtains, crowd, and the helpers `mat`, `mesh`, `ball3`, `paint` | 3 |
| `octavia.js` | Her head, face, tentacles, gloves and blindfold | 3 |
| `props.js` | Ball, trail, star, ring, aim, ink, balloons, confetti, shot map | 3 |
| `hud.js` | `ICON`, `plural`, `mult`, `hud`, `pop`, `banner`, and filling in the report card | 3 |
| `play.js` | The rules: `start`, `enter`, `ready`, `pick`, `point`, `seen`, `shoot`, `land`, `landPick`, `over` | 3 |
| `game.js` | What is left: mouse, touch, keys, buttons, `step`, the frame loop and the test hooks | 3 |

Two things make this go wrong:

- **An imported variable cannot be assigned to.** Several files change `cheer`, `ripple`, `camZ`, `mute` and `best`. Put those five in one object, `export const fx = { ... }` in `state.js`, and use `fx.cheer` and so on everywhere.
- **Circular imports.** `base.js` imports only Three.js, and `state.js` only `brain.js`. A file may import from the files above it in the table, never from the ones below.

No file in `src` may be longer than 500 lines.

## 4b. Job 2b: the finished show, and online

The sound, the goal celebration and the party were worked out on a separate test page. `prototype/game.js` is that page's game, and `prototype/changes.diff` shows what changed there. It is a picture of what to build, not a file to copy: the project has since been split into modules (`fx.cheer` instead of `cheer`, and so on).

These four files are finished. Use them, do not change them.

| File | What it offers |
|---|---|
| `src/sound.js` | `audio()`, `play(name, delay, arg)`, `music(round, inARow, choosing)`, `murmur(0 to 1)`, `tension(on)`, `rise(on)`, `setSound(on)`, `beat()`. It plays the files in `public/sound`, and it can never throw |
| `src/party.js` | `createParty(...)` with `goal`, `update`, `jump`, `look` and `shock`, and the words: `stamp(...)` and `flyPoints(...)` |
| `src/storm.js` | `createStorm(...)` with `start`, `stop`, `place`, `hat`, `update`, `on` and `age` |
| `src/show.css` | The styles for all of it |

### 4b.1 Sounds

The old `SFX`, `A` and `master` are gone.

| When | Call |
|---|---|
| A game starts | `play('press')` |
| A new round | `play('round')` |
| Ink | `play('ink', 0.1)` |
| A turn begins | `murmur(...)`: 0.25 on the last heart, otherwise 0.45 plus 0.06 for each goal in a row, at most 1. On the last heart also `play('beat')` |
| A shot, also at a balloon | `play('kick')` |
| A goal | `play('goal', 0, S.combo)`. After a fake that worked, also `play('fake', 0.4)` |
| A star | `play('star', 0.12)` |
| A heart comes back | `play('heart', 0.25)` |
| A new glove snaps on | `play('glove')` |
| No goal | `play(s.kind)`, which is `save`, `miss` or `late` |
| The clock runs low | `play('tick', 0, 1 - f / 0.4)`, where the old tick was |
| Choosing a power | `rise(true)` when the balloons appear, `rise(false)` when the shot lands |
| A balloon pops | `play('burst')` and `play('power', 0.12)` |
| The game ends | `murmur(0.35)`. After a loss `play('over', 0.35)`, after a win `play('win')` |
| The sound button | `setSound(!fx.mute)` |
| Every step | `music(...)` with the round, or 0 outside a game, or `'party'` after a win; the goals in a row; and whether a power is being chosen. Then `tension(...)` while a shot flies in slow motion |

### 4b.2 A goal

- `party.goal(...)` returns how long the picture freezes. While it does, `tick` runs `step(0)` and only the celebration moves.
- The big word replaces the old small words and points for goals. The points fly to the score, and the score counts up to its real value. All other small words stay.
- The camera leans to the ball and back (`party.look`).
- Octavia gasps (`party.shock()`): small pupils, big eyes, an open mouth.
- The crowd jumps (`party.jump(...)`).

### 4b.3 Winning

- `S.dance` counts down from 5 seconds before the card shows. A click after the first second, or Enter or Space, shows it at once. In `rules` mode the card shows right away.
- The crowd storms the pitch (`storm`), the lights change color, and the camera rises a little.
- Octavia sulks for 1.6 seconds and then joins in.
- Play again puts everything back.

### 4b.4 The frame loop

`frame` asks for the next picture **first**, then runs `tick` in `try`/`finally`. Before this, one mistake anywhere stopped the game for good.

### 4b.5 Online

`.github/workflows/pages.yml` runs on every push to `main` and by hand. It runs `npm ci` and `npm run build`, then publishes `dist` to GitHub Pages with the official actions.

## 5. Job 4: leaderboard and booth flow

### 5.1 `src/names.js`

`randomName(rand = Math.random)` returns a two-word name such as `Sneaky Crab`: a friendly adjective and a sea animal, each starting with a capital, 16 characters at most. There must be more than 600 possible names. Nothing rude, and nothing that could be read as a comment on a person's body, age, background or ability. Players never type a name, so nobody can put a real or offensive one on the big screen.

### 5.2 `src/store.js`

`createStore(storage = window.localStorage, now = () => Date.now())` returns:

| Function | What it does |
|---|---|
| `add({ name, score, goals, shots, round, won, read, log })` | Saves a game. Returns `{ id, rank }` |
| `rename(id, name)`, `remove(id)` | Changes or removes one entry on the board. The crowd stats stay as they are |
| `top(n)` | The best n as `{ id, name, score, round, won, at }`, best first. The earlier game wins a tie |
| `rank(id)` | 1 for the best. `null` if it is gone |
| `crowd()` | `{ games, shots, goals, won, read, grid: { shots, goals } }` for the day |
| `newDay()` | Clears the board and the crowd stats |
| `csv()` | A header `name,score,goals,shots,round,won,time`, then one line per game, best first. `won` is `yes` or `no`, `time` is ISO |
| `load()` | Reads the saved data again, for the crowd screen |

- Everything lives under one key, `fool-octavia-day`. Do not save the shot lists. Add each shot to `grid`, which has two lists of 250 numbers, one per cell of the goal (`cellAt`).
- `crowd().shots` counts every shot that was not late. The grid also leaves out shots that missed the goal. `read` is the rounded average of the games' `read`, leaving out `null`, or `null` if there are none.
- Keep at most 2,000 games on the board. Drop the lowest.
- If the saved data is broken, start clean. If the browser refuses to read or save, keep working from memory.

### 5.3 On screen

- Every finished game is saved at once with a random name. The report card shows, in place of `#best`'s old text: `#rank` "3rd today as", `#name` "Sneaky Crab", and a small button `#rename` "Change name" that picks another random name. `#best` reads "New best today", or "Best today: 12,300 by Turbo Seal".
- The start card shows the day's top 5 in `#today` (heading "Today's best", list `#board`). Hide it while the board is empty. From 760 px wide, put it beside the rules.
- Write scores with `toLocaleString('en-US')`.
- **Automatic reset.** When the report card has been open for 25 seconds with no mouse, touch or key, go back to the start screen. For the last 10 seconds, `#idle` reads "Back to the start in 10" and counts down. Any input starts the 25 seconds again and clears the text. Count the time inside `step()`.
- Remove the old `octavia-best` value. It makes no sense when the next player is someone else.

## 6. Job 5: crowd screen

A second page, `screen.html`, for a TV beside the booth. It runs in the same browser as the game, on the second display.

- `src/link.js`: `createLink(onMessage)` wraps `new BroadcastChannel('fool-octavia')` and returns `{ send, close }`.
- The game sends `{ type: 'live', playing, score, round, lives }` whenever one of those changes, and `{ type: 'saved' }` whenever the store changes. The page reads the store again on `saved` and on the browser's `storage` event.
- `src/crowd.js`: `summary(crowd, least = 10)` returns `{ games, won, read, scored, hardest, easiest }`. `scored` is the share of all shots that went in, as a whole number, or `null`. `hardest` and `easiest` are `{ place, scored }`: group the grid cells with `PLACE`, using the middle of each cell (`GRID.cells`), and keep places with at least `least` shots. Both are `null` unless at least two places qualify.

| Element | Content |
|---|---|
| `#today` | The top 10, as `<li>` with name and score |
| `#map` | A canvas in the shape of the goal. It shows where people shoot (brighter means more) and how often each part goes in (a second color) |
| `#games`, `#scored`, `#won`, `#read` | Games played, `64%` scored, players who beat her, `58%` read on average. `None yet` or `Not yet` when empty |
| `#hardest`, `#easiest` | `low left (31% scored)`, or `Not enough shots yet` |
| `#live` | `Playing now: 2,450, round 3`, or `Step up and play` |

Design it to be read from five meters: a 1920 by 1080 layout, the leaderboard on one side, the goal map large on the other, no scrolling. It must look like the same show as the game.

## 7. Job 6: staff panel

**Ctrl+Shift+O** on the start screen opens `<dialog id="staff">`. It does nothing on other screens.

- The top 20 games, each with a **Remove** button.
- **New day** asks "Clear today's scores and crowd stats?" with **Yes, clear** and **Cancel**.
- **Download CSV** saves `fool-octavia-2027-01-09.csv`, with today's date.
- **Open crowd screen**, **Full screen**, a **Volume** slider from 0 to 1 that is remembered (`fool-octavia-volume`) and applied at once, and **Close**.
- Every change shows right away on the start screen and the crowd screen.
- No browser pop-ups such as `alert` or `confirm`.

## 8. Job 7: works offline, and is online

- `tools/offline.mjs` is a small Vite plugin, already in the config. When the game is built, it writes `sw.js`: a service worker that saves every built file, both pages, the icon and the manifest on the first visit, then serves them from there. Its cache name changes when any file changes, and it deletes its own old caches.
- Match requests with `ignoreSearch` **and `ignoreVary`**. Without `ignoreVary`, the saved scripts are not found when offline.
- Both pages register it, only in the built version, and with a relative address, because GitHub Pages serves the game from a subfolder.
- `public/manifest.webmanifest` makes it installable, full screen, with the existing icon.
- `.github/workflows/pages.yml` runs `npm ci` and `npm run build` on every push to `main`, then publishes `dist` to GitHub Pages with the official Pages actions.

## 9. Job 8: smooth

- `src/quality.js`: `createQuality(apply, levels = 3)` returns `{ frame(ms), level }`. It ignores frames longer than 250 ms. It averages every 90 frames. If that average is over 22 ms and there is a lower level left, it moves down one and calls `apply(level)`. It never goes back up during a visit.
- In the game: level 0 is as now, level 1 is 0.75 of the pixel ratio, level 2 is 0.55 with the shadow map at half size.
- Before the first game, compile the shaders with everything visible once, so the first ink, balloon and dark round do not stutter.
- Fix what the profiler shows. Common causes: new objects created every frame in `step`, the tentacles and the crowd.
