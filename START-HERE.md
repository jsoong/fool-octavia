# Start here

> **Where this stands.** Jobs 1, 1b, 1c, 1d and 2 are done, and job 2b is the last one before the contest. Jobs 3 to 9 are plans for afterwards. To enter the contest, follow `docs/SUBMISSION.md`.

This folder holds the game you have been playing, set up as a project, plus nine jobs that turn it into the finished entry. You do them in WebStorm: Junie builds, you review, play and commit.

JetBrains changes its screens often. If a button has a slightly different name, look for the closest one.

## Part A: set up (once)

### A1. Put the folder in place

1. Right-click `fool-octavia-starter.zip` and choose **Extract All**.
2. Replace the suggested path with the folder that already holds `keeper-knows`, then click **Extract**:
   `E:\+Projects\+Competitions\Devpost - Jetbrains (Fast 1 pass)`
3. Open `fool-octavia`. You should see `index.html`, `SPEC.md`, `START-HERE.md`, `prompts` and `src` directly inside. If you see another `fool-octavia` folder instead, move that inner one up.

You can leave `keeper-knows` where it is. Nothing here uses it. Its packages take up space, so if E: is still nearly full, you can delete `keeper-knows\node_modules`.

This project needs about 300 MB free on E:.

### A2. Install WebStorm

1. Open **https://www.jetbrains.com/webstorm/download/** and click **Download** for Windows. You need version **2026.3** or later, because Air comes with it.
2. Run the installer and keep the suggested options. It needs a few GB on C:.
3. Start WebStorm. A license window opens. Choose **Start trial**, then sign in with your JetBrains account, or create one.

   The trial is free for 30 days, which covers the January 12 deadline. There is also a free **Non-commercial use** license, but it is meant for hobby and open-source work, and a cash prize makes that a gray area. The trial avoids the question.

### A3. Open the project

1. On the welcome screen, click **Open**, choose the `fool-octavia` folder, then click **OK**.
2. If it asks whether you trust the project, click **Trust Project**.
3. You should see the files on the left. If WebStorm offers to run `npm install`, ignore it. The next step does that.

### A4. Install the packages and check the starter

1. Press **Alt+F12**. A terminal opens at the bottom, already in the project folder.
2. Run these one at a time:

   ```powershell
   node --version
   npm ci
   npm run check 0
   ```

   - The first should print `v22.18` or higher.
   - The second takes a minute and ends with `found 0 vulnerabilities`, or something close.
   - The third opens no window. It should end with `JOB 0: ALL CHECKS PASSED.` Eight lines with a dash (-) are normal. Those checks wait for later jobs.

If the last one says it cannot find Microsoft Edge, install or update Edge. If you prefer Chrome, run `$env:BROWSER_CHANNEL="chrome"` first.

### A5. Make the first commit

In the same terminal:

```powershell
git init -b main
git add -A
git commit -m "Starter: the prototype as a project, with checks"
```

The last command should list about 60 files, and none of them from `node_modules`.

### A6. Put it on GitHub

1. In the top menu, choose **Git > GitHub > Share Project on GitHub**.
2. If it asks you to log in, choose **Log In via GitHub** and approve it in the browser.
3. Name it `fool-octavia`, tick **Private** for now, and click **Share**.

You make it public in Part D. Doing this now gives you a backup and a history judges can follow.

### A7. Connect Junie

1. Press **Alt+2**, or choose **View > Tool Windows > Agent Sessions**. A panel opens on the left.
2. Click the small arrow beside **New Session**. If **Junie** is in the list, choose it. If not, open **Manage Agents**, add Junie, then come back.
3. A session opens in a tab. If it asks you to sign in, use your JetBrains account.
4. Under the text box, open the model list and choose **Junie Lite**. It is the free one. Other models use paid credits.
5. In the access setting beside it, keep the one that asks you before running commands.

## Part B: do a job

Repeat these steps for each job, in order. Use a new session every time.

1. **Start it.** Click **New Session**, make sure it says Junie, paste this line with the right file name, and press **Enter**:

   ```
   Read prompts/01-stats-report.md and do exactly that job.
   ```

2. **Approve commands.** It will ask to run things. `npm run format`, `npm run check`, `npm run dev` and reading files are fine. Say no to installing packages, `git commit`, `git push`, and deleting anything outside the project.

3. **Check it yourself.** When it says it is done, press **Alt+F12** and run the check with the job's number:

   ```powershell
   npm run check 1
   ```

   You want `JOB 1: ALL CHECKS PASSED.` If it says the job is not done, paste the last 30 lines into the same session and add: `Fix this. Do not change the checks.`

4. **Play it.** Run `npm run dev`, hold **Ctrl** and click the `http://localhost:5173` link. Play two games. Press **Ctrl+C** in the terminal to stop it. The checks cannot tell whether it looks good or feels right, so this step is yours.

5. **Review it.** In the session tab, click **Review Code**. Step through the files. To ask for a change, select a line, click **Add Note for Agent**, type the note and press **Enter**. Then click **Finish & Attach Notes** and send.

6. **Log it.** Open `WORKFLOW.md`. Junie has added a row. Fill in the "What I changed, rejected or noticed" column in your own words. Take a screenshot of the session or the review, and save it in `docs/evidence`.

7. **Commit it.** Press **Ctrl+K**, tick all the files, type a message such as `Job 1: stats report (Junie)`, and click **Commit and Push**. If WebStorm asks whether to add its `.idea` folder to Git, say yes. Judges like to see it.

**If Junie fails the same check three times,** hand the job to Claude Code in the same window:

1. Open the agent menu, choose **Manage Agents**, and set Claude to **Terminal** instead of **Chat**. That way it uses your Claude Max plan.
2. Click **New Session** with Claude and paste:

   ```
   Read prompts/01-stats-report.md. Another agent has started this job. Finish it.
   ```

3. In `WORKFLOW.md`, write that Claude Code finished it. Always log the tool that really did the work.

## Part C: the plan

| When | What | Look at this when you play it |
|---|---|---|
| Dec 26 | Part A, then job 1: stats report | Do the numbers match the game you just played? |
| Dec 27 to 29 | Jobs 2 and 3: tidy code | Nothing should look or feel different |
| Dec 30 to 31 | Job 4: leaderboard and booth flow | Leave the report open for 25 seconds. Does it go back to the start? |
| Jan 1 to 2 | Job 5: crowd screen | Open `/screen.html` in a second window. Would you stop and look? |
| Jan 3 | Job 6: staff panel | Ctrl+Shift+O on the start screen |
| **By Jan 5** | **5 to 10 people play it** | Follow `docs/PLAYTEST.md` |
| Jan 6 | Job 7: offline and online | Load the page, turn Wi-Fi off, reload, play |
| Jan 7 to 8 | Job 8, and fixes from the playtest | See below |
| Jan 9 to 10 | Job 9, the video and the Devpost text | `docs/SUBMISSION.md` |
| Jan 11 | Submit, one day early | The deadline is January 12, 2:00 PM New York time |

If you fall behind, drop job 6 first, then job 5. Do not drop the playtest.

**Before job 8,** find out what is slow. This is also good evidence of using the IDE:

1. Run `npm run dev` and open the game in Edge.
2. Press **F12**, open **Performance**, click the round record button, play for 20 seconds, then stop.
3. Take a screenshot of the result and write the three slowest things in `docs/evidence/profile.md`.
4. In WebStorm, open the slowest function and look at why. Then start job 8.

**After the playtest,** describe each change you want to Junie in one short session per change. If you change how the game plays on purpose, the replay check fails, as it should. Run `npm run bots` to see how hard the game is now. If you are happy, run these to save the new behavior:

```powershell
npm run record
node tools/check.mjs --lock
```

## Part D: ask this today

The rules ask for a JetBrains tool, but do not say whether other AI tools may be used too. Post this on the hackathon's **Discussions** tab on Devpost, or send it through the contact form there:

> Hi. My entry is being built in WebStorm with Junie and Air. The first prototype was made with another AI assistant (Claude) before I moved it into WebStorm, and Claude Code may help with some parts inside Air. The write-up will say exactly which tool did what. Is that allowed under the rules? Thank you.

Save the answer in `docs/evidence`. If the answer is no, stop and come back to our chat before you do more.
