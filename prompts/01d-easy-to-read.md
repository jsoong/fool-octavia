# Job 1d: easy to read

Read `AGENTS.md`. This is a small job. Three things on the display are hard to read:

1. **The number in the meter.** "57%" has a box of its own color behind it. The classes `.read-blue`, `.read-gold` and `.read-red` near the end of `src/style.css` set a background for the bar, but the number uses the same classes. Make those backgrounds apply only to `#read-fill`.
2. **The combo badge.** "x3" looks smudged, because it picks up the text shadow of the display. Give `#combo` no text shadow, and make its text 22 px (18 px on phones).
3. **The ring around the aim that shows the time left.** It is a `THREE.Line`, which is always one pixel thin. Replace it with a `THREE.RingGeometry` from about 0.34 to 0.43 that starts at the top and shrinks with `setDrawRange`, the way the ring around the ball does. Keep the colors.

Change nothing else.

## Done when

1. `npm run format`, then `npm run check 2` prints `JOB 2: ALL CHECKS PASSED.` If a check fails, fix the code, not the check, and run it again.
2. You have added a row to the log in `WORKFLOW.md` with today's date, "Job 1d", the tool and model you are, and one sentence on what you did. Leave the "What I changed" column empty.

Do not commit.
