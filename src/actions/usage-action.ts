import streamDeck, { action, KeyDownEvent, SingletonAction, WillAppearEvent, WillDisappearEvent } from "@elgato/streamdeck";
import { current, readStatus, readUsage, Usage } from "../usage-file";
import { renderUsage } from "../render";
import { checkLiveUsage } from "../live-usage";

type Global = { liveUsage?: boolean };
const LIVE_MS = 60 * 1000;          // normal: every minute
const BACKOFF_MS = 5 * 60 * 1000;   // after Anthropic says slow down
let lastLive = 0;
let waitMs = LIVE_MS;
let liveRunning = false;

/** Background check shared by both usage keys: once a minute (or forced by a press), only if enabled. */
async function maybeLive(force = false): Promise<void> {
	if (liveRunning || (!force && Date.now() - lastLive < waitMs)) return;
	const g = await streamDeck.settings.getGlobalSettings<Global>();
	if (g.liveUsage === false) return;
	liveRunning = true; lastLive = Date.now();
	try { const r = await checkLiveUsage(); waitMs = r === "rate-limited" ? BACKOFF_MS : LIVE_MS; if (r !== "ok") streamDeck.logger.info(`live usage: ${r}`); } finally { liveRunning = false; }
}

type Settings = Record<string, never>;
let refreshing = false;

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

	/** Press = force refresh: check online right away. Key settings are left untouched. */
	override async onKeyDown(_ev: KeyDownEvent<Settings>): Promise<void> {
		if (refreshing) return;
		refreshing = true;
		await this.refresh(false);
		try { await maybeLive(true); } finally { refreshing = false; }
		await this.refresh(false);
	}

	private async refresh(background = true): Promise<void> {
		if (background) maybeLive().then(() => {}, (e) => streamDeck.logger.error(e));
		const usage = await readUsage();
		const w = usage ? current(this.pick(usage)) : null;
		let hint: string | undefined;
		if (!w) {
			const st = await readStatus();
			hint = st.liveResult === "expired" ? "open claude once" : st.liveResult === "ok" ? "no data" : !st.statuslineAt ? "set up feed" : !st.statuslineHasLimits ? "send a prompt" : "no data";
		}
		for (const a of this.actions) {
			if (!a.isKey()) continue;
			await a.setImage(renderUsage({
				label: this.label,
				usedPct: w?.usedPct ?? null,
				resetsAt: w?.resetsAt ?? null,
				refreshing,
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
