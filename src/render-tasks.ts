import { arc, C, GEO_MINI, hero, key, segments, text } from "./ds";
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
 * Overview. Normal: segmented ring, hero = unfinished tasks, top 3 rows.
 * Attention (any task waiting on you): magenta pulsing tile edge, waiting segments bright
 * and everything else dimmed, hero = how many need you, waiting rows first.
 */
export function renderTasks(tasks: Task[], phase: number, hooked = true): string {
	const waiting = tasks.filter((t) => t.status === "waiting").length;
	const active = tasks.filter((t) => t.status !== "done").length;
	const alert = waiting > 0;
	const ring = segments(tasks.map((t) => ({
		color: STATUS[t.status].color,
		opacity: alert ? (t.status === "waiting" ? 0.55 + 0.45 * wave(phase * 1.5) : 0.25) : t.status === "working" ? pulse(phase) : 1,
	})), GEO_MINI);
	const n = alert ? waiting : active;
	const heroColor = alert ? C.ask : active ? C.ink : tasks.length ? C.ok : C.ink3;
	let body = ring + hero(72, 61, String(n), "", heroColor, 30) +
		text(72, 88, alert ? "NEEDS YOU" : "TASKS", { size: 11, fill: alert ? C.ask : C.claude, ls: 1.5 });
	if (!tasks.length) {
		return key(body + (hooked ? text(72, 116, "all clear", { size: 11, fill: C.ink3, weight: 600 }) : text(72, 116, "set up hooks", { size: 11, fill: C.warn, weight: 600 })));
	}
	tasks.slice(0, 3).forEach((t, i) => {
		const y = 106 + i * 13, s = STATUS[t.status];
		const dim = alert && t.status !== "waiting";
		const right = t.status === "waiting" ? "?" : t.todos ? `${t.todos.done}/${t.todos.total}` : t.status === "done" ? "✓" : "";
		body += `<circle cx="22" cy="${y - 4}" r="3.5" fill="${s.color}" opacity="${dim ? 0.3 : t.status === "working" ? pulse(phase + i).toFixed(2) : 1}"/>`;
		body += text(30, y, clip(t.folder, 12), { size: 11, weight: t.status === "waiting" ? 800 : 600, fill: t.status === "waiting" ? C.ink : dim || t.status === "done" ? C.ink3 : C.ink2, anchor: "start" });
		body += text(124, y, right, { size: 11, weight: 800, fill: dim ? C.ink3 : s.color, anchor: "end" });
	});
	if (tasks.length > 3) body += text(124, 88, `+${tasks.length - 3}`, { size: 11, fill: C.ink3, weight: 700, anchor: "end" });
	return key(body, alert ? wave(phase * 1.5) : undefined);
}

/** Detail: one task. A waiting task shows what Claude is asking. */
export function renderTask(t: Task, index: number, total: number, phase: number): string {
	const s = STATUS[t.status];
	if (t.status === "waiting") {
		const lines = wrap(t.ask || "Needs your input", 18, 3);
		return key(
			text(72, 26, `${index + 1}/${total} · ${clip(t.folder, 11)}`, { size: 10, fill: C.ink2, weight: 600 }) +
			text(72, 50, "NEEDS YOU", { size: 13, fill: C.ask, ls: 1 }) +
			lines.map((l, i) => text(72, 76 + i * 16, l, { size: 12, weight: 700, fill: C.ink })).join("") +
			text(72, 132, `waiting ${elapsed(t.since)}`, { size: 10, fill: C.ink3, weight: 600 }),
			wave(phase * 1.5),
		);
	}
	const frac = t.todos?.total ? t.todos.done / t.todos.total : 1;
	return key(
		arc(frac, s.color, t.status === "working" ? pulse(phase) : 1) +
		text(72, 50, `${index + 1}/${total}`, { size: 10, fill: C.ink3, weight: 600 }) +
		text(72, 74, clip(t.folder, 9), { size: 17, weight: 800, fill: C.ink }) +
		text(72, 92, t.todos ? `${t.todos.done}/${t.todos.total} todos` : elapsed(t.since), { size: 11, weight: 600, fill: C.ink2 }) +
		text(72, 124, s.word, { size: 13, fill: s.color, ls: 1 }) +
		text(72, 138, t.todos ? elapsed(t.since) : "", { size: 11, weight: 600, fill: C.ink3 }),
	);
}
