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
	const set = (status, ask) => {
		if (t.status !== status) t.since = Date.now();
		t.status = status;
		if (status === "waiting") t.ask = clip(ask || t.ask || "Needs your input"); else delete t.ask;
	};
	const input = e.tool_input || {};
	switch (e.hook_event_name) {
		case "SessionStart": set("idle"); break;
		case "UserPromptSubmit": case "ElicitationResult": set("working"); break;
		case "PreToolUse":
			if (e.tool_name === "AskUserQuestion") set("waiting", input.questions?.[0]?.question || input.question);
			else if (t.status !== "waiting") set("working");
			break;
		case "PostToolUse": case "SubagentStop": set("working"); break;
		case "PermissionRequest": set("waiting", `Approve ${e.tool_name || "tool"}?`); break;
		case "Elicitation": set("waiting", e.message || "Input requested"); break;
		case "Notification":
			// idle_prompt fires on every finished session after 60s, so it is not a "needs you" signal.
			if (NEEDS_YOU.has(e.notification_type) || (!e.notification_type && /permission|waiting|input/i.test(e.message || ""))) set("waiting", e.message);
			break;
		case "Stop": {
			const q = question(e.last_assistant_message);
			q ? set("waiting", q) : set("done");
			break;
		}
	}
	if (e.hook_event_name === "PostToolUse") trackTodos(t, e);
	t.folder = path.basename(e.cwd || t.folder || "session");
	if (!t.pid) { const pid = claudePid(); if (pid) t.pid = pid; }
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

const NEEDS_YOU = new Set(["permission_prompt", "elicitation_dialog", "elicitation_url_dialog", "agent_needs_input"]);
const clip = (x) => { x = String(x).replace(/\s+/g, " ").trim(); return x.length > 140 ? x.slice(0, 139) + "…" : x; };

/** If Claude's final message ends by asking you something, return that question. */
function question(msg) {
	if (!msg || typeof msg !== "string") return null;
	const text = msg.replace(/```[\s\S]*?```/g, " ").trim();
	const tail = text.split(/\n+/).map((l) => l.trim()).filter(Boolean).slice(-3).join(" ");
	const sentences = tail.match(/[^.!?]+[.!?]*/g) || [];
	const last = (sentences.pop() || "").trim();
	if (last.endsWith("?")) return last;
	if (/\b(should I|want me to|would you like|shall I|let me know (if|whether|which)|which (one|option) do you)\b/i.test(tail)) return last || tail;
	return null;
}

/**
 * The Claude Code process that ran this hook, so the plugin can drop the task the moment
 * that process exits (terminal closed, app quit) without waiting for a timeout.
 * Walks up past any shell. Returns null if it can't tell, and the plugin falls back to timeouts.
 */
function claudePid() {
	if (process.platform === "win32") return null;
	const { execFileSync } = require("child_process");
	let pid = process.ppid;
	for (let i = 0; i < 4 && pid > 1; i++) {
		let out;
		try { out = execFileSync("ps", ["-o", "ppid=,comm=", "-p", String(pid)], { encoding: "utf8", timeout: 2000 }).trim(); } catch { return null; }
		const m = out.match(/^(\d+)\s+(.*)$/);
		if (!m) return null;
		const name = path.basename(m[2]).replace(/^-/, "");
		if (!/^(sh|bash|zsh|dash|fish|env)$/.test(name)) return pid;
		pid = Number(m[1]);
	}
	return null;
}
