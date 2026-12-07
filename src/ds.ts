// DutchDeck design system: tokens and SVG primitives shared by every key.
export const C = {
	bg: "#0E0E0F", tile: "#18181A", line: "#262629", track: "#2A2A2E",
	ink: "#F4F4F5", ink2: "#A1A1AA", ink3: "#5B5B63",
	ok: "#34D27B", warn: "#FFC53D", hot: "#FF8A3D", max: "#FF4D4F", claude: "#D97757",
	ask: "#FF3EA5", // reserved: a Claude agent is waiting on you. Used nowhere else.
};
const FONT = `Inter, 'SF Pro Display', 'Segoe UI', Arial, sans-serif`;
/** Type scale, sized for a real key (~1.5cm). Nothing on a key goes below META. */
export const T = { hero: 50, label: 18, meta: 16 };

export function pctColor(p: number): string {
	return p >= 100 ? C.max : p >= 90 ? C.hot : p >= 70 ? C.warn : C.ok;
}

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** alert (0..1): attention mode. A solid `ask` edge at that intensity (pulse it). No glow. */
export function key(body: string, alert?: number): string {
	const a = alert ?? 0;
	const edge = a > 0
		? `<rect x="5.5" y="5.5" width="133" height="133" rx="21" fill="none" stroke="${C.ask}" stroke-width="3" opacity="${(0.45 + 0.55 * a).toFixed(2)}"/>`
		: "";
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">
<rect width="144" height="144" fill="${C.bg}"/>
<rect x="4" y="4" width="136" height="136" rx="22" fill="${C.tile}" stroke="${C.line}"/>
${edge}${body}</svg>`;
	return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export function text(x: number, y: number, s: string, o: { size?: number; weight?: number; fill?: string; anchor?: string; ls?: number }): string {
	return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${o.size ?? T.meta}" font-weight="${o.weight ?? 600}" fill="${o.fill ?? C.ink}" text-anchor="${o.anchor ?? "middle"}" letter-spacing="${o.ls ?? 0}" style="font-variant-numeric:tabular-nums">${esc(s)}</text>`;
}

/** Hero figure, white by default: the arc carries the color. Unit is smaller and grey. */
export function hero(x: number, y: number, value: string, unit = "", fill = C.ink, size = T.hero): string {
	if (value.length >= 3) size *= 0.8;
	return `<text x="${x}" y="${y}" font-family="${FONT}" font-weight="700" fill="${fill}" text-anchor="middle" letter-spacing="-0.5" style="font-variant-numeric:tabular-nums"><tspan font-size="${size}">${esc(value)}</tspan><tspan font-size="${Math.round(size * 0.4)}" font-weight="600" fill="${C.ink2}" dx="2">${esc(unit)}</tspan></text>`;
}

/** Status dot (task lists). */
export const dot = (x: number, y: number, color: string, opacity = 1) =>
	`<circle cx="${x}" cy="${y}" r="4" fill="${color}" opacity="${opacity.toFixed(2)}"/>`;

// 270° arc, gap at 6 o'clock. Geometry is a parameter so every key shares the same shape.
export type Geo = { cx: number; cy: number; r: number; w: number };
export const GEO_FULL: Geo = { cx: 72, cy: 66, r: 56, w: 10 };
const SWEEP = 270, START = 135;
function arcPath(g: Geo, from: number, to: number): string {
	const pt = (deg: number) => { const a = ((START + deg) * Math.PI) / 180; return [g.cx + g.r * Math.cos(a), g.cy + g.r * Math.sin(a)]; };
	const [x1, y1] = pt(from), [x2, y2] = pt(to);
	return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${g.r} ${g.r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}
const stroke = (g: Geo, d: string, color: string, opacity = 1) =>
	`<path d="${d}" fill="none" stroke="${color}" stroke-width="${g.w}" stroke-linecap="round" opacity="${opacity.toFixed(2)}"/>`;

/** The signature gauge: track plus a fill from 0..1. */
export function arc(frac: number, color: string, opacity = 1, g = GEO_FULL): string {
	const f = Math.min(1, Math.max(0, frac));
	if (f <= 0.005) return stroke(g, arcPath(g, 0, SWEEP), C.track);
	const a = ((START + SWEEP * f) * Math.PI) / 180;
	const needle = `<circle cx="${(g.cx + g.r * Math.cos(a)).toFixed(2)}" cy="${(g.cy + g.r * Math.sin(a)).toFixed(2)}" r="${g.w * 0.28}" fill="${C.ink}"/>`;
	return stroke(g, arcPath(g, 0, SWEEP), C.track) + stroke(g, arcPath(g, 0, SWEEP * f), color, opacity) + (f < 0.995 ? needle : "");
}

/** Segmented ring: one segment per item. */
export function segments(items: { color: string; opacity?: number }[], g = GEO_FULL): string {
	if (!items.length) return stroke(g, arcPath(g, 0, SWEEP), C.track);
	const gap = items.length > 1 ? (g.w * 1.6 * 180) / (Math.PI * g.r) : 0;
	const seg = (SWEEP - gap * (items.length - 1)) / items.length;
	return items.map((it, i) => {
		const a = i * (seg + gap);
		return stroke(g, arcPath(g, a, a + Math.max(seg, 0.5)), it.color, it.opacity ?? 1);
	}).join("");
}

export function countdown(at: number | null, now = Date.now()): string {
	if (!at) return "";
	const s = Math.max(0, Math.round((at - now) / 1000));
	const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
	return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}
