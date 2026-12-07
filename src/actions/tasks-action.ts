import streamDeck, { action, KeyDownEvent, SingletonAction, WillAppearEvent, WillDisappearEvent } from "@elgato/streamdeck";
import { readTasks } from "../tasks-file";
import { readStatus } from "../usage-file";
import { renderTask, renderTasks } from "../render-tasks";

type Settings = { view?: number }; // 0 = overview, n = task n

@action({ UUID: "com.dutch.dutchdeck.tasks" })
export class Tasks extends SingletonAction<Settings> {
	private timer: NodeJS.Timeout | undefined;
	private phase = 0;
	private views = new Map<string, number>();

	override onWillAppear(ev: WillAppearEvent<Settings>): void {
		this.views.set(ev.action.id, ev.payload.settings.view ?? 0);
		this.timer ??= setInterval(() => this.refresh(), 400);
		this.refresh();
	}

	override onWillDisappear(ev: WillDisappearEvent<Settings>): void {
		this.views.delete(ev.action.id);
		if (!this.views.size && this.timer) { clearInterval(this.timer); this.timer = undefined; }
	}

	override async onKeyDown(ev: KeyDownEvent<Settings>): Promise<void> {
		const n = (await readTasks()).length;
		const next = n ? ((this.views.get(ev.action.id) ?? 0) + 1) % (n + 1) : 0;
		this.views.set(ev.action.id, next);
		await ev.action.setSettings({ view: next });
		this.refresh();
	}

	private async refresh(): Promise<void> {
		this.phase += 0.8;
		const tasks = await readTasks();
		const hooked = tasks.length > 0 || !!(await readStatus()).hookAt;
		for (const a of this.actions) {
			let v = this.views.get(a.id) ?? 0;
			if (v > tasks.length) { v = 0; this.views.set(a.id, 0); }
			const img = v === 0 ? renderTasks(tasks, this.phase, hooked) : renderTask(tasks[v - 1], v - 1, tasks.length, this.phase);
			a.setImage(img).catch((e) => streamDeck.logger.error(e));
		}
	}
}
