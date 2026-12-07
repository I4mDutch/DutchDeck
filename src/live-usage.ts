// Opt-in live usage check (on by default, toggle in the 5H/7D key settings).
// Reads the login Claude Code already saved (macOS Keychain, or ~/.claude/.credentials.json),
// asks Anthropic's usage endpoint, and writes the same usage file the status line bridge writes.
// No model tokens are spent. The access token is kept in memory only: never logged or written.
import { execFile } from "node:child_process";
import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { homedir, platform } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { LIVE_FILE, STATUS_FILE, Usage, Window } from "./usage-file";

const run = promisify(execFile);
const ENDPOINT = "https://api.anthropic.com/api/oauth/usage";

async function accessToken(): Promise<string | null> {
	let raw: string | null = null;
	if (platform() === "darwin") {
		try { raw = (await run("security", ["find-generic-password", "-s", "Claude Code-credentials", "-w"], { timeout: 10000 })).stdout; } catch {}
	}
	if (!raw) { try { raw = await readFile(join(homedir(), ".claude", ".credentials.json"), "utf8"); } catch {} }
	if (!raw) return null;
	try {
		const o = JSON.parse(raw).claudeAiOauth;
		if (!o?.accessToken) return null;
		if (o.expiresAt && o.expiresAt < Date.now()) throw new Error("expired");
		return o.accessToken;
	} catch (e) {
		if ((e as Error).message === "expired") throw e;
		return null;
	}
}

function toWindow(w: any): Window | null {
	if (!w || w.utilization == null) return null;
	const r = w.resets_at;
	const resetsAt = r == null ? null : typeof r === "number" ? (r < 1e12 ? r * 1000 : r) : Date.parse(r) || null;
	return { usedPct: Number(w.utilization), resetsAt };
}

async function writeJson(file: string, patch: object) {
	await mkdir(dirname(file), { recursive: true });
	let cur = {};
	try { cur = JSON.parse(await readFile(file, "utf8")); } catch {}
	const tmp = `${file}.${process.pid}`;
	await writeFile(tmp, JSON.stringify({ ...cur, ...patch }));
	await rename(tmp, file);
}

export type LiveResult = "ok" | "no-login" | "expired" | "rate-limited" | "error";

export async function checkLiveUsage(): Promise<LiveResult> {
	let result: LiveResult = "error";
	try {
		const token = await accessToken();
		if (!token) result = "no-login";
		else {
			const res = await fetch(ENDPOINT, {
				headers: { Authorization: `Bearer ${token}`, "anthropic-beta": "oauth-2025-04-20", "Content-Type": "application/json" },
				signal: AbortSignal.timeout(15000),
			});
			if (res.status === 401 || res.status === 403) result = "expired";
			else if (res.status === 429) result = "rate-limited";
			else if (res.ok) {
				const j: any = await res.json();
				const data: Partial<Usage> = { fiveHour: toWindow(j.five_hour), sevenDay: toWindow(j.seven_day), updatedAt: Date.now() };
				if (data.fiveHour || data.sevenDay) { await writeJson(LIVE_FILE, data); result = "ok"; }
			}
		}
	} catch (e) {
		result = (e as Error).message === "expired" ? "expired" : "error";
	}
	await writeJson(STATUS_FILE, { liveAt: Date.now(), liveResult: result }).catch(() => {});
	return result;
}
