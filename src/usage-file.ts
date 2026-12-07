import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

/** Written by bridge/statusline-bridge.js. Override with DUTCHDECK_USAGE_FILE. */
export const USAGE_FILE = process.env.DUTCHDECK_USAGE_FILE ?? join(homedir(), ".claude", "dutchdeck-usage.json");

export type Window = { usedPct: number; resetsAt: number | null }; // resetsAt = epoch ms
export type Usage = { fiveHour: Window | null; sevenDay: Window | null; updatedAt: number };

/** Written by the live (online) check. Takes priority over the status line copy while fresh. */
export const LIVE_FILE = join(homedir(), ".claude", "dutchdeck", "live-usage.json");
const LIVE_FRESH_MS = 10 * 60 * 1000;

async function readJson(file: string): Promise<Usage | null> {
	try { return JSON.parse(await readFile(file, "utf8")) as Usage; } catch { return null; }
}

/** Online numbers when fresh (they match claude.ai); otherwise the newer of the two. */
export async function readUsage(): Promise<Usage | null> {
	const [live, local] = await Promise.all([readJson(LIVE_FILE), readJson(USAGE_FILE)]);
	if (live && Date.now() - live.updatedAt < LIVE_FRESH_MS) return live;
	if (!live) return local;
	if (!local) return live;
	return live.updatedAt >= local.updatedAt ? live : local;
}

export const STATUS_FILE = join(homedir(), ".claude", "dutchdeck", "status.json");
export type BridgeStatus = { statuslineAt?: number; statuslineHasLimits?: boolean; hookAt?: number; hookEvent?: string; liveAt?: number; liveResult?: string };
export async function readStatus(): Promise<BridgeStatus> {
	try { return JSON.parse(await readFile(STATUS_FILE, "utf8")); } catch { return {}; }
}

/** Claude Code drops a window once it resets, so treat a passed reset as a fresh 0%. */
export function current(w: Window | null, now = Date.now()): Window | null {
	if (!w) return null;
	return w.resetsAt && w.resetsAt < now ? { usedPct: 0, resetsAt: null } : w;
}
