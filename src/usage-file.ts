import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

/** Written by bridge/statusline-bridge.js. Override with DUTCHDECK_USAGE_FILE. */
export const USAGE_FILE = process.env.DUTCHDECK_USAGE_FILE ?? join(homedir(), ".claude", "dutchdeck-usage.json");

export type Window = { usedPct: number; resetsAt: number | null }; // resetsAt = epoch ms
export type Usage = { fiveHour: Window | null; sevenDay: Window | null; updatedAt: number };

export async function readUsage(): Promise<Usage | null> {
	try {
		return JSON.parse(await readFile(USAGE_FILE, "utf8")) as Usage;
	} catch {
		return null;
	}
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
