# DutchDeck: notes for Claude

Stream Deck plugin (Elgato SDK v2, TypeScript, Node 20). Buttons show live info from tools on Dutch's computer. Claude Code is the first source, not the only one.

## Layout
- `src/plugin.ts`: registers every action
- `src/actions/`: one file per button (or family of buttons)
- `src/ds.ts`: **the design system**. Tokens, tile, type, the 270° arc and segmented ring. See `DESIGN.md`.
- `src/render*.ts`: turn data into a key image using only `ds.ts` primitives
- `src/*-file.ts`: read the local data files the bridges write
- `bridge/`: small CommonJS scripts that other tools call (Claude Code status line, hooks). They write JSON under `~/.claude/` (or the tool's own folder).
- `com.dutch.dutchdeck.sdPlugin/manifest.json`: action list shown in the Stream Deck app
- `test/`: `node --test` tests for the bridges

## Commands
- `npm run build`, `npm run typecheck`, `npm test`, `npm run validate`. All four must pass before any commit. CI runs the same.
- `npm run link` registers the plugin with the Stream Deck app. `npm run watch` rebuilds and restarts it.

## Rules
1. **No tokens, no secrets, no network by default.** Data comes from local files a bridge writes, or from the tool's own local state. Only add a network call or a credential if Dutch asks, and say so in the PR.
2. **Manifest images:** the plugin `Icon` must be PNG (`plugin.png` + `plugin@2x.png`). Action and category icons may be SVG. A bad manifest makes the Stream Deck app silently skip the whole plugin.
3. **Every key uses `src/ds.ts`.** No hard-coded colors, fonts or ring math in renderers. If a new button needs something the system lacks, add it to `ds.ts` and document it in `DESIGN.md`.
4. **Color means status.** `ok` green, `warn` yellow, `hot` orange, `max` red. A source's brand accent (like `claude` orange) is for its labels and its "in progress" state only.
5. **Bridges must be tolerant.** Accept missing fields and alternate field names, write atomically (tmp file, then rename), and never throw on bad input.
6. **Preview before shipping.** Render new states to PNG with Playwright and look at them at real key size (144×144).

## Adding a button (any tool, not just Claude Code)
Do all of these in the same change:
1. **Data:** pick the cheapest local source (the tool's hook, plugin API, CLI output or log file). Write a bridge in `bridge/` if the tool needs to push data out. Add a reader in `src/`.
2. **Tests:** cover the bridge in `test/`.
3. **Render:** build the key from `ds.ts`. Reuse the arc or segmented ring so it matches the family.
4. **Action:** add a class in `src/actions/`, register it in `src/plugin.ts`, add it to `manifest.json` with UUID `com.dutch.dutchdeck.<name>`.
5. **Docs (required):**
   - `ADD.md`: a row in the Buttons table; if the tool needs linking or a feed, a numbered setup step ("Link <tool>" / "Turn on the <tool> feed") placed before step "Put the buttons on your deck", renumbering later steps and every "step N" reference; an "Add <button>" subsection (needs, where on the layout, how to test, what pressing does); and troubleshooting rows.
   - Keep the "Updating CLAUDE.md when you add buttons later" section of `ADD.md` true to this file.
   - `README.md`: one line under Keys.
   - `DESIGN.md`: only if the design system changed.
   - This file: update the layout list if new folders or patterns appeared.
6. **Preview:** regenerate `preview.png`.

If a tool is not Claude Code, give it its own setup section in `ADD.md` (for example "Turn on the Spotify feed") and its own brand accent token in `ds.ts`.
