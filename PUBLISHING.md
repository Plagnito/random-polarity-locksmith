# Publishing to random.plagnito.com

This repository is intended for the Plagnito Random catalogue.

## Catalogue contract

- Repository name must begin with `random-`.
- The catalogue automatically discovers repositories; no manual catalogue registration is expected.
- The catalogue serves a static browser application in an isolated sandbox.
- A piece cannot read the Plagnito session or write to the visitor's device.
- There is no application server available to the piece.
- The actual built `dist/` directory must be committed. A repository containing only Vite/React source files is not enough: the root `index.html` of a typical Vite project references source modules that are not a browser-ready production build.
- `random.json` at the repository root provides catalogue metadata (`titre`, `description`, `emoji`, and optional tags/colour).

## Required Vite configuration

The Vite configuration must include:

```ts
export default defineConfig({
  base: './',
  // keep the project's necessary client-side plugins here
});
```

Do not use a root-absolute asset path such as `/assets/...`. Use relative paths that survive mounting below the catalogue's application path.

## Build and commit

For a typical npm/Vite project:

```bash
npm install
npm run build
```

Then verify that `dist/index.html` exists and that every referenced asset exists under `dist/`. Commit the complete `dist/` folder:

```bash
git add -A
git status --short
git commit -m "Build Polarity Locksmith for Random catalogue"
git push
```

`dist/` must not be ignored. This starter's `.gitignore` deliberately leaves it trackable.

## What must remain client-side

All gameplay, level data, scoring, hints, progress for the current visit, and rendering run in the browser. Do not add API endpoints, server routes, an online leaderboard, accounts, analytics, telemetry, network calls, or persistent browser storage. The game must remain playable if external network access is unavailable.

## AI Studio scaffolding warning

Google AI Studio may generate server-side Gemini/API scaffolding by default. Remove anything not needed by this game. The published piece must not require a Gemini key or a server process. Only the static browser build is used by the catalogue.
