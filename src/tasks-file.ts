import { readdir, readFile, unlink } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

export const TASKS_DIR = process.env.DUTCHDECK_TASKS_DIR ?? join(homedir(), ".claude", "dutchdeck", "tasks");
export type Status = "working" | "waiting" | "done" | "idle";
export type Task = { id: string; folder: string; status: Status; since: number; updatedAt: number; todos?: { done: number; total: number }; ask?: string; pid?: number };

const DONE_TTL = 15 * 60 * 1000;   // finished tasks stay visible 15 min
const DEAD_TTL = 3 * 60 * 60 * 1000; // anything silent for 3h is dropped
const ORDER: Record<Status, number> = { waiting: 0, working: 1, done: 2, idle: 3 };

export async function readTasks(now = Date.now()): Promise<Task[]> {
	let names: string[] = [];
	try { names = (await readdir(TASKS_DIR)).filter((n) => n.endsWith(".json")); } catch { return []; }
	const out: Task[] = [];
	for (const n of names) {
		try {
			const t = JSON.parse(await readFile(join(TASKS_DIR, n), "utf8"));
			const age = now - (t.updatedAt ?? 0);
			if (t.pid && !alive(t.pid)) { unlink(join(TASKS_DIR, n)).catch(() => {}); continue; }
			if (age > DEAD_TTL || (t.status === "done" && age > DONE_TTL) || t.status === "idle") continue;
			out.push({ id: n.slice(0, -5), ...t });
		} catch {}
	}
	return out.sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.updatedAt - a.updatedAt);
}

function alive(pid: number): boolean {
	try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === "EPERM"; }
}
