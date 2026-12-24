# Job 7: works offline, and is online

Read `AGENTS.md`, then section 8 of `SPEC.md`.

Make the built game work without internet, and publish it with GitHub Pages.

## Steps

1. Fill in `tools/offline.mjs`. This is the one file in `tools/` you may change.
2. Register the service worker from both pages, only in the built version.
3. Add `public/manifest.webmanifest` and link it from both pages.
4. Add `.github/workflows/pages.yml`. Look up the current versions of the official actions instead of guessing.

## Watch out for

- Use `ignoreVary` when matching, as the spec says. This is the usual reason an offline page loads but nothing on it works.
- Do not register it in `npm run dev`, or old files will come back while the author is working.
- Do not add a package for this. It is about 40 lines.

## Done when

1. `npm run format`, then `npm run check 7` prints `JOB 7: ALL CHECKS PASSED.` If a check fails, fix the code, not the check, and run it again.
2. You have added a row to the log in `WORKFLOW.md` with today's date, "Job 7", the tool and model you are, and one sentence on what you did. Leave the "What I changed" column empty.
3. You end with three short lines: what now works, how to see it in the game, and anything you noticed but did not change.

Do not commit.
