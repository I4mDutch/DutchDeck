# DutchDeck

Stream Deck plugin: Claude Code **active tasks**, plus **5-hour** and **7-day** usage keys. One shared design system (`DESIGN.md`, `src/ds.ts`).

**No tokens, no API keys, no network.** Claude Code already passes your rate-limit numbers to its status line. A tiny bridge script saves them to `~/.claude/dutchdeck-usage.json`, and the plugin reads that file.

## Setup

Full step-by-step guide: **[ADD.md](ADD.md)**.


1. Build and link the plugin:
   ```bash
   npm install
   npm run build
   npm run link
   ```
2. Point Claude Code's status line at the bridge in `~/.claude/settings.json`:
   ```json
   {
     "statusLine": { "type": "command", "command": "node /ABSOLUTE/PATH/TO/DutchDeck/bridge/statusline-bridge.cjs" }
   }
   ```
   Already have a status line? Keep it: set `DUTCHDECK_CHAIN` to your old command and the bridge forwards to it.
3. Add the task hook (same file), so the Tasks key sees every session:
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
4. Drag **Claude Active Tasks** above **Claude 5-Hour Limit** and **Claude 7-Day Limit** onto keys.

## Keys

**Tasks:** works with both to-do systems (TodoWrite, and TaskCreate/TaskUpdate). The ring splits into one segment per Claude Code session: orange (pulsing) = working, yellow = needs you, green = done (stays 15 min). The big number counts unfinished tasks. Rows show the folder and to-do progress. Press to cycle through each task in detail.

**Usage:**

- Ring turns green → amber (70%) → red (90%), with a reset countdown.
- Press a key to toggle **used** / **left**.
- Shows **stale** if Claude Code hasn't updated the numbers in 30 min (they only refresh while a session is running).
- Rate-limit data is only present for Pro/Max subscription logins.
