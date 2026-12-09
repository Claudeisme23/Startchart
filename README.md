# Starchart

An original roguelike deckbuilder for Android. Sight constellations from a 52-star deck, score Light × Glow, and bend every hand with Comets. Clear 8 sectors of 3 nights each; the third night of every sector is an Eclipse with a twist.

## Layout
- `app/src/main/assets/data.js`: all balance data (constellations, comets, eclipses, targets, economy). Tune here.
- `app/src/main/assets/core.js`: pure rules engine (seeded RNG, hand evaluation, scoring, run state, shop). No DOM.
- `app/src/main/assets/game.js`, `index.html`, `style.css`: UI.
- `app/src/main/java/.../MainActivity.kt`: Android WebView shell.
- `tests/run.js`: engine unit tests plus a bot balance check (`node tests/run.js`).

## CI
Every push runs the tests, then builds `Starchart.apk`. Pushes to `main` publish it to Releases as `build-N`.

## Original work
Name, art, card suits, constellation names, comets and eclipses are original. No assets or text from other games.
