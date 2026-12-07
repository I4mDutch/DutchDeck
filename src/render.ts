import { arc, C, countdown, hero, key, pctColor, text } from "./ds";

const STALE_MS = 30 * 60 * 1000;

export function renderUsage(o: { label: string; usedPct: number | null; resetsAt: number | null; showRemaining: boolean; updatedAt: number | null; hint?: string }): string {
	const stale = !o.updatedAt || Date.now() - o.updatedAt > STALE_MS;
	if (o.usedPct == null) {
		return key(arc(0, C.track) + hero(72, 82, "--") + text(72, 124, o.label, { size: 13, fill: C.claude, ls: 1 }) + text(72, 138, o.hint ?? "no data", { size: 11, fill: C.warn, weight: 600 }));
	}
	const used = Math.min(100, Math.max(0, o.usedPct));
	const shown = Math.round(o.showRemaining ? 100 - used : used);
	const color = pctColor(used);
	return key(
		arc(used / 100, color, stale ? 0.35 : 1) +
		hero(72, 82, String(shown), "%", stale ? C.ink2 : color) +
		text(72, 100, o.showRemaining ? "LEFT" : "USED", { size: 11, fill: C.ink3, weight: 600, ls: 1.5 }) +
		text(72, 124, o.label, { size: 13, fill: C.claude, ls: 1 }) +
		(stale ? text(72, 138, "stale", { size: 11, fill: C.warn, weight: 600 }) : text(72, 138, countdown(o.resetsAt) && `in ${countdown(o.resetsAt)}`, { size: 11, fill: C.ink2, weight: 600 })),
	);
}
