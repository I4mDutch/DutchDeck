#!/usr/bin/env node
// Claude Code hook: records each session's status for the DutchDeck Tasks key.
// Local file writes only. No credentials, no network, no tokens.
const fs = require("fs"), os = require("os"), path = require("path");
const DIR = process.env.DUTCHDECK_TASKS_DIR || path.join(os.homedir(), ".claude", "dutchdeck", "tasks");

let raw = "";
process.stdin.on("data", (d) => (raw += d));
process.stdin.on("end", () => {
	let e; try { e = JSON.parse(raw); } catch { return; }
	if (!e.session_id) return;
	fs.mkdirSync(DIR, { recursive: true });
	const file = path.join(DIR, e.session_id.replace(/[^\w-]/g, "") + ".json");
	if (e.hook_event_name === "SessionEnd") { try { fs.unlinkSync(file); } catch {} return; }

	let t = {}; try { t = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
	const set = (status) => { if (t.status !== status) t.since = Date.now(); t.status = status; };
	switch (e.hook_event_name) {
		case "SessionStart": set("idle"); break;
		case "UserPromptSubmit": case "PreToolUse": case "PostToolUse": case "SubagentStop": set("working"); break;
		case "Notification": set("waiting"); break;
		case "Stop": set("done"); break;
	}
	if (e.hook_event_name === "PostToolUse" && e.tool_name === "TodoWrite" && Array.isArray(e.tool_input?.todos)) {
		const todos = e.tool_input.todos;
		t.todos = { done: todos.filter((x) => x.status === "completed").length, total: todos.length };
	}
	t.folder = path.basename(e.cwd || t.folder || "session");
	t.updatedAt = Date.now();
	const tmp = file + ".tmp";
	fs.writeFileSync(tmp, JSON.stringify(t)); fs.renameSync(tmp, file);
});
