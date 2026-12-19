# Instructions for Google AI Studio / Gemini

Read this file, `PLAN.md`, `PUBLISHING.md`, and `PUBLISH_CHECKLIST.md` before changing anything. Treat them as the project contract.

## Mission

Build **Polarity Locksmith**, a complete, polished, playable browser puzzle game. This is not a prototype request. Do not return only a plan, wireframe, mockup, or placeholder. Implement the working game in the repository.

## Hard constraints

1. The finished app must be static and run entirely in the browser.
2. No backend, server routes, Express server, WebSocket, database, authentication, account, leaderboard service, remote API, or Gemini API integration.
3. Do not require `GEMINI_API_KEY`, `.env.local`, secrets, or any API key at runtime. Remove unused AI Studio server/API scaffolding and server-only dependencies if the starter project generated them.
4. Do not use `localStorage`, `sessionStorage`, IndexedDB, cookies, or any other persistent storage. Current-run state may live in memory and may reset on reload. This is intentional.
5. Do not load remote fonts, images, scripts, stylesheets, audio, or other runtime assets from a CDN. Keep the game self-contained.
6. Use a Vite static build. `vite.config.*` must contain `base: './'`. Every asset path must work when the app is mounted below a path such as `/a/<slug>/`; never assume the domain root.
7. Run the production build and commit `dist/`. Do not add `dist/` to `.gitignore`. A source-only repository is not publishable to the Random catalogue.
8. The game must work with mouse, touch, and keyboard. It must remain usable on narrow mobile screens and desktop.
9. Keep the app self-contained in one main game view. No broken navigation, unfinished panels, disabled fake controls, or buttons that do nothing.
10. Do not claim that progress, records, or settings persist between visits.

## Implementation quality

- Prioritize a legible, tactile puzzle board and responsive controls over decorative effects.
- Use deterministic, documented rules. The player must be able to predict the next move from the visible field preview.
- Include onboarding/tutorial levels, undo, restart, level selection/unlocking for the current page session, hints, move/action counting, clear win/fail feedback, and a final summary.
- Hand-author and test at least 15 levels. Do not generate random unsolved boards and call them content.
- Use reusable components and keep game rules separated from presentation.
- Add unit tests for force calculation, tie-breaking, wall collision, switch/door activation, undo, and win conditions where the project tooling allows it.
- Avoid generic AI-looking UI: no giant purple gradients, no arbitrary cards everywhere, no filler copy, no meaningless stats, no fake loading screens. Make the game feel like a small, deliberately art-directed indie puzzle.
- All player-facing text must be natural French. Keep copy short and specific to the museum locksmith fiction.
- Respect `prefers-reduced-motion`; provide a mute control if sound is included. Sound must be generated locally or omitted.

## Working method

1. Inspect the existing repository before editing. Preserve useful working code.
2. Implement the real gameplay loop first, then levels, onboarding, responsive styling, sound/feedback, and polish.
3. Test every level to confirm it has at least one valid solution and that the level can be completed using the visible controls.
4. Run type checks/tests and `npm run build` (or the equivalent configured build command). Fix all failures.
5. Inspect the built `dist/index.html` and asset paths. Confirm they are relative and no runtime server is required.
6. Update `README.md` only with true commands and capabilities. Never claim a test passed unless you ran it.
7. Do not add fake `dist/` files. Build the real application before committing the actual output.

When finished, provide a concise report listing implemented features, tests actually run, build result, and any remaining limitations.
