import streamDeck, { action, KeyAction, KeyDownEvent, SingletonAction, WillAppearEvent, WillDisappearEvent } from "@elgato/streamdeck";
import { current, readStatus, readUsage, Usage } from "../usage-file";
import { renderUsage } from "../render";

type Settings = { showRemaining?: boolean };

abstract class UsageAction extends SingletonAction<Settings> {
	protected abstract label: string;
	protected abstract pick(u: Usage): Usage["fiveHour"];
	private timer: NodeJS.Timeout | undefined;

	override onWillAppear(ev: WillAppearEvent<Settings>): void {
		this.refresh();
		this.timer ??= setInterval(() => this.refresh(), 5000);
	}

	override onWillDisappear(_ev: WillDisappearEvent<Settings>): void {
		if (this.actions.next().done && this.timer) {
			clearInterval(this.timer);
			this.timer = undefined;
		}
	}

	override async onKeyDown(ev: KeyDownEvent<Settings>): Promise<void> {
		await ev.action.setSettings({ showRemaining: !ev.payload.settings.showRemaining });
		await this.refresh();
	}

	private async refresh(): Promise<void> {
		const usage = await readUsage();
		const w = usage ? current(this.pick(usage)) : null;
		let hint: string | undefined;
		if (!w) {
			const st = await readStatus();
			hint = !st.statuslineAt ? "set up feed" : !st.statuslineHasLimits ? "send a prompt" : "no data";
		}
		for (const a of this.actions) {
			if (!a.isKey()) continue;
			const settings = await (a as KeyAction<Settings>).getSettings();
			await a.setImage(renderUsage({
				label: this.label,
				usedPct: w?.usedPct ?? null,
				resetsAt: w?.resetsAt ?? null,
				showRemaining: !!settings.showRemaining,
				updatedAt: usage?.updatedAt ?? null,
				hint,
			})).catch((e) => streamDeck.logger.error(e));
		}
	}
}

@action({ UUID: "com.dutch.dutchdeck.usage5h" })
export class Usage5h extends UsageAction {
	protected label = "5H";
	protected pick = (u: Usage) => u.fiveHour;
}

@action({ UUID: "com.dutch.dutchdeck.usage7d" })
export class Usage7d extends UsageAction {
	protected label = "7D";
	protected pick = (u: Usage) => u.sevenDay;
}
