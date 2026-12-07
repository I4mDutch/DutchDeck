const STALE_MS = 30 * 60 * 1000;

function color(pct: number): string {
	if (pct >= 90) return "#ff4d4f";
	if (pct >= 70) return "#ffb020";
	return "#3ddc84";
}

export function fmtCountdown(resetsAt: number | null, now = Date.now()): string {
	if (!resetsAt) return "";
	const s = Math.max(0, Math.round((resetsAt - now) / 1000));
	const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
	if (d > 0) return `${d}d ${h}h`;
	if (h > 0) return `${h}h ${m}m`;
	return `${m}m`;
}

export function renderKey(opts: {
	label: string;
	usedPct: number | null;
	resetsAt: number | null;
	showRemaining: boolean;
	updatedAt: number | null;
}): string {
	const { label, usedPct, resetsAt, showRemaining, updatedAt } = opts;
	const stale = !updatedAt || Date.now() - updatedAt > STALE_MS;
	const r = 52, c = 2 * Math.PI * r;
	const used = usedPct == null ? 0 : Math.min(100, Math.max(0, usedPct));
	const ring = usedPct == null ? "#555" : color(used);
	const big = usedPct == null ? "--" : `${Math.round(showRemaining ? 100 - used : used)}%`;
	const sub = usedPct == null ? "no data" : showRemaining ? "left" : "used";
	const reset = fmtCountdown(resetsAt);
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">
<rect width="144" height="144" fill="#111"/>
<circle cx="72" cy="72" r="${r}" fill="none" stroke="#2a2a2a" stroke-width="10"/>
<circle cx="72" cy="72" r="${r}" fill="none" stroke="${ring}" stroke-width="10" stroke-linecap="round"
 stroke-dasharray="${(c * used) / 100} ${c}" transform="rotate(-90 72 72)" opacity="${stale ? 0.4 : 1}"/>
<text x="72" y="40" text-anchor="middle" font-family="Arial" font-size="15" font-weight="bold" fill="#bbb">${label}</text>
<text x="72" y="82" text-anchor="middle" font-family="Arial" font-size="34" font-weight="bold" fill="#fff">${big}</text>
<text x="72" y="100" text-anchor="middle" font-family="Arial" font-size="13" fill="#999">${sub}</text>
<text x="72" y="134" text-anchor="middle" font-family="Arial" font-size="14" fill="${stale ? "#ffb020" : "#ddd"}">${stale && usedPct != null ? "stale" : reset ? "↻ " + reset : ""}</text>
</svg>`;
	return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
