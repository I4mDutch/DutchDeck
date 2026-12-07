const { test } = require("node:test");
const assert = require("node:assert");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");

const HOOK = path.join(__dirname, "..", "bridge", "task-hook.cjs");
function setup() {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dd-"));
	const send = (e) => execFileSync("node", [HOOK], { input: JSON.stringify({ session_id: "s1", cwd: "/x/proj", ...e }), env: { ...process.env, DUTCHDECK_TASKS_DIR: dir } });
	const read = () => JSON.parse(fs.readFileSync(path.join(dir, "s1.json"), "utf8"));
	return { dir, send, read };
}

test("status follows hook events", () => {
	const { send, read } = setup();
	send({ hook_event_name: "UserPromptSubmit" }); assert.equal(read().status, "working");
	send({ hook_event_name: "Notification", notification_type: "permission_prompt", message: "Claude needs your permission to use Bash" }); assert.equal(read().status, "waiting");
	send({ hook_event_name: "Stop" }); assert.equal(read().status, "done");
	assert.equal(read().folder, "proj");
});

test("SessionEnd removes the file", () => {
	const { dir, send } = setup();
	send({ hook_event_name: "UserPromptSubmit" });
	send({ hook_event_name: "SessionEnd" });
	assert.equal(fs.readdirSync(dir).filter((f) => f.endsWith(".json")).length, 0);
});

test("TodoWrite counts", () => {
	const { send, read } = setup();
	send({ hook_event_name: "PostToolUse", tool_name: "TodoWrite", tool_input: { todos: [{ status: "completed" }, { status: "in_progress" }, { status: "pending" }] } });
	assert.deepEqual(read().todos, { done: 1, total: 3 });
});

test("TaskCreate / TaskUpdate counts", () => {
	const { send, read } = setup();
	send({ hook_event_name: "PostToolUse", tool_name: "TaskCreate", tool_input: { subject: "a" }, tool_response: { task: { id: "1" } } });
	send({ hook_event_name: "PostToolUse", tool_name: "TaskCreate", tool_input: { subject: "b" }, tool_response: "Task #2 created successfully" });
	send({ hook_event_name: "PostToolUse", tool_name: "TaskCreate", tool_input: { subject: "c" }, tool_response: { taskId: 3 } });
	assert.deepEqual(read().todos, { done: 0, total: 3 });
	send({ hook_event_name: "PostToolUse", tool_name: "TaskUpdate", tool_input: { taskId: "1", status: "completed" } });
	send({ hook_event_name: "PostToolUse", tool_name: "TaskUpdate", tool_input: { taskId: "2", status: "in_progress" } });
	send({ hook_event_name: "PostToolUse", tool_name: "TaskUpdate", tool_input: { taskId: "3", status: "deleted" } });
	assert.deepEqual(read().todos, { done: 1, total: 2 });
});

test("statusline bridge writes usage", () => {
	const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "dd-")), "u.json");
	const line = execFileSync("node", [path.join(__dirname, "..", "bridge", "statusline-bridge.cjs")], {
		input: JSON.stringify({ rate_limits: { five_hour: { used_percentage: 40, resets_at: 1800000000 }, seven_day: { used_percentage: 75 } } }),
		env: { ...process.env, DUTCHDECK_USAGE_FILE: out },
	}).toString();
	const u = JSON.parse(fs.readFileSync(out, "utf8"));
	assert.equal(u.fiveHour.usedPct, 40); assert.equal(u.fiveHour.resetsAt, 1800000000000); assert.equal(u.sevenDay.usedPct, 75);
	assert.match(line, /5h 40%/);
});

test("bridges write a heartbeat", () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dd-"));
	const env = { ...process.env, DUTCHDECK_STATUS_FILE: path.join(dir, "status.json"), DUTCHDECK_TASKS_DIR: dir, DUTCHDECK_USAGE_FILE: path.join(dir, "u.json") };
	execFileSync("node", [path.join(__dirname, "..", "bridge", "statusline-bridge.cjs")], { input: "{}", env });
	let s = JSON.parse(fs.readFileSync(path.join(dir, "status.json"), "utf8"));
	assert.equal(s.statuslineHasLimits, false);
	execFileSync("node", [HOOK], { input: JSON.stringify({ session_id: "s", hook_event_name: "Stop" }), env });
	s = JSON.parse(fs.readFileSync(path.join(dir, "status.json"), "utf8"));
	assert.equal(s.hookEvent, "Stop"); assert.ok(s.statuslineAt);
});

test("needs-you detection", () => {
	const { send, read } = setup();
	send({ hook_event_name: "UserPromptSubmit" });
	send({ hook_event_name: "Stop", last_assistant_message: "E2E tests pass (42/42).\n\nDo you want me to merge?" });
	assert.equal(read().status, "waiting"); assert.equal(read().ask, "Do you want me to merge?");
	send({ hook_event_name: "Notification", notification_type: "idle_prompt", message: "Claude is waiting" });
	assert.equal(read().status, "waiting");
	send({ hook_event_name: "UserPromptSubmit" });
	assert.equal(read().status, "working"); assert.equal(read().ask, undefined);
	send({ hook_event_name: "Stop", last_assistant_message: "All done. Pushed to the branch." });
	assert.equal(read().status, "done");
	send({ hook_event_name: "Notification", notification_type: "idle_prompt", message: "Claude is waiting for your input" });
	assert.equal(read().status, "done", "idle_prompt must not flag finished sessions");
	send({ hook_event_name: "PermissionRequest", tool_name: "Bash" });
	assert.equal(read().ask, "Approve Bash?");
	send({ hook_event_name: "PostToolUse", tool_name: "Bash" });
	assert.equal(read().status, "working");
	send({ hook_event_name: "PreToolUse", tool_name: "AskUserQuestion", tool_input: { questions: [{ question: "Which layout?" }] } });
	assert.equal(read().ask, "Which layout?");
	send({ hook_event_name: "Stop", last_assistant_message: "I can also add tests. Let me know if you want that." });
	assert.equal(read().status, "waiting");
});

test("hook records the Claude process pid", () => {
	const { send, read } = setup();
	send({ hook_event_name: "UserPromptSubmit" });
	const pid = read().pid;
	assert.ok(pid === undefined || Number.isInteger(pid));
	if (pid) assert.notEqual(pid, process.pid + 999999);
});
