# Game design — Polarity Locksmith

## High concept

A night-shift locksmith works in a museum whose collection consists entirely of locks that should not exist. Each exhibit is a compact magnetic puzzle. The key is already inside the mechanism; the player cannot drag or move it directly. Instead, they switch the polarity of fixed electromagnets, inspect the predicted field, then send a pulse. The key advances one square according to the combined magnetic force.

The fantasy is tactile and slightly absurd: brass drawers, handwritten museum labels, warning stamps, old instruments, and a curator who is deeply serious about completely unreasonable locks.

## Design pillars

1. **Understandable before clever.** The force preview makes every next move legible. The challenge comes from planning several pulses ahead, not guessing what the simulation will do.
2. **One satisfying action.** Flip a polarity, inspect the route, pulse, watch the key move with a short mechanical snap.
3. **Small handcrafted puzzles.** Each level introduces or recombines one idea. No endless procedural filler.
4. **No grind.** Restart and undo are immediate. The player is rewarded for efficient solutions, not punished for experimentation.
5. **A coherent little world.** The interface feels like an old museum workbench, not a generic dashboard.

## The board

- A compact orthogonal grid, usually 7×7 or 8×8 cells.
- One metal key with a visible charge (`+` or `−`).
- One exit lock.
- A small number of fixed electromagnets, each with a switchable `+` or `−` polarity.
- Walls, field-shielding plates, relay switches, and doors introduced gradually.
- Levels are authored data, not randomly generated.

## Rules of the magnetic system

Use one deterministic rule set and explain it visually during the tutorial.

### Field calculation

- Each magnet contributes a force vector at the key's current cell.
- Opposite charges attract; matching charges repel.
- For a magnet at `(mx, my)` and the key at `(kx, ky)`, let `dx = kx - mx`, `dy = ky - my`, and `r2 = dx*dx + dy*dy`.
- Its contribution is proportional to `polarityProduct * (dx, dy) / (r2 * sqrt(r2))`, where `polarityProduct` is positive for matching charges and negative for opposite charges. Use a fixed, documented scale factor only for visualization; it must not change direction.
- Sum all magnet vectors. Choose the axis with the larger absolute component and move the key exactly one grid cell along that axis. If components are equal within a small numerical tolerance, use a fixed horizontal-first tie-break and show that rule in the tutorial. If the total force is effectively zero, the key does not move and the pulse is consumed.
- A magnet does not attract through a shielding plate. For this compact game, a shield blocks the contribution only when it lies between the magnet and key on the same row or column; document and visualize this rule. If implementing a broader line-of-sight algorithm, keep it consistent and test it.
- Walls block key movement. If the chosen next cell is a wall or a closed door, the key stays in place and the pulse is consumed.

### Player actions

- Click/tap an electromagnet to invert its polarity. The active polarity is visible through both a `+`/`−` symbol and shape/pattern, never colour alone.
- The field preview updates immediately after every polarity change.
- Press **Pulse** or Space/Enter to advance the key by one cell.
- **Undo** reverses the last polarity change or pulse, restoring the exact previous state.
- **Restart** resets the current level.
- A hint button gives a graduated clue. It must not secretly auto-solve the level.

### Goal and scoring

- Guide the key onto the lock cell to complete the level.
- Count polarity flips and pulses as actions. Display a par value for each level.
- Award up to three brass stars based on action count versus par. Exact thresholds may be tuned after the level set is tested.
- The player can replay completed levels; current session unlocks the next level. Do not persist these records between visits.

## Progressive mechanics

Introduce these gradually; do not dump them all in the opening tutorial.

1. **Opposite attracts / same repels.** One key and two magnets. Learn to read the field preview.
2. **Competing fields.** Two or three magnets must be balanced or switched in the correct order.
3. **Shielding plates.** A shield cuts a magnet's field contribution when it blocks the line between magnet and key.
4. **Doors and relays.** The key can pass over a relay tile to open a matching door. Explain whether the door opens permanently for the level; prefer permanent activation for clarity.
5. **Narrow corridors.** The player must choose the correct force axis to route the key around corners.
6. **Multi-stage locks.** A final group of puzzles combines all previously taught mechanics without adding arbitrary exceptions.

## Level plan

Create at least 15 manually designed, solvable levels across three chapters. Names are provisional.

### Chapter I — Apprentice bench (levels 1–5)

- Teach polarity, attraction, repulsion, pulse, undo, and a simple two-magnet combination.
- Every solution should be discoverable without a hint.
- Level 1 should be completable in a handful of actions and explicitly preview the next cell.

### Chapter II — The shielded gallery (levels 6–10)

- Introduce shielding plates and narrow routes.
- Require planning two or three pulses ahead.
- Include at least one puzzle where a shield changes which magnet dominates the field.

### Chapter III — The impossible vault (levels 11–15+)

- Combine competing magnets, shielding, relays, and doors.
- Include at least two longer puzzles with multiple valid approaches, while still rewarding efficiency.
- End with a distinctive master lock that feels like a culmination rather than simply a larger board.

Every level definition should include: stable ID, French title, short in-world note, grid dimensions, key position and charge, lock position, magnet positions and polarities, obstacles, relay/door relationships, action par, and a known solution sequence used by tests.

Do not ship a level until an automated or repeatable manual test confirms that its solution reaches the lock.

## Interface and art direction

- **Mood:** quiet after-hours museum workshop; thoughtful, tactile, a little strange.
- **Palette:** warm paper/ivory, charcoal ink, aged brass, restrained copper, and two high-contrast magnetic accents. The polarity signs and patterns must remain distinguishable without colour.
- **Texture:** subtle paper grain, engraved grid marks, brass fasteners, specimen labels, tiny serial numbers, stamped exhibit cards.
- **Typography:** a readable editorial serif for exhibit headings paired with a clean sans-serif for controls and measurements. Use locally available system fonts; do not load remote fonts.
- **Motion:** short mechanical movement, a restrained pulse ripple, a tiny key settle animation, and clear door movement. Avoid constant ambient animation.
- **Layout:** the puzzle board is the visual centre. The magnet control strip, field preview, move counter, hint, undo, restart, and level progress must remain immediately reachable.
- **Responsive:** on mobile, keep the full board visible without horizontal scrolling; move secondary information below it. Make touch targets comfortably large.

## Session flow

1. Title/intro screen with a short premise and **Commencer le service**.
2. A very short interactive tutorial integrated into the first levels.
3. Chapter/map selection that shows current-session progress.
4. Puzzle play with live field preview and deterministic pulse.
5. A compact completion card with action count, par, stars, and next level.
6. Final master-lock screen with a small closing line and option to replay.

## Tone and writing

French copy should be dry, understated, and specific. Examples of tone (do not repeat mechanically):

- « Le musée ferme à dix-huit heures. Les serrures, elles, n'ont pas reçu le mémo. »
- « Une impulsion. Pas deux. Le conservateur tient les comptes. »
- « Objet classé : probablement une clé. Fonction : contestée. »

Avoid generic praise such as “Excellent work!” after every move. Feedback should reflect the actual event: a blocked pulse, a relay click, a field cancellation, or a successful opening.

## Out of scope

- Multiplayer, global leaderboards, online saves, user accounts, cloud sync.
- AI-generated levels or AI chat.
- Backend services or remote assets.
- Monetization, ads, analytics, telemetry.
- Endless grinding or random levels that have not been verified solvable.
