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
- `bridge/doctor.cjs`: checkup Dutch runs in Terminal. Extend it for every new bridge.
- `bridge/heartbeat.cjs`: bridges record that they ran (`~/.claude/dutchdeck/status.json`), so keys can say why they're empty
- `src/live-usage.ts`: the opt-in live usage check. `com.dutch.dutchdeck.sdPlugin/ui/`: key settings panels (sdpi-components, bundled locally)
- `test/`: `node --test` tests for the bridges

## Commands
- `npm run build`, `npm run typecheck`, `npm test`, `npm run validate`. All four must pass before any commit. CI runs the same.
- `npm run package` makes the installable file in `dist/`. `npm run link` / `npm run watch` are for live development only.

## Delivering changes (default, every time a new version is made)
Dutch installs DutchDeck from the packaged file and never builds it locally. After any code change:
1. Run `npm run typecheck`, `npm test` and `npm run package` (build, validate and pack into `dist/com.dutch.dutchdeck.streamDeckPlugin`).
2. Open a PR into `final` and merge once CI passes. `.github/workflows/release.yml` then publishes the file as the latest GitHub Release (the download link in `ADD.md` step 3). Download the release asset to confirm it.
3. **Send that file to Dutch in the chat** so they can double-click to install or update. Never tell them to run `npm run link` or build.
4. **Claude Code config, every version:** ask Dutch to paste their current `~/.claude/settings.json` *first*. Then reply with the complete revised file, keeping every unrelated setting they have, with the DutchDeck `statusLine` and `hooks` updated to this version. Say plainly whether anything changed. Do this even when nothing changed, so their config is confirmed. Keep `ADD.md` steps 5 and 6 identical to what you give them.
5. Bridge scripts in `bridge/` are copied into the plugin at build time. Dutch's settings point at the installed copy, so keep bridge filenames stable.

Dutch's machine: macOS, user `caden`. Installed plugin folder: `/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/`.

## Rules
1. **No tokens, no secrets, no network by default.** Data comes from local files a bridge writes, or from the tool's own local state. Only add a network call or a credential if Dutch asks, and say so in the PR.
   - **Approved exception (Dutch chose it):** `src/live-usage.ts` reads Claude Code's saved login (Keychain `Claude Code-credentials` or `~/.claude/.credentials.json`) and calls Anthropic's usage endpoint every minute (5 min after a 429), writing `~/.claude/dutchdeck/live-usage.json`, which wins over the status line copy while under 10 min old; toggled by global setting `liveUsage` (default on). The token stays in memory: never log, store or send it anywhere else. Never refresh the login yourself.
   - **Keys must update with no Claude Code open.** Countdowns tick, expired windows show 0%, and tasks whose Claude process exited drop at once (`pid` liveness).
2. **Manifest images:** the plugin `Icon` must be PNG (`plugin.png` + `plugin@2x.png`). Action and category icons may be SVG. A bad manifest makes the Stream Deck app silently skip the whole plugin.
3. **Waiting on Dutch is top priority.** Anything that needs Dutch's input uses the reserved `ask` color and attention mode (see `DESIGN.md`), and sorts first.
4. **Every key uses `src/ds.ts`.** No hard-coded colors, fonts or ring math in renderers. If a new button needs something the system lacks, add it to `ds.ts` and document it in `DESIGN.md`.
5. **Color means status.** `ok` green, `warn` yellow, `hot` orange, `max` red. A source's brand accent (like `claude` orange) is for its labels and its "in progress" state only.
6. **Empty keys explain themselves.** Never show a blank key. Use the heartbeat to say what's missing ("set up feed", "send a prompt").
7. **Bridges must be tolerant.** Accept missing fields and alternate field names, write atomically (tmp file, then rename), and never throw on bad input.
8. **Preview before shipping.** Render new states to PNG with Playwright and look at them at real key size (144×144).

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
7. **Deliver:** follow "Delivering changes" above. Package the file and send it to Dutch.

If a tool is not Claude Code, give it its own setup section in `ADD.md` (for example "Turn on the Spotify feed") and its own brand accent token in `ds.ts`.
