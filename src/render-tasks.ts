import { arc, C, GEO_MINI, hero, key, segments, text } from "./ds";
import type { Status, Task } from "./tasks-file";

export const STATUS: Record<Status, { color: string; word: string }> = {
	working: { color: C.claude, word: "WORKING" },
	waiting: { color: C.warn, word: "NEEDS YOU" },
	done: { color: C.ok, word: "DONE" },
	idle: { color: C.ink3, word: "IDLE" },
};

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const pulse = (phase: number) => 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(phase));
function elapsed(since: number) {
	const m = Math.floor((Date.now() - since) / 60000);
	return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}

/** Overview: segmented ring (one segment per task), hero count, top 3 rows. */
export function renderTasks(tasks: Task[], phase: number, hooked = true): string {
	const active = tasks.filter((t) => t.status !== "done").length;
	const ring = segments(tasks.map((t) => ({ color: STATUS[t.status].color, opacity: t.status === "working" ? pulse(phase) : 1 })), GEO_MINI);
	const heroColor = tasks.some((t) => t.status === "waiting") ? C.warn : active ? C.ink : tasks.length ? C.ok : C.ink3;
	let body = ring + hero(72, 61, String(active), "", heroColor, 30) + text(72, 88, "TASKS", { size: 11, fill: C.claude, ls: 1.5 });
	if (!tasks.length) return key(body + (hooked ? text(72, 116, "all clear", { size: 11, fill: C.ink3, weight: 600 }) : text(72, 116, "set up hooks", { size: 11, fill: C.warn, weight: 600 })));
	tasks.slice(0, 3).forEach((t, i) => {
		const y = 106 + i * 13, s = STATUS[t.status];
		const right = t.todos ? `${t.todos.done}/${t.todos.total}` : t.status === "done" ? "✓" : "";
		body += `<circle cx="22" cy="${y - 4}" r="3.5" fill="${s.color}" opacity="${t.status === "working" ? pulse(phase + i) : 1}"/>`;
		body += text(30, y, clip(t.folder, 12), { size: 11, weight: 600, fill: t.status === "done" ? C.ink3 : C.ink2, anchor: "start" });
		body += text(124, y, right, { size: 11, weight: 700, fill: s.color, anchor: "end" });
	});
	if (tasks.length > 3) body += text(124, 88, `+${tasks.length - 3}`, { size: 11, fill: C.ink3, weight: 700, anchor: "end" });
	return key(body);
}

/** Detail: one task fills the ring with its to-do progress. */
export function renderTask(t: Task, index: number, total: number, phase: number): string {
	const s = STATUS[t.status];
	const frac = t.todos?.total ? t.todos.done / t.todos.total : 1;
	const op = t.status === "working" ? pulse(phase) : 1;
	const ring = arc(frac, s.color, op);
	return key(
		ring +
		text(72, 50, `${index + 1}/${total}`, { size: 10, fill: C.ink3, weight: 600 }) +
		text(72, 74, clip(t.folder, 9), { size: 17, weight: 800, fill: C.ink }) +
		text(72, 92, t.todos ? `${t.todos.done}/${t.todos.total} todos` : elapsed(t.since), { size: 11, weight: 600, fill: C.ink2 }) +
		text(72, 124, s.word, { size: 13, fill: s.color, ls: 1 }) +
		text(72, 138, t.todos ? elapsed(t.since) : "", { size: 11, weight: 600, fill: C.ink3 }),
	);
}

