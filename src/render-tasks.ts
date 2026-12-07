import { arc, C, hero, key, segments, T, text } from "./ds";
import type { Status, Task } from "./tasks-file";

export const STATUS: Record<Status, { color: string; word: string }> = {
	working: { color: C.claude, word: "WORKING" },
	waiting: { color: C.ask, word: "NEEDS YOU" },
	done: { color: C.ok, word: "DONE" },
	idle: { color: C.ink3, word: "IDLE" },
};

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const wave = (phase: number) => 0.5 + 0.5 * Math.sin(phase);
const pulse = (phase: number) => 0.45 + 0.55 * wave(phase);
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
 * Overview, sized for a real key: segmented ring (one segment per task), a big count,
 * and one line naming the task that matters most (list is pre-sorted, waiting first).
 * Attention (any task waiting on you): magenta pulsing tile edge, waiting segments bright,
 * everything else dimmed, count = how many need you.
 */
export function renderTasks(tasks: Task[], phase: number, hooked = true): string {
	const waiting = tasks.filter((t) => t.status === "waiting").length;
	const active = tasks.filter((t) => t.status !== "done").length;
	const alert = waiting > 0;
	const ring = segments(tasks.map((t) => ({
		color: STATUS[t.status].color,
		opacity: alert ? (t.status === "waiting" ? 0.55 + 0.45 * wave(phase * 1.5) : 0.25) : t.status === "working" ? pulse(phase) : 1,
	})));
	const n = alert ? waiting : active;
	const heroColor = alert ? C.ask : active ? C.ink : tasks.length ? C.ok : C.ink3;
	let body = ring +
		text(72, 52, alert ? "WAITING" : "TASKS", { size: T.meta, weight: 800, fill: alert ? C.ask : C.claude, ls: 1 }) +
		hero(72, 98, String(n), "", heroColor);
	if (!tasks.length) {
		return key(body + text(72, 134, hooked ? "all clear" : "set up hooks", { size: T.meta, fill: hooked ? C.ink2 : C.warn }));
	}
	const top = tasks[0], s = STATUS[top.status];
	const mark = top.status === "waiting" ? "?" : top.todos ? ` ${top.todos.done}/${top.todos.total}` : top.status === "done" ? " ✓" : "";
	body += text(72, 134, clip(top.folder, 12 - mark.length) + mark, { size: T.meta, weight: 800, fill: s.color === C.ink3 ? C.ink2 : s.color });
	return key(body, alert ? wave(phase * 1.5) : undefined);
}

/** Detail: one task. A waiting task shows what Claude is asking. */
export function renderTask(t: Task, index: number, total: number, phase: number): string {
	const s = STATUS[t.status];
	if (t.status === "waiting") {
		const lines = wrap(t.ask || "Needs your input", 13, 3);
		return key(
			text(72, 32, clip(t.folder, 11), { size: T.meta, weight: 800, fill: C.ask }) +
			lines.map((l, i) => text(72, 62 + i * 21, l, { size: T.meta, weight: 700, fill: C.ink })).join("") +
			text(72, 130, `${elapsed(t.since)} · ${index + 1}/${total}`, { size: T.meta, weight: 600, fill: C.ink2 }),
			wave(phase * 1.5),
		);
	}
	const frac = t.todos?.total ? t.todos.done / t.todos.total : 1;
	return key(
		arc(frac, s.color, t.status === "working" ? pulse(phase) : 1) +
		text(72, 50, `${index + 1}/${total}`, { size: T.meta, weight: 700, fill: C.ink3 }) +
		text(72, 80, clip(t.folder, 9), { size: 20, weight: 800, fill: C.ink }) +
		text(72, 104, t.todos ? `${t.todos.done}/${t.todos.total}` : elapsed(t.since), { size: T.label, weight: 800, fill: s.color }) +
		text(72, 134, s.word, { size: T.meta, weight: 800, fill: s.color, ls: 1 }),
	);
}
