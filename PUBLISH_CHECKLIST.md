# Pre-publication checklist

## Catalogue compatibility

- [ ] Repository name begins with `random-`.
- [ ] `random.json` exists at the repository root and contains the correct French title, description, and emoji.
- [ ] Vite config contains `base: './'`.
- [ ] `dist/index.html` exists after a real production build.
- [ ] `dist/` is committed and is not ignored.
- [ ] Built asset references are relative; no root-absolute `/assets/...` paths remain.

## Runtime independence

- [ ] No server, server.ts, Express, WebSocket, database, API route, or remote persistence is needed.
- [ ] No Gemini API key, `.env.local`, or secret is required to play.
- [ ] No runtime requests to remote fonts, images, audio, scripts, or stylesheets.
- [ ] No localStorage, sessionStorage, IndexedDB, or cookies.
- [ ] Reloading resets volatile progress without causing an error.

## Gameplay quality

- [ ] Title screen starts the game.
- [ ] Tutorial explains attraction, repulsion, preview, and pulse.
- [ ] Every one of the 15+ levels is completable.
- [ ] Every authored solution sequence passes its test.
- [ ] Undo restores key, magnet states, relay/door state, and action count.
- [ ] Restart resets the level.
- [ ] Hints give clues without silently solving the board.
- [ ] Victory, blocked pulse, locked door, and final completion all have clear feedback.
- [ ] Mouse, touch, and keyboard controls work.
- [ ] Mobile layout has no horizontal overflow.
- [ ] Reduced-motion preference is respected.

## Truthfulness

- [ ] Only tests actually run are reported as passing.
- [ ] No claim of saved progress, online ranking, account support, or multiplayer.
