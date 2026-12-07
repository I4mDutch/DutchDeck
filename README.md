# DutchDeck

Stream Deck plugin: Claude Code **5-hour** and **7-day** usage keys.

**No tokens, no API keys, no network.** Claude Code already passes your rate-limit numbers to its status line. A tiny bridge script saves them to `~/.claude/dutchdeck-usage.json`, and the plugin reads that file.

## Setup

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
3. Drag **Claude 5-Hour Limit** and **Claude 7-Day Limit** onto keys.

## Keys

- Ring turns green → amber (70%) → red (90%), with a reset countdown.
- Press a key to toggle **used** / **left**.
- Shows **stale** if Claude Code hasn't updated the numbers in 30 min (they only refresh while a session is running).
- Rate-limit data is only present for Pro/Max subscription logins.
