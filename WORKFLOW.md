# How Fool Octavia was made

This is the honest record of which tool did what. It becomes the methodology write-up and the entry for the workflow prize.

## Where it started

The first playable version was a prototype made in a chat with Claude, before this repository existed. It was the second game: the first one was dropped because it was not fun to play. The first commit here contains that prototype, set up as a project with automatic checks. The checks and the job descriptions in `prompts/` were also written with Claude.

After that first commit, the work in this repository happened in WebStorm with Junie. The log below says which tool did each part.

One part was tried out elsewhere first. The recorded sound, the music, the goal celebration and the party after a win needed many quick rounds of playing and listening, so they were made with Claude on a separate test page. `prototype/` holds that page's code and `music/` holds the recipe for the sound. Junie then built them into the project (job 2b).

## Log

| Date | Job | Tool | What it did | What I changed, rejected or noticed | Checks |
|---|---|---|---|---|---|
| 2026-12-24 | 1 | Junie (gpt-6-luna) | Added the shot-by-shot stats report and live reading meter. | I only ever got the tip "Watch her eyes", and I did not notice the "She reads you" meter at all. Both went into job 1b. | npm run format; npm run check 1 |
| 2026-12-24 | 1b | Junie (gpt-6-luna) | Improved shot tips and moved the reading meter above the goal. | The hearts and stars were still off in the corner. I wanted everything I need to see near the goal, so I asked for job 1c. | npm run format; npm run check 1 |
| 2026-12-24 | 1c | Junie (gpt-6-luna) | Repositioned the game display around the goal and added a shrinking aim timer. | Hearts, stars and meter were where I wanted them. A review found parts that were hard to read, which became job 1d. | npm run format; npm run check 1 |
| 2026-12-24 | 1d | Junie (gpt-6-luna) | Scoped reading-meter colors to the fill, clarified the combo badge, and changed the aim timer to a shrinking ring. | The meter number, combo badge and aim ring are now easy to read during play. | npm run format; npm run check 1 |
| 2026-12-24 | 2 | Junie (gpt-6-luna) | Moved the shared helpers, mutable state and audio into their own modules. | The code was fine, but the game's sound was weak and I wanted different music. That started the test page. Then I copied files from that page into the project by mistake, and they overwrote this job. I undid that in Git. | npm run format; npm run check 2 |
| 2026-12-24 | 2 | Junie (gpt-6-luna) | Extracted shared helpers, game state, and sound/music into `base.js`, `state.js`, and `sound.js`. | The same job again, after my mistake above. | npm run format; npm run check 2 |
| 2026-12-27 | 2b | Junie (gpt-6-luna) | Integrated the recorded sound, goal celebration, win party, and GitHub Pages deployment. | Sound, the goal celebration and party worked well on desktop and deployed to GitHub Pages. On Android, landscape mode zoomed out past the curtains. | npm run format; npm run check 2b |
| 2026-12-27 | 2b polish | Junie (gpt-6-luna) | Tuned ultrawide curtains and short-landscape camera and HUD framing. | Verified on an Android phone over Wi-Fi that landscape zoom, curtains and compact HUD are fixed. | npm run format; npm run check 2b |

## Moments worth telling

- **The agent followed the job, and the job was wrong.** The report said my closest call was over a meter. Junie had done exactly what the job said, but the job did not say what to do while a cannonball is loaded. The fix was a clearer job and a stricter check that works out every number a second time.
- **A check that knows how the game plays.** Sixty recorded games are played again after every job, and every score has to match. That made it safe to let an agent move a 1,600-line file around.
- **Goals did not feel like anything.** I kept saying the goal sound was wrong. Filming one goal frame by frame showed that the picture hardly changed at all. Changing the picture and the sound together fixed it.
- **The music looped.** Every round started the song from one of the same two places. Now it has eight sections, one for each round, and the next game starts somewhere else.
- **It froze when I pressed Play.** One new sound file loaded a moment late, and the whole game stopped. It never happened on the machine where it was made. There is now a check that delays one file, removes another, and makes sure the game keeps drawing.
- **I lost work, and Git had it.** See job 2 in the log.
