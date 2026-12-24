// "Deep Water": slow, warm chords in D minor with a light pulse. Written for this game.
export const TEMPO = (k) => 98 + k; // hardly speeds up: the energy comes from the layers
// One chord per bar, 16 bars: bass note, then the voicing.
const Dm9 = [38, 57, 60, 64, 65], Bb9 = [34, 57, 60, 62, 65], Gm9 = [31, 57, 58, 62, 65], Am7 = [33, 55, 60, 64, 67], F9 = [29, 57, 60, 64, 67], CE = [28, 55, 60, 62, 67], C69 = [36, 57, 62, 64, 67];
export const CHORDS = [Dm9, Dm9, Bb9, Bb9, Gm9, Gm9, Am7, C69, F9, CE, Dm9, Bb9, Gm9, Am7, Bb9, C69];
// The melody leaves a lot of room. [bar, sixteenth, note, how hard]
export const LEAD = [[0, 6, 69, .7], [0, 12, 72, .6], [1, 2, 76, .9], [1, 10, 74, .6], [2, 6, 72, .7], [2, 12, 69, .6], [3, 4, 65, .8], [4, 6, 70, .7], [4, 12, 74, .6], [5, 2, 77, .9], [5, 10, 76, .6], [6, 4, 72, .8], [6, 12, 67, .6], [7, 6, 69, .7],
  [8, 2, 76, .8], [8, 8, 79, .9], [8, 14, 76, .6], [9, 6, 74, .8], [10, 2, 77, .8], [10, 8, 76, .7], [10, 14, 72, .6], [11, 6, 74, .8], [12, 2, 70, .7], [12, 8, 74, .8], [12, 14, 77, .7], [13, 6, 76, .9], [14, 2, 74, .7], [14, 10, 72, .6], [15, 4, 69, .8]];
export const KEYS = [3, 10]; // where the electric piano answers, in sixteenths
export const BASS = [[0, 0, 6], [7, 0, 2], [10, 12, 3]]; // [sixteenth, semitones above, length]
export const SCALE = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89, 91, 93]; // D minor pentatonic: every pitched effect uses it, so it always fits the music
