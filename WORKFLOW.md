# How Fool Octavia was made

This is the honest record of which tool did what. It becomes the methodology write-up and the entry for the workflow prize.

## Where it started

The first playable version was a prototype made in a chat with Claude, before this repository existed. It was the second game: the first one was dropped because it was not fun to play. The first commit here contains that prototype, set up as a project with automatic checks. The checks and the job descriptions in `prompts/` were also written with Claude.

The work after that first commit happens in WebStorm. The log below says which tool did each part.

## Log

| Date | Job | Tool | What it did | What I changed, rejected or noticed | Checks |
|---|---|---|---|---|---|
| 2026-12-24 | 1 | Junie (gpt-6-luna) | Added the shot-by-shot stats report and live reading meter. |  | npm run format; npm run check 1 |
| 2026-12-24 | 1b | Junie (gpt-6-luna) | Improved shot tips and moved the reading meter above the goal. |  | npm run format; npm run check 1 |
| 2026-12-24 | 1c | Junie (gpt-6-luna) | Repositioned the game display around the goal and added a shrinking aim timer. |  | npm run format; npm run check 1 |
| 2026-12-24 | 1d | Junie (gpt-6-luna) | Scoped reading-meter colors to the fill, clarified the combo badge, and changed the aim timer to a shrinking ring. |  | npm run format; npm run check 1 |
| 2026-12-24 | 2 | Junie (gpt-6-luna) | Moved the shared helpers, mutable state and audio into their own modules. |  | npm run format; npm run check 2 |
| 2026-12-24 | 2 | Junie (gpt-6-luna) | Extracted shared helpers, game state, and sound/music into `base.js`, `state.js`, and `sound.js`. |  | npm run format; npm run check 2 |

## Moments worth telling

Add these as they happen, with a screenshot in `docs/evidence/`.

- A time the agent got something wrong, and how the checks or the review caught it.
- A change that came from watching someone play.
- Something the debugger or profiler showed.
