import { arc, C, dot, hero, key, segments, T, text } from "./ds";
import type { Status, Task } from "./tasks-file";

export const STATUS: Record<Status, { color: string; word: string }> = {
	working: { color: C.claude, word: "WORKING" },
	waiting: { color: C.ask, word: "NEEDS YOU" },
	done: { color: C.ok, word: "DONE" },
	idle: { color: C.ink3, word: "IDLE" },
};

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const wave = (phase: number) => 0.5 + 0.5 * Math.sin(phase);
const pulse = (phase: number) => 0.6 + 0.4 * wave(phase);
function elapsed(since: number) {
	const m = Math.floor((Date.now() - since) / 60000);
	return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}
function wrap(s: string, width: number, lines: number): string[] {
	const out: string[] = [];
	let cur = "";
	for (const w of s.split(" ")) {
		if ((cur + " " + w).trim().length > width) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim();
		if (out.length === lines) break;
	}
	if (out.length < lines && cur) out.push(cur);
	if (out.join(" ").length < s.length) out[out.length - 1] = clip(out[out.length - 1] + "…", width);
	return out.slice(0, lines);
}

/**
 * Overview: the same dial, one segment per task (the only color). White count, what it counts
 * inside the dial, and the task that matters most (list is sorted, waiting first) in the gap.
 * Attention: magenta edge pulses, waiting segments bright, the rest dimmed, count in `ask`.
 */
export function renderTasks(tasks: Task[], phase: number, hooked = true): string {
	const waiting = tasks.filter((t) => t.status === "waiting").length;
	const active = tasks.filter((t) => t.status !== "done").length;
	const alert = waiting > 0;
	const ring = segments(tasks.map((t) => ({
		color: STATUS[t.status].color,
		opacity: alert ? (t.status === "waiting" ? 1 : 0.25) : t.status === "working" ? pulse(phase) : 1,
	})));
	const n = alert ? waiting : active;
	let body = ring +
		hero(72, 80, String(n), "", alert ? C.ask : active ? C.ink : C.ink3) +
		text(72, 104, alert ? "waiting" : active === 1 ? "task" : "tasks", { fill: alert ? C.ask : C.ink2 });
	if (!tasks.length) {
		return key(body + text(72, 130, hooked ? "all clear" : "set up hooks", { fill: hooked ? C.ink3 : C.warn }));
	}
	const top = tasks[0], s = STATUS[top.status];
	const name = clip(top.folder, 10);
	const w = name.length * 9; // approx width at 16/600
	body += dot(72 - w / 2 - 4, 125, s.color, top.status === "working" ? pulse(phase) : 1) +
		text(72 + 6, 130, name, { fill: top.status === "waiting" ? C.ink : C.ink2 });
	return key(body, alert ? wave(phase * 1.5) : undefined);
}

/** Detail: one task. A waiting task shows what Claude is asking, left-aligned like a message. */
export function renderTask(t: Task, index: number, total: number, phase: number): string {
	const s = STATUS[t.status];
	if (t.status === "waiting") {
		const lines = wrap(t.ask || "Needs your input", 12, 3);
		return key(
			dot(24, 31, C.ask) + text(34, 36, clip(t.folder, 9), { fill: C.ask, anchor: "start" }) +
			lines.map((l, i) => text(20, 66 + i * 21, l, { weight: 500, fill: C.ink, anchor: "start" })).join("") +
			text(20, 126, `${elapsed(t.since)} · ${index + 1} of ${total}`, { fill: C.ink3, anchor: "start" }),
			wave(phase * 1.5),
		);
	}
	const frac = t.todos?.total ? t.todos.done / t.todos.total : 1;
	return key(
		arc(frac, s.color, t.status === "working" ? pulse(phase) : 1) +
		hero(72, 80, t.todos ? `${t.todos.done}/${t.todos.total}` : elapsed(t.since), "", C.ink, t.todos ? T.hero : 34) +
		text(72, 104, t.todos ? "to-dos" : s.word.toLowerCase(), { fill: t.todos ? C.ink2 : s.color }) +
		text(72, 130, clip(t.folder, 11), { fill: C.ink2 }),
	);
}
