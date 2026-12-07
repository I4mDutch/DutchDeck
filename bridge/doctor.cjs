#!/usr/bin/env node
// Checkup: run `node doctor.cjs` in Terminal to see why a DutchDeck key is empty.
const fs = require("fs"), os = require("os"), path = require("path");
const home = os.homedir();
const ok = (m) => console.log("  ✅ " + m), bad = (m) => console.log("  ❌ " + m), info = (m) => console.log("     " + m);
const ago = (t) => { const s = Math.round((Date.now() - t) / 1000); return s < 90 ? `${s}s ago` : s < 5400 ? `${Math.round(s / 60)}m ago` : `${Math.round(s / 3600)}h ago`; };
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return e.code === "ENOENT" ? undefined : { __error: e.message }; } };

console.log("\nDutchDeck doctor\n");
console.log("Claude Code settings (~/.claude/settings.json)");
const settings = read(path.join(home, ".claude", "settings.json"));
const scriptOf = (cmd) => { const m = /node\s+(?:"([^"]+)"|(\S+))/.exec(cmd || ""); return m && (m[1] || m[2]); };
if (!settings) bad("settings.json not found");
else if (settings.__error) bad("settings.json is not valid JSON: " + settings.__error);
else {
	const sl = scriptOf(settings.statusLine?.command);
	if (!sl) bad("no statusLine command pointing at statusline-bridge.cjs");
	else if (!fs.existsSync(sl)) bad("statusLine script not found: " + sl);
	else ok("statusLine -> " + sl);
	for (const ev of ["SessionStart", "UserPromptSubmit", "PreToolUse", "PostToolUse", "PermissionRequest", "Notification", "Elicitation", "ElicitationResult", "Stop", "SessionEnd"]) {
		const cmd = settings.hooks?.[ev]?.flatMap((h) => h.hooks || []).map((h) => h.command).find((c) => /task-hook\.cjs/.test(c || ""));
		const f = scriptOf(cmd);
		if (!f) bad(`hook ${ev}: missing`);
		else if (!fs.existsSync(f)) bad(`hook ${ev}: script not found: ${f}`);
		else ok(`hook ${ev}`);
	}
	if (process.env.ANTHROPIC_API_KEY) bad("ANTHROPIC_API_KEY is set: Claude Code uses the API key, so there are no 5H/7D limits to show");
}

console.log("\nBridges");
const st = read(path.join(home, ".claude", "dutchdeck", "status.json")) || {};
if (!st.statuslineAt) { bad("status line bridge has never run"); info("Restart Claude Code after editing settings, then send a prompt."); }
else {
	ok("status line bridge ran " + ago(st.statuslineAt));
	if (!st.statuslineHasLimits) { bad("but Claude Code sent no rate limits"); info("They appear after the first reply in a session, and only on a Pro/Max/Ultra login (check /status)."); }
}
if (!st.hookAt) { bad("task hook has never run"); info("Restart Claude Code after editing settings. If it still won't run, open /hooks in Claude Code to check they're loaded."); }
else ok(`task hook ran ${ago(st.hookAt)} (${st.hookEvent})`);

if (st.liveAt) {
	const r = st.liveResult;
	(r === "ok" ? ok : bad)(`live usage check ${ago(st.liveAt)}: ${r}`);
	if (r === "no-login") info("No Claude Code login found. Run `claude` and log in with your Claude account.");
	if (r === "expired") info("Login expired. Open `claude` once; it refreshes the login.");
	if (r === "rate-limited") info("Anthropic asked to slow down. The plugin waits 5 min, then goes back to every minute.");
	if (r === "error") info("Network or Keychain problem. If macOS asked to allow Keychain access, choose Always Allow.");
} else info("live usage check hasn't run yet (it runs while a 5H/7D key is on screen)");

console.log("\nData the keys read");
const live = read(path.join(home, ".claude", "dutchdeck", "live-usage.json"));
if (live) ok(`online: 5H ${live.fiveHour ? Math.round(live.fiveHour.usedPct) + "%" : "--"}, 7D ${live.sevenDay ? Math.round(live.sevenDay.usedPct) + "%" : "--"} (updated ${ago(live.updatedAt)}). The keys use this while it's under 10 min old.`);
const u = read(path.join(home, ".claude", "dutchdeck-usage.json"));
if (!u) info("no status line copy yet");
else ok(`usage: 5H ${u.fiveHour ? Math.round(u.fiveHour.usedPct) + "%" : "--"}, 7D ${u.sevenDay ? Math.round(u.sevenDay.usedPct) + "%" : "--"} (updated ${ago(u.updatedAt)})`);
const dir = path.join(home, ".claude", "dutchdeck", "tasks");
const tasks = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
tasks.length ? ok(`${tasks.length} task file(s)`) : info("no task files (normal when no session is open)");
console.log("");
