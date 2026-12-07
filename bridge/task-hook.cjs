#!/usr/bin/env node
// Claude Code hook: records each session's status for the DutchDeck Tasks key.
// Local file writes only. No credentials, no network, no tokens.
const fs = require("fs"), os = require("os"), path = require("path");
const heartbeat = require("./heartbeat.cjs");
const DIR = process.env.DUTCHDECK_TASKS_DIR || path.join(os.homedir(), ".claude", "dutchdeck", "tasks");

let raw = "";
process.stdin.on("data", (d) => (raw += d));
process.stdin.on("end", () => {
	let e; try { e = JSON.parse(raw); } catch { return; }
	if (!e.session_id) return;
	heartbeat({ hookAt: Date.now(), hookEvent: e.hook_event_name });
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
	if (e.hook_event_name === "PostToolUse") trackTodos(t, e);
	t.folder = path.basename(e.cwd || t.folder || "session");
	t.updatedAt = Date.now();
	const tmp = file + ".tmp";
	fs.writeFileSync(tmp, JSON.stringify(t)); fs.renameSync(tmp, file);
});

// Two kinds of to-do tracking:
//  - TodoWrite (older): sends the whole list each time.
//  - TaskCreate / TaskUpdate (newer): one task per call, so we keep a per-session map.
function trackTodos(t, e) {
	const input = e.tool_input || {};
	if (e.tool_name === "TodoWrite" && Array.isArray(input.todos)) {
		t.items = Object.fromEntries(input.todos.map((x, i) => [String(i), x.status]));
	} else if (e.tool_name === "TaskCreate") {
		t.items = t.items || {};
		const id = taskId(e.tool_response) ?? `new${Object.keys(t.items).length + 1}`;
		t.items[id] = "pending";
	} else if (e.tool_name === "TaskUpdate") {
		t.items = t.items || {};
		const id = String(input.taskId ?? input.id ?? "");
		if (!id) return;
		if (input.status === "deleted") delete t.items[id];
		else t.items[id] = input.status || t.items[id] || "pending";
	} else return;
	const vals = Object.values(t.items);
	t.todos = vals.length ? { done: vals.filter((v) => v === "completed").length, total: vals.length } : undefined;
}

function taskId(r) {
	if (r == null) return null;
	if (typeof r === "object") {
		const v = r.task?.id ?? r.taskId ?? r.id;
		if (v != null) return String(v);
		r = JSON.stringify(r);
	}
	const m = String(r).match(/#\s*(\w+)|task\s+(?:id\s*:?\s*)?(\d+)/i);
	return m ? m[1] || m[2] : null;
}
