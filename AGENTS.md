# Volleyball Hitting Tracker

## Architecture

This is a static, mobile-first application built with vanilla HTML, CSS, and JavaScript and hosted on GitHub Pages. It runs without a build step, runtime dependencies, or a backend.

- `index.html` defines the game controls, team totals, player list and add form, export controls, and native player edit dialog. It loads `styles.css` and defers `app.js`.
- `styles.css` controls the responsive layout, stat button styling, and dialog. Player cards use one column on phones and two columns starting at 600 px. Live stat buttons have a minimum height of 48 px.
- `tracker-data.js` shares the state loader, migrations, and stat math between pages. `app.js` saves tracker state, handles input, and builds exports. `render()` rebuilds game and roster controls after structural changes. `updateNumbers()` refreshes counts and percentages in place during live stat entry.
- `enoch.html` and `enoch.js` display a read-only log of Enoch's saved game stats in reverse creation order, including games with zero attempts. Game records currently have no date field.

## Persistence and compatibility

- The `volleyball-tracker-v1` localStorage key stores `{ games, active, history, profiles }`. `active` is a game ID. Each game has `{ id, name, players, stats }`. A roster player has `{ id, profileId, name }` and may have `fixed: true`. Profiles have `{ id, name }` and may include the originating `gameId` for display when names overlap. Each game's `stats` maps roster player IDs to `{ k, e, a }` for kills, errors, and attempts. Missing stat entries count as zero.
- The loader supports older saves with a top-level `players` array. It copies that roster into games that lack a roster, preserving player IDs so stat references still work, and removes the legacy field from the loaded state. It normalizes missing or invalid undo history to an empty array and positions a fixed `Enoch` first in each game, reusing the existing matching player when present.
- Fresh storage starts with `Game 1` and Enoch. Data stays in the current browser and site origin. The app surfaces storage failures in its status area and advises exporting before closing.
- Saves created before profiles get a shared Enoch profile and profiles based on surviving roster IDs, including entries recoverable with Undo. Matching names across distinct roster IDs can represent different players. Existing names, IDs, and stats remain attached to their games.
- Preserve existing saves when the schema changes. Test migrations with both the current and legacy shapes and verify game IDs, roster order, player IDs, stats, active game selection, and usable undo history after reload.

## Behavior to preserve

- **Live entry.** Kill adds one kill and one attempt. Error adds one error and one attempt. Attempt adds one attempt. Hitting percentage is `(kills - errors) / attempts`, displayed as a three-decimal ratio, with an em dash for zero attempts. Team percentage uses summed counts across the active roster.
- **Games and rosters.** Users can add, rename, and switch games. Each game has its own roster and stats. New games start with only Enoch. Enoch stays first, cannot be renamed or removed, and can have his stats edited. Other players can be added, renamed, and removed. Names are checked for duplicates case-insensitively within a game.
- **Player profiles.** Adding a new player saves a reusable profile. The saved player picker adds a fresh roster entry in the current game. A roster rename applies to that game, and removing a roster entry leaves its profile available for reuse.
- **Editing, reset, and undo.** Manual counts must be nonnegative safe integers, and attempts must be at least kills plus errors. Reset clears only the selected game's stats. The persisted undo stack covers live stat entry, manual edits, player removals, and resets. Undo selects the game affected by the restored action.
- **Export.** Google Sheets copy produces tab-separated text with clipboard fallbacks. CSV export downloads a file. Both offer current game, all games, and combined player totals. Combined totals group by trimmed, case-insensitive name and calculate hitting percentage from aggregated counts. Preserve spreadsheet cell escaping and team total rows.

## Development and verification

- Prioritize fast stat entry during live games. Keep controls easy to tap and counts readable at phone widths. Preserve the in-place update path for repeated taps.
- Keep hosting free and compatible with GitHub Pages. Preserve relative asset paths so the app works under the repository path. Avoid unnecessary frameworks and dependencies.
- Bump script URL versions on both pages when changing which script owns shared declarations or when script initialization depends on new page markup. This keeps cached scripts from running against an incompatible version of the page.
- Do not commit or push without the owner's approval. Test changes before deployment.
- There is no automated test suite in this checkout. For app changes, serve the repository root locally over HTTP and open `index.html` in a browser. Use an isolated browser origin or profile for fixture data.
- Before deployment, test repeated Kill, Error, and Attempt taps and verify player and team math. Exercise game creation, renaming and switching, roster independence, Enoch's protections, manual edits and validation, removal, reset, undo across games, and persistence after reload. Test a legacy save and check both export methods in all three scopes. Verify the layout and tap targets at phone widths.

## Future roadmap

1. Extend historical game logs to other profiles and add game dates. Support formats of 2s, 3s, 4s, 6s, and 9s, divisions of men's, women's, and coed, and surfaces of indoor, grass, and beach. Older games may have unknown dates and classifications.
2. Add career statistics and performance progression graphs. Use stable profile IDs for cross-game reporting, aggregate raw counts before calculating hitting percentages, and support filtering by volleyball type and date.
