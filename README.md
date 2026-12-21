# Starchart

An original roguelike deckbuilder for Android. Sight constellations from a 52-star deck, score Light × Glow, and bend every hand with Comets. Clear 8 sectors of 3 nights each; the third night of every sector is an Eclipse with a twist.

## Layout
- `app/src/main/assets/data.js`: all balance data (constellations, comets, eclipses, targets, economy). Tune here.
- `app/src/main/assets/core.js`: pure rules engine (seeded RNG, hand evaluation, scoring, run state, shop). No DOM.
- `app/src/main/assets/game.js`, `index.html`, `style.css`: UI.
- `app/src/main/java/.../MainActivity.kt`: Android WebView shell.
- `tests/run.js`: engine unit tests plus a bot balance check (`node tests/run.js`).

## Web / PWA build
`python3 tools/build_web.py [outdir] [--zip starchart-web.zip]` copies `app/src/main/assets` (the single source of truth) into `web/`
and adds the web-only files from `tools/web/`: `web.js` (sets `SC_WEB`, tablet viewport scaling, audio unlock on first tap,
service worker registration), `web.css` (phone-ratio column letterboxed on the sky, safe-area insets, rotate-your-phone card),
`sw.js` (precaches every file under a versioned cache name for offline play), `manifest.webmanifest` and icons made from the
launcher mipmaps. Android does not load any of these. `web/` is generated and not committed; the zip has index.html at its root
(itch.io HTML5 upload). On the web, Starchart Full activates through `fetch` with a random per-browser device id; the
activation Worker needs the CORS headers in `tools/worker/worker.js`.

## CI
Every push runs the tests, then builds `Starchart.apk`. Pushes to `main` publish it to Releases as `build-N`.

## Original work
Name, art, card suits, constellation names, comets and eclipses are original. No assets or text from other games.
