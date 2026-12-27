# How the sound was made

Every sound and every note is made in code. No samples, no recordings of other music.

- `score.js` is the music: chords, eight tunes for the eight rounds, and the party.
- `instruments.js` plays it, and makes the kicks, the crowd, the goal and everything else.
- `record.mjs` plays each part once in a browser and saves it in `public/sound`.

The game plays the saved files. An earlier version made all sounds while you play, and it crackled when several goals came quickly.

The notes and the instruments were written with Claude, and changed after listening to them in the game.
