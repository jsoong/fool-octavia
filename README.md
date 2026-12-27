# Fool Octavia

**Can you fool an octopus?** A quick 3D penalty shootout for event booths. Octavia learns where you shoot, watches where you aim, and pulls on another glove every three goals.

**[Play it in your browser](https://jsoong.github.io/fool-octavia/)**. It works with a mouse or a finger, and there is nothing to install.

![A goal: Octavia gasps while the crowd jumps](docs/pictures/goal.jpg)

## How to play

- Click where you want to shoot. On a phone, hold to aim and let go to shoot.
- Watch her eyes. They give away where she will dive, at least at first.
- She sees where you were aiming a moment ago. Aim one way, then flick the other way.
- Between rounds, shoot a balloon to pick a power.
- Beat all eight gloves, and she throws you a party.

![The party after a win](docs/pictures/party.jpg)

## Why it suits a booth

- A game takes from half a minute to about two minutes, so the line keeps moving.
- There is nothing to type and nothing to explain. The first click starts it, the second one shoots.
- It asks for no name, no email and no account. Nothing about a player leaves the computer.
- A goal is easy to see and hear from a distance, and a win fills the screen.
- The report at the end tells you how predictable you were, which gets people to try again.

## Run it

You need Node.js 22.18 or later.

```
npm ci
npm run dev
```

Then open http://localhost:5173. `npm run build` makes a version in `dist` that works from any web server.

## Check it

`npm run check 2b` checks the rules, plays 60 recorded games again, and tries the game in the browser already on your computer (Edge on Windows, Chrome elsewhere). It takes about two minutes.

## Where things are

| | |
|---|---|
| `src/brain.js` | How she learns, and the odds |
| `src/game.js` | The scene, the rules and the controls |
| `src/party.js`, `src/storm.js` | What you see when you score, and when you win |
| `src/sound.js`, `public/sound` | The sound player and the recordings |
| `src/stats.js` | The report after a game |
| `music/` | The score and the instruments the recordings were made with |
| `prompts/`, `SPEC.md` | The jobs given to Junie, and what they had to match |
| `prototype/` | The test page where the celebration was tried out. The game does not use it |

## How it was made

In WebStorm with Junie, starting from a prototype made with Claude. [WORKFLOW.md](WORKFLOW.md) says which tool did what, what went wrong, and what I changed.

## Credits

[Three.js](https://threejs.org) and the [Fredoka](https://fonts.google.com/specimen/Fredoka) typeface are used under [their own licenses](public/third-party-licenses.txt). All characters, art, music and sound effects are original and made in code.

## License

Copyright (c) 2026 Jason Soong

Fool Octavia is open source under the [GNU Affero General Public License, version 3](LICENSE) (AGPL-3.0). You may use, change and share it. If you share a changed version, or let people play one online, you have to give them its full source code under the same license.

The license does not include the right to use the name "Fool Octavia" as a trademark, so please give your own version a different name.

Would you like to use it on other terms, for example a version for your own event without publishing your changes? [Open an issue](https://github.com/jsoong/fool-octavia/issues) and ask.
