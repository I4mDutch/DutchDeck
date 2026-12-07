# Adding DutchDeck buttons to your Stream Deck

Follow these steps once. After that, new buttons show up after a rebuild (step 3).

## Buttons

| Button | What it shows | Needs |
|---|---|---|
| **Claude Active Tasks** | One ring segment per Claude Code session (working, needs you, done) and to-do progress | Task hook (step 5) |
| **Claude 5-Hour Limit** | % of your 5-hour limit used, and when it resets | Status line bridge (step 4) |
| **Claude 7-Day Limit** | % of your weekly limit used, and when it resets | Status line bridge (step 4) |

## 1. What you need
- The Stream Deck app, version 6.5 or newer (Mac or Windows)
- Node.js 20 or newer (`node -v` to check)
- Claude Code logged in with a Pro or Max plan. Usage numbers only exist for subscription logins.

## 2. Get the code
```bash
git clone https://github.com/I4mDutch/DutchDeck.git
```
```bash
cd DutchDeck
```
```bash
npm install
```

## 3. Build and link the plugin
```bash
npm run build
```
```bash
npm run link
```
`link` registers the plugin folder with the Stream Deck app. Quit and reopen the Stream Deck app. A **DutchDeck** category now appears in the action list on the right.

After you pull new code later, run `npm run build` again and restart the Stream Deck app.

> Prefer a one-file install? `npm run pack` makes `com.dutch.dutchdeck.streamDeckPlugin`. Double-click it to install. Repack after every update.

## 4. Turn on the usage feed (5H and 7D buttons)
Open `~/.claude/settings.json` (on Windows: `%USERPROFILE%\.claude\settings.json`) and add:
```json
{
  "statusLine": { "type": "command", "command": "node /ABSOLUTE/PATH/TO/DutchDeck/bridge/statusline-bridge.cjs" }
}
```
- Use your real path. On Windows, use forward slashes: `C:/Users/you/DutchDeck/...`
- Already have a status line? Set the environment variable `DUTCHDECK_CHAIN` to your old command. The bridge saves the numbers, then runs your old status line so it still shows.

## 5. Turn on the task feed (Tasks button)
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

## 6. Put the buttons on your deck
1. In the Stream Deck app, drag a **Folder** onto a key and name it **Claude**. Open it. The folder's top-left key is the **Back** button.
2. From the **DutchDeck** category, drag:
   - **Claude Active Tasks** to the key next to Back (top row)
   - **Claude 5-Hour Limit** and **Claude 7-Day Limit** to the row below
```
┌──────┬───────┬──────┐
│ Back │ Tasks │      │
├──────┼───────┼──────┤
│  5H  │  7D   │      │
└──────┴───────┴──────┘
```
3. Start a Claude Code session and send a prompt. The keys fill in within a few seconds.

## What pressing does
- **Tasks:** cycles from the overview to each task in detail, then back
- **5H / 7D:** switches between % used and % left

## Troubleshooting
| You see | Fix |
|---|---|
| No DutchDeck category | Run `npm run build` and `npm run link`, then fully restart the Stream Deck app |
| `--` / "no data" on 5H or 7D | Check the `statusLine` path in step 4. Make sure you're logged in with Pro or Max, not an API key. |
| "stale" on 5H or 7D | Normal when no Claude Code session has run for 30 min. It updates on your next prompt. |
| Tasks stuck at 0 | Check the hook paths in step 5, then restart Claude Code |
| A finished task won't go away | Done tasks clear after 15 min. Sessions silent for 3 hours are dropped. |
| Plugin logs | `com.dutch.dutchdeck.sdPlugin/logs/` |

## Privacy
Everything stays on your computer. The bridges write small JSON files under `~/.claude/` and the plugin reads them. No tokens, API keys, credentials or network calls.
