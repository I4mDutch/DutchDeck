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
