#!/usr/bin/env node
// Claude Code statusLine command. Claude Code pipes session JSON (incl. rate_limits) to stdin.
// We save the 5h/7d numbers to ~/.claude/dutchdeck-usage.json for the Stream Deck plugin,
// then print a status line. No credentials read, no network, no tokens spent.
//
// Optional: DUTCHDECK_CHAIN="<your old statusline command>" to keep your existing status line.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execSync } = require("child_process");
const heartbeat = require("./heartbeat.cjs");

const OUT = process.env.DUTCHDECK_USAGE_FILE || path.join(os.homedir(), ".claude", "dutchdeck-usage.json");

function toMs(v) {
	if (v == null) return null;
	if (typeof v === "string") return isNaN(+v) ? Date.parse(v) || null : toMs(+v);
	return v < 1e12 ? v * 1000 : v; // seconds -> ms
}
function win(w) {
	if (!w) return null;
	const pct = w.used_percentage ?? w.utilization ?? w.percent;
	if (pct == null) return null;
	return { usedPct: Number(pct), resetsAt: toMs(w.resets_at ?? w.reset_at) };
}

let raw = "";
process.stdin.on("data", (d) => (raw += d));
process.stdin.on("end", () => {
	let input = {};
	try { input = JSON.parse(raw); } catch {}
	const rl = input.rate_limits || {};
	const fiveHour = win(rl.five_hour), sevenDay = win(rl.seven_day);
	heartbeat({ statuslineAt: Date.now(), statuslineHasLimits: !!(fiveHour || sevenDay) });

	if (fiveHour || sevenDay) {
		let prev = {};
		try { prev = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch {}
		const data = { fiveHour: fiveHour || prev.fiveHour || null, sevenDay: sevenDay || prev.sevenDay || null, updatedAt: Date.now() };
		const tmp = OUT + ".tmp";
		try { fs.writeFileSync(tmp, JSON.stringify(data)); fs.renameSync(tmp, OUT); } catch {}
	}

	if (process.env.DUTCHDECK_CHAIN) {
		try { process.stdout.write(execSync(process.env.DUTCHDECK_CHAIN, { input: raw }).toString()); return; } catch {}
	}
	const f = (w, l) => (w ? `${l} ${Math.round(w.usedPct)}%` : null);
	const model = input.model?.display_name || "";
	process.stdout.write([model, f(fiveHour, "5h"), f(sevenDay, "7d")].filter(Boolean).join(" · "));
});
