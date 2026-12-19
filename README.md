# Polarity Locksmith

A small, self-contained magnetic logic puzzle for the Plagnito Random collection.

You are the night locksmith of a museum devoted to impossible locks. You never move the key directly: you reverse electromagnets, read the field preview, and pulse the system to guide the key into its lock.

## Start here

1. Read `GEMINI.md` and `PLAN.md`.
2. Open `AI_STUDIO_PROMPT.md` and paste its full contents into Google AI Studio after importing this repository.
3. Build the complete game. Do not stop at a mock-up or a design proposal.
4. Before publishing, follow `PUBLISHING.md` and `PUBLISH_CHECKLIST.md`.

## Non-negotiable catalogue constraints

- This repository name starts with `random-`.
- The published piece must be a static, browser-only application.
- Commit the generated `dist/` directory. It must contain the actual built `index.html` and every asset it references.
- Vite must use `base: './'` so assets resolve from the catalogue subpath.
- Do not depend on a server, API, account, API key, external database, or persistent browser storage.

The `dist/` directory is intentionally **not** ignored by `.gitignore`.

## Metadata

The catalogue metadata is in `random.json` at the repository root.
