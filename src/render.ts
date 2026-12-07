import { arc, C, countdown, hero, key, pctColor, T, text } from "./ds";

const OLD_MS = 30 * 60 * 1000;

/** Gauge: arc = % used (the only color), white hero, reset countdown inside the dial, window label in the gap. */
export function renderUsage(o: { label: string; usedPct: number | null; resetsAt: number | null; refreshing?: boolean; updatedAt: number | null; hint?: string }): string {
	const old = !!o.updatedAt && Date.now() - o.updatedAt > OLD_MS;
	const label = text(72, 130, o.label.toLowerCase(), { size: T.label, weight: 700, fill: C.claude });
	if (o.usedPct == null) {
		const h = o.hint ?? "no data", sp = h.lastIndexOf(" ");
		const [a, b] = sp > 0 ? [h.slice(0, sp), h.slice(sp + 1)] : [h, ""];
		return key(arc(0, C.track) + text(72, 66, a, { fill: C.warn }) + text(72, 86, b, { fill: C.warn }) + label);
	}
	const used = Math.min(100, Math.max(0, o.usedPct));
	const cd = countdown(o.resetsAt);
	return key(
		arc(used / 100, pctColor(used)) +
		hero(72, 80, String(Math.round(used)), "%") +
		text(72, 104, o.refreshing ? "updating" : cd || (old ? "reset" : ""), { fill: C.ink2 }) +
		label,
	);
}
