# Job 9: readme and write-ups

Read `AGENTS.md`, `WORKFLOW.md`, `docs/SUBMISSION.md` and the git history (`git log --stat`).

Prepare the written parts of the entry. Write only what the files and the history show. If something is missing, leave a line starting with `TO DO:` for the author.

## Steps

1. Rewrite `README.md` for a judge with two minutes: what it is, a link to play it, one picture, how to run a booth with it (the staff panel, the second screen, a new day), how to run and check the code, a short map of `src`, credits.
2. Add a section "What we learned" to `WORKFLOW.md` from the log: which jobs passed the first time, which needed another try, what the checks caught, and what the author changed. Do not add claims about time saved.
3. Draft the Devpost text in `docs/DEVPOST.md`, following the outline in `docs/SUBMISSION.md`. Say plainly that the prototype was made with Claude and what was built in WebStorm.

## Watch out for

- Short, plain sentences. No marketing words.
- Do not invent numbers, players' comments or test results.

## Done when

1. `npm run format`, then `npm run check 9` prints `JOB 9: ALL CHECKS PASSED.` If a check fails, fix the code, not the check, and run it again.
2. You have added a row to the log in `WORKFLOW.md` with today's date, "Job 9", the tool and model you are, and one sentence on what you did. Leave the "What I changed" column empty.
3. You end with three short lines: what now works, how to see it in the game, and anything you noticed but did not change.

Do not commit.
