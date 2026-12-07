import { arc, C, countdown, hero, key, pctColor, T, text } from "./ds";

const OLD_MS = 30 * 60 * 1000;

export function renderUsage(o: { label: string; usedPct: number | null; resetsAt: number | null; refreshing?: boolean; updatedAt: number | null; hint?: string }): string {
	const old = !!o.updatedAt && Date.now() - o.updatedAt > OLD_MS;
	const label = text(72, 108, o.label, { size: T.label, weight: 800, fill: C.claude, ls: 1 });
	if (o.usedPct == null) {
		return key(arc(0, C.track) + hero(72, 82, "--") + label + text(72, 134, o.hint ?? "no data", { size: T.meta, fill: C.warn }));
	}
	const used = Math.min(100, Math.max(0, o.usedPct));
	const color = pctColor(used);
	const cd = countdown(o.resetsAt);
	return key(
		arc(used / 100, color) +
		hero(72, 82, String(Math.round(used)), "%", color) +
		label +
		text(72, 134, o.refreshing ? "updating…" : cd || (old ? "reset" : ""), { size: T.meta, weight: 800, fill: C.ink }),
	);
}
