# Google AI Studio — implementation prompt

You are working inside the repository `random-polarity-locksmith`.

Read `GEMINI.md`, `PLAN.md`, `PUBLISHING.md`, and `PUBLISH_CHECKLIST.md` before making changes. These files are mandatory project requirements.

Build the complete game **Polarity Locksmith**. Do not answer with a plan or a mock-up: implement it.

## The game in one paragraph

Create a compact, highly polished French-language logic puzzle set in an after-hours museum of impossible locks. The player is a night locksmith. A charged metal key sits on a grid with fixed electromagnets. The player cannot move the key directly: they flip magnet polarities, inspect the live force preview, and pulse the system. The key advances exactly one cell in the direction determined by the combined magnetic field. The goal is to guide it into the lock using as few actions as possible.

## Required deliverables

- A complete, playable Vite app.
- A distinctive title/intro screen and a concise interactive tutorial.
- At least 15 manually designed and verified levels across three chapters.
- The deterministic magnetic calculation and visible next-move preview described in `PLAN.md`.
- Magnetic polarity controls, Pulse, Undo, Restart, graduated Hints, action count, par score, stars, session-only unlock progression, and replay.
- Walls, shielding plates, relay switches, and doors, introduced progressively.
- Responsive desktop/mobile layout, mouse/touch/keyboard interaction, accessible labels, visible focus, and reduced-motion support.
- Tests for core rules and level solutions where supported by the starter tooling.
- A successful production build with the actual `dist/` committed.

## Important gameplay requirements

- Make the field preview understandable: show a clear arrow/next-cell overlay and a compact contribution/strength explanation when a magnet or the key is selected.
- Never hide the calculation behind vague “physics”. The system must be deterministic and consistent with `PLAN.md`.
- Make it impossible to accidentally flip a magnet when the player is trying to pulse or inspect it.
- Undo must restore all state exactly, including relay/door state and action counts.
- A blocked move still consumes a pulse, with clear feedback.
- The player should be able to experiment without penalty: restart is immediate, undo is unlimited within a level, and hints are optional.
- The 15+ levels must be hand-authored, tested, and have known valid solution sequences. Add tests that execute those sequences and verify the lock is reached.

## Visual direction

Do not make a generic admin dashboard or a generic AI-generated game screen. The experience should look like a small premium indie puzzle with a strong visual identity: an old locksmith workbench, museum specimen labels, aged brass, warm paper, charcoal ink, restrained copper, magnetic field markings, and carefully typeset French copy. Make the board tactile and the magnet controls feel like physical toggles. Keep effects restrained and purposeful. No huge gradients, random glass cards, meaningless metrics, or decorative filler.

## Technical constraints — absolute

- Browser-only static app. No server, server.ts, Express, WebSocket, DB, accounts, API, cloud save, leaderboard backend, or Gemini API.
- No API key, `.env.local`, runtime network dependency, CDN font, or remotely loaded image/audio/script/style.
- Do not use localStorage, sessionStorage, IndexedDB, cookies, or any persistent storage. Keep run state in memory only.
- Configure Vite with `base: './'`.
- Ensure every built asset resolves relatively when hosted in a nested catalogue path.
- `dist/` must be included in the repository after a real build. Do not add `dist/` to `.gitignore`.
- Do not create placeholder build output or claim a build/test passed when it was not run.

## Suggested implementation approach

1. Inspect the starter project and identify the existing framework/build setup.
2. Keep the simplest appropriate client-only architecture. A React + TypeScript + Vite app is fine if already scaffolded.
3. Implement magnetic math and board state as pure modules independent of UI.
4. Write tests for force vectors, tie-break, zero-force, shielding, collision, relays/doors, undo, and each authored solution.
5. Build the board and controls with responsive CSS; use inline SVG/CSS/canvas for all visuals.
6. Add tutorial, chapter progression, action scoring, and completion feedback.
7. Run checks and the production build. Inspect `dist/index.html` and verify all asset URLs are relative.
8. Update documentation with truthful instructions and commit the real `dist/` folder.

Do not stop after step 1 or 2. Finish the game to a genuinely playable state. If you discover a conflict between a generated AI Studio scaffold and these rules, the rules in this repository take precedence.

At the end, report only what is actually implemented and tested, including any unfinished item.
