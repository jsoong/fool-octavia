# Text for the Devpost form

A draft. Read it, change anything that does not sound like you, and check that every sentence is true before you submit.

## Project name

Fool Octavia

## Elevator pitch (at most 200 characters)

A 3D penalty shootout for event booths. An octopus goalkeeper learns your habits, watches your aim, and pulls on another glove every three goals. Can you fool her?

## About the project

### What it does

Fool Octavia is a penalty shootout that anyone can play within seconds of walking up to a booth. You click where you want to shoot. Octavia, an octopus in goalkeeper gloves, tries to stop you.

She is not random. She remembers where you shoot and starts to cover it. From round 2 she also watches where you are aiming, a third of a second late, so you can aim one way and flick the other way. Her eyes show where she is about to dive, until she starts to bluff. Every three goals she pulls on another glove. A meter shows how well she can read you, and the report after each game tells you how predictable you were.

Beat all eight gloves and the crowd storms the pitch for a party. Even Octavia joins in.

### Why it works at an event

- A game takes from half a minute to about two minutes.
- There is nothing to type and nothing to explain.
- It asks for no name, email or account.
- It runs in a browser, with a mouse or a finger.
- Goals are loud and bright enough to be noticed from a distance.

### How I built it

I built it in **WebStorm** with **Junie**. I worked in small jobs. Each job has a written description and automatic checks, and it counts only when all checks pass. Junie did the job, I ran the checks and played the game, and what I noticed became the next job.

- **WebStorm:** the project, the terminal, Git, and running and checking every job.
- **Junie:** the stats report, the reading meter, the display around the goal, the aim timer, splitting the code into modules, and building the recorded sound, the goal celebration and the party into the game.

The game itself uses Three.js and plain JavaScript. The characters, the art and the music are all made in code.

**Other tools, to be clear about it:** the first prototype was made with Claude before the project moved to WebStorm. The job descriptions, the checks, the music and the look of the celebration were also made with Claude, on a separate test page. WORKFLOW.md in the repository says which tool did what.

### Challenges

- **Goals did not feel rewarding.** I blamed the sound for a long time. Filming one goal frame by frame showed that the picture hardly changed. Fixing both together made the difference.
- **The game froze when I pressed Play.** One sound file loaded a moment late and stopped everything. Now a check delays one file and removes another, and the game has to keep running.
- **I overwrote a finished job by mistake.** Git and the checks made it easy to go back and do it again.

### What I learned

An agent does what the job says, so an unclear job gives a wrong result that looks right. Checks that work the answer out a second time catch that. And the checks cannot tell whether something is fun. I had to play it.

### What's next

A leaderboard for the day, a second screen for the crowd, and a version that works without internet.

## Built with

webstorm, junie, javascript, three.js, vite, web-audio-api, playwright, vitest, github-pages

## Links

- Try it: https://jsoong.github.io/fool-octavia/
- Code: https://github.com/jsoong/fool-octavia

## Extra questions

- **Category:** Event Mini Game
- **JetBrains tools used:** WebStorm and Junie. What each one did is under "How I built it".
- **Methodology write-up:** https://github.com/jsoong/fool-octavia/blob/main/WORKFLOW.md
- **Bonus prize, AI workflow story:** the same link
