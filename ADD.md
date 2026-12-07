# Adding DutchDeck buttons to your Stream Deck

Follow these steps once. After that, new buttons show up after a rebuild (step 4).

## Buttons

| Button | What it shows | Needs |
|---|---|---|
| **Claude Active Tasks** | One ring segment per Claude Code session (working, needs you, done) and to-do progress | Task hook (step 6) |
| **Claude 5-Hour Limit** | % of your 5-hour limit used, and when it resets | Status line bridge (step 5) |
| **Claude 7-Day Limit** | % of your weekly limit used, and when it resets | Status line bridge (step 5) |

## 1. What you need
- The Stream Deck app, version 6.5 or newer (Mac or Windows)
- Node.js 20 or newer (`node -v` to check)
- Git
- A Claude **Pro or Max** subscription. Usage numbers only exist for subscription logins.

## 2. Link Claude Code to your Claude account
The buttons read what Claude Code reports about *your* account, so Claude Code must be installed and logged in with your subscription.

1. Install Claude Code:
   ```bash
   npm install -g @anthropic-ai/claude-code
   ```
2. Start it in any folder:
   ```bash
   claude
   ```
3. On first run it asks how to log in. Choose **Claude account (Pro/Max subscription)** and finish the login in your browser. Already logged in some other way? Type `/login` inside Claude Code to switch.
4. Check it worked: type `/status` inside Claude Code. It should show your Claude account, **not** an API key. If `ANTHROPIC_API_KEY` is set in your environment, Claude Code uses that instead and the usage buttons stay empty. Unset it.

How the link works: DutchDeck never sees your password, login token or API key. Claude Code hands its own status data to two small scripts (steps 5 and 6), the scripts write it to files under `~/.claude/`, and the Stream Deck plugin reads those files. Nothing leaves your computer and no tokens are spent.

## 3. Get the code
```bash
git clone https://github.com/I4mDutch/DutchDeck.git
```
```bash
cd DutchDeck
```
```bash
npm install
```

## 4. Build and link the plugin
```bash
npm run build
```
```bash
npm run link
```
`link` registers the plugin folder with the Stream Deck app. Quit and reopen the Stream Deck app. A **DutchDeck** category now appears in the action list on the right.

After you pull new code later, run `npm run build` again and restart the Stream Deck app.

> Prefer a one-file install? `npm run pack` makes `com.dutch.dutchdeck.streamDeckPlugin`. Double-click it to install. Repack after every update.

## 5. Turn on the usage feed (5H and 7D buttons)
Open `~/.claude/settings.json` (on Windows: `%USERPROFILE%\.claude\settings.json`) and add:
```json
{
  "statusLine": { "type": "command", "command": "node /ABSOLUTE/PATH/TO/DutchDeck/bridge/statusline-bridge.cjs" }
}
```
- Use your real path. On Windows, use forward slashes: `C:/Users/you/DutchDeck/...`
- Already have a status line? Set the environment variable `DUTCHDECK_CHAIN` to your old command. The bridge saves the numbers, then runs your old status line so it still shows.

## 6. Turn on the task feed (Tasks button)
In the same file, add a `hooks` section. If you already have one, add these entries to it instead of replacing it.
```json
{
  "hooks": {
    "SessionStart":     [{ "hooks": [{ "type": "command", "command": "node /ABSOLUTE/PATH/TO/DutchDeck/bridge/task-hook.cjs" }] }],
    "UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "node /ABSOLUTE/PATH/TO/DutchDeck/bridge/task-hook.cjs" }] }],
    "PostToolUse":      [{ "matcher": "*", "hooks": [{ "type": "command", "command": "node /ABSOLUTE/PATH/TO/DutchDeck/bridge/task-hook.cjs" }] }],
    "Notification":     [{ "hooks": [{ "type": "command", "command": "node /ABSOLUTE/PATH/TO/DutchDeck/bridge/task-hook.cjs" }] }],
    "Stop":             [{ "hooks": [{ "type": "command", "command": "node /ABSOLUTE/PATH/TO/DutchDeck/bridge/task-hook.cjs" }] }],
    "SessionEnd":       [{ "hooks": [{ "type": "command", "command": "node /ABSOLUTE/PATH/TO/DutchDeck/bridge/task-hook.cjs" }] }]
  }
}
```
Already-open Claude Code sessions pick this up after a restart.

## 7. Put the buttons on your deck

### Make the Claude folder
1. In the Stream Deck app, select your device at the top.
2. From the **Stream Deck** category on the right, drag **Folder** onto an empty key. Name it **Claude**.
3. Click the folder to open it. Its top-left key is the **Back** button. Leave it there.

Target layout (15-key Stream Deck; on other sizes keep the same order):
```
┌──────┬───────┬──────┬──────┬──────┐
│ Back │ Tasks │      │      │      │
├──────┼───────┼──────┼──────┼──────┤
│  5H  │  7D   │      │      │      │
├──────┼───────┼──────┼──────┼──────┤
│      │       │      │      │      │
└──────┴───────┴──────┴──────┴──────┘
```

### Add Claude Active Tasks
1. Needs: step 6 done.
2. Open the **DutchDeck** category and drag **Claude Active Tasks** to the key right of Back.
3. Test: start Claude Code in two different folders and send a prompt in each. The ring splits into two orange segments and the number shows 2.
4. Press the key to step through each task. Press until you return to the overview.

### Add Claude 5-Hour Limit
1. Needs: step 5 done.
2. Drag **Claude 5-Hour Limit** to the first key of the second row (under Back).
3. Test: send any prompt in Claude Code. Within a few seconds the ring fills and shows % used and the reset countdown.
4. Press to switch between % used and % left.

### Add Claude 7-Day Limit
1. Needs: step 5 done.
2. Drag **Claude 7-Day Limit** next to the 5-Hour key.
3. Test and press behavior are the same as the 5-Hour key.

You can drag a button onto more than one key or profile. Each copy remembers its own press setting.

## What pressing does
- **Tasks:** cycles from the overview to each task in detail, then back
- **5H / 7D:** switches between % used and % left

## Troubleshooting
| You see | Fix |
|---|---|
| No DutchDeck category | Run `git pull`, `npm run build`, `npm run validate` (must say *Validation successful*), then `npm run link`, then fully quit the Stream Deck app (menu bar icon, then Quit) and reopen it |
| `--` / "no data" on 5H or 7D | Check the `statusLine` path in step 5. Make sure you're logged in with Pro or Max, not an API key. |
| "stale" on 5H or 7D | Normal when no Claude Code session has run for 30 min. It updates on your next prompt. |
| Tasks stuck at 0 | Check the hook paths in step 6, then restart Claude Code |
| A finished task won't go away | Done tasks clear after 15 min. Sessions silent for 3 hours are dropped. |
| Plugin logs | `com.dutch.dutchdeck.sdPlugin/logs/` |

## Updating CLAUDE.md when you add buttons later
`CLAUDE.md` is the rulebook Claude Code reads before changing this project. Whenever a new button is added, whether it's for Claude Code or another tool (Spotify, GitHub, a timer, your calendar):

1. **Ask Claude to follow the checklist.** For example: *"Add a Spotify now-playing button. Follow CLAUDE.md."* The "Adding a button" checklist there makes Claude update the code, tests, `ADD.md`, `README.md` and the preview together.
2. **Check that CLAUDE.md was updated if anything new appeared.** It must change when:
   - a new tool is supported: add it under **Layout** (its bridge script and reader) and note how it's fed data
   - a new design token or shape is added to `src/ds.ts` (for example a brand color for the new tool): note it, and update `DESIGN.md`
   - a new rule was agreed (for example "this button may use the network"): add it under **Rules**
3. **Check ADD.md got the matching section:** a row in the Buttons table, a "Turn on the … feed" setup step if the tool needs one (where to put the bridge in *that* tool's settings), an "Add …" subsection in step 7 with its spot on the layout, and troubleshooting rows.
4. **Keep the "no tokens, no secrets" rule** unless you decide otherwise. If a button truly needs an account login, CLAUDE.md should say which button, why, and where the credential lives.

Quick prompt to keep both files in sync after any change:
```
Review CLAUDE.md and ADD.md against the current code and buttons. Update anything out of date.
```

## Privacy
Everything stays on your computer. The bridges write small JSON files under `~/.claude/` and the plugin reads them. No tokens, API keys, credentials or network calls.
