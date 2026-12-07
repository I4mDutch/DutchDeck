# Adding DutchDeck buttons to your Stream Deck

Follow these steps once. After that, new buttons arrive by installing the newest release (step 3).

## Buttons

| Button | What it shows | Needs |
|---|---|---|
| **Claude Active Tasks** | One ring segment per Claude Code session (working, needs you, done) and to-do progress. Turns magenta when an agent is waiting on you. | Task hook (step 6) |
| **Claude 5-Hour Limit** | % of your 5-hour limit used, and when it resets | Status line bridge (step 5) |
| **Claude 7-Day Limit** | % of your weekly limit used, and when it resets | Status line bridge (step 5) |

## 1. What you need
- The Stream Deck app, version 6.5 or newer (Mac or Windows)
- Node.js 20 or newer, which Claude Code already needs (`node -v` to check)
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

## 3. Install DutchDeck (no building needed)
1. Download the latest plugin file:
   **https://github.com/I4mDutch/DutchDeck/releases/latest/download/com.dutch.dutchdeck.streamDeckPlugin**
2. Double-click it. The Stream Deck app opens and installs it. A **DutchDeck** category appears in the action list.

The file contains everything: the plugin and both Claude Code bridge scripts. You don't need the repo, Node build tools, or `npm run link`.

**Updating:** every change merged into `final` publishes a new release automatically (see [Releases](https://github.com/I4mDutch/DutchDeck/releases)). Download it from the same link and double-click. It replaces the old version, and your keys and settings stay.

## 4. Point Claude Code at the installed bridges
The bridges install to (on your Mac):
```
/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/
```
Your `~/.claude/settings.json` currently points at the repo folder (`/Users/caden/Keep/!DutchDeck/...`). Switch it to the installed copy, so the bridges update with every release. Replace your `statusLine` and `hooks` blocks with these. Keep `model`, `theme`, `permissions` and anything else as they are.

## 5. Turn on the usage feed (5H and 7D buttons)
```json
"statusLine": {
  "type": "command",
  "command": "node \"/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/statusline-bridge.cjs\""
},
```
The `\"` quotes are needed because "Application Support" has a space.
Already have another status line? Set the environment variable `DUTCHDECK_CHAIN` to your old command. The bridge saves the numbers, then runs your old status line so it still shows.

## 6. Turn on the task feed (Tasks button)
```json
"hooks": {
    "SessionStart":      [{ "hooks": [{ "type": "command", "command": "node \"/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/task-hook.cjs\"" }] }],
    "UserPromptSubmit":  [{ "hooks": [{ "type": "command", "command": "node \"/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/task-hook.cjs\"" }] }],
    "PreToolUse":        [{ "matcher": "AskUserQuestion", "hooks": [{ "type": "command", "command": "node \"/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/task-hook.cjs\"" }] }],
    "PostToolUse":       [{ "matcher": "*", "hooks": [{ "type": "command", "command": "node \"/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/task-hook.cjs\"" }] }],
    "PermissionRequest": [{ "matcher": "*", "hooks": [{ "type": "command", "command": "node \"/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/task-hook.cjs\"" }] }],
    "Notification":      [{ "hooks": [{ "type": "command", "command": "node \"/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/task-hook.cjs\"" }] }],
    "Elicitation":       [{ "hooks": [{ "type": "command", "command": "node \"/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/task-hook.cjs\"" }] }],
    "ElicitationResult": [{ "hooks": [{ "type": "command", "command": "node \"/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/task-hook.cjs\"" }] }],
    "Stop":              [{ "hooks": [{ "type": "command", "command": "node \"/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/task-hook.cjs\"" }] }],
    "SessionEnd":        [{ "hooks": [{ "type": "command", "command": "node \"/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/task-hook.cjs\"" }] }]
}
```
Restart any open Claude Code sessions afterward.

### Check it works
1. Quit every Claude Code session, start a new one, and **send a prompt**. The 5H/7D numbers only arrive after Claude's first reply in a session.
2. Run the checkup in Terminal:
   ```bash
   node "/Users/caden/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/bridge/doctor.cjs"
   ```
   Every line should be ✅. Each ❌ says what to fix.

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

**Which Claude sessions show up:** every Claude Code session running on your Mac. That means the terminal (`claude`), the VS Code and JetBrains extensions, and Code sessions in the Claude desktop app. They all read `~/.claude/settings.json`.
**Not included:** regular chats on claude.ai, the Claude app or mobile, and Claude Code *cloud* sessions (claude.ai/code). Cloud sessions run on Anthropic's servers and don't read your Mac's settings. Including them would need a network connection and a login, which DutchDeck avoids on purpose.

**When an agent needs you,** the key switches to attention mode: a pulsing **magenta** edge and glow, the waiting tasks' ring segments bright and everything else dimmed, the number counts how many need you, and the bottom line names the waiting task, marked `?`. It triggers when:
- Claude ends its turn by asking you something ("Do you want me to merge?")
- Claude asks a multiple-choice question
- a tool needs your approval
- an MCP server asks for input

Press the key once to see what it's asking. It goes back to normal as soon as you reply.

### Add Claude 5-Hour Limit
1. Needs: step 5 done.
2. Drag **Claude 5-Hour Limit** to the first key of the second row (under Back).
3. Test: send any prompt in Claude Code. Within a few seconds the ring fills and shows % used and the reset countdown.
4. Press to refresh right away.

### Add Claude 7-Day Limit
1. Needs: step 5 done.
2. Drag **Claude 7-Day Limit** next to the 5-Hour key.
3. Test and press behavior are the same as the 5-Hour key.

You can drag a button onto more than one key or profile. Each copy remembers its own press setting.

## Background updates (no Claude Code window needed)
The keys keep themselves current in the background:
- **5H / 7D:** every minute the plugin checks your real usage online with Anthropic, the same numbers claude.ai shows, so use from claude.ai, the desktop app or your phone shows up too. The online numbers always win over the Claude Code copy. Between checks, the countdowns tick and a window drops to 0% when it resets.
- **Tasks:** a session disappears the moment its Claude Code process closes (terminal closed, app quit).

**Keychain:** usually there's no prompt, because Claude Code saved the login with the same macOS tool DutchDeck reads it with. If macOS ever asks about *'Claude Code-credentials'*, click **Always Allow**. That's the login Claude Code already saved. DutchDeck only reads it to ask Anthropic for your usage numbers. It never saves, logs or sends it anywhere else, and no tokens are spent.

**Turn it off:** click a 5H or 7D key in the Stream Deck app and untick **Check real usage online every minute**. The setting applies to both keys. The keys then update only from Claude Code sessions.

## What pressing does
- **Tasks:** cycles from the overview to each task in detail, then back
- **5H / 7D:** refreshes right away (checks your usage online). The meta line reads *updating…* while it checks. Your key settings stay as they are.

## Troubleshooting
| You see | Fix |
|---|---|
| Key says **set up feed** / **set up hooks** | Claude Code has never run the bridge. Check the paths in steps 5 and 6, quit and restart Claude Code, then run the checkup. |
| Key says **send a prompt** | Setup is working. Send a prompt and wait for the reply. |
| No DutchDeck category | Download the latest release again and double-click it. Then fully quit the Stream Deck app (menu bar icon, then Quit) and reopen it. |
| Still `--` after a reply | Run `/status` in Claude Code. It must show your Claude account, not an API key. Then run the checkup. |
| Key says **open claude once** | Your saved login expired. Run `claude` once; it refreshes the login, and the live check works again. |
| Numbers frozen with no Claude Code open | Check the live check is ticked (see Background updates), and that you clicked Always Allow. Run the checkup. |
| Tasks stuck at 0 | Check the hook paths in step 6, then restart Claude Code |
| A finished task won't go away | Done tasks clear after 15 min. Sessions silent for 3 hours are dropped. |
| Plugin logs | `~/Library/Application Support/com.elgato.StreamDeck/Plugins/com.dutch.dutchdeck.sdPlugin/logs/` |
| Keys stopped updating after you deleted the repo folder | Your settings still point at the repo. Use the paths in steps 5 and 6. |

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

## For development only: build from source
Only needed if you're changing the code yourself:
```bash
npm install
```
```bash
npm run package
```
That makes `dist/com.dutch.dutchdeck.streamDeckPlugin`. Double-click it like a release. (`npm run link` still works for live development.)

## Privacy
The bridges write small JSON files under `~/.claude/`, and the plugin reads them. The only network call is the optional live usage check (see Background updates). It reads Claude Code's saved login and sends it only to Anthropic. No tokens are spent, and nothing is stored.
