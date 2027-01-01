import { Notice, Plugin, TAbstractFile, TFile } from "obsidian";
import { readDeferrals, relocateDeferrals } from "./core/review";
import { sanitizeSettings } from "./core/settings";
import { createHistoryPoint, sanitizeHistory, updateHistory } from "./core/history";
import type { AnalysisSnapshot, HealthHistoryPoint, KnowledgeHeatmapSettings } from "./core/types";
import { KnowledgeDataService } from "./plugin/data-service";
import { KnowledgeHeatmapModal } from "./plugin/dashboard-modal";
import {
	KnowledgeHeatmapSettingTab,
	type SettingsController,
} from "./plugin/settings-tab";

function isMarkdownFile(file: TAbstractFile): file is TFile {
	return file instanceof TFile && file.extension.toLocaleLowerCase() === "md";
}

export default class KnowledgeHeatmapPlugin
	extends Plugin
	implements SettingsController
{
	pluginSettings!: KnowledgeHeatmapSettings;

	private dataService: KnowledgeDataService | undefined;
	private healthHistory: HealthHistoryPoint[] = [];
	private deferrals = new Map<string, number>();
	private pendingSave = Promise.resolve();
	private readonly dashboards = new Set<KnowledgeHeatmapModal>();
	private refreshTimer: number | undefined;
	private unloading = false;

	override async onload(): Promise<void> {
		const storedData: unknown = await this.loadData();
		this.pluginSettings = sanitizeSettings(storedData);
		const data = typeof storedData === "object" && storedData !== null ? storedData as Record<string, unknown> : {};
		this.healthHistory = sanitizeHistory(data["healthHistory"]);
		this.deferrals = readDeferrals(data["reviewDeferrals"]);
		this.dataService = new KnowledgeDataService(this.app);

		this.addRibbonIcon("activity", "Open knowledge health dashboard", () => {
			this.openDashboard();
		});
		this.addCommand({
			id: "open-dashboard",
			name: "Open dashboard",
			callback: () => this.openDashboard(),
		});
		this.addSettingTab(new KnowledgeHeatmapSettingTab(this.app, this));

		this.app.workspace.onLayoutReady(() => {
			if (!this.unloading) {
				this.registerVaultEvents();
			}
		});
	}

	override onunload(): void {
		this.unloading = true;
		if (this.refreshTimer !== undefined) {
			window.clearTimeout(this.refreshTimer);
			this.refreshTimer = undefined;
		}
		for (const dashboard of [...this.dashboards]) {
			dashboard.close();
		}
		this.dashboards.clear();
		this.dataService?.dispose();
		this.dataService = undefined;
	}

	async updateSettings(settings: KnowledgeHeatmapSettings): Promise<void> {
		this.pluginSettings = sanitizeSettings(settings);
		await this.persistData();
		this.dataService?.invalidateSettings();
		this.scheduleDashboardRefresh(true);
	}

	private registerVaultEvents(): void {
		this.registerEvent(
			this.app.vault.on("create", (file) => {
				if (isMarkdownFile(file)) {
					this.dataService?.invalidateFile(file.path);
					this.scheduleDashboardRefresh(this.pluginSettings.autoRefresh);
				}
			}),
		);
		this.registerEvent(
			this.app.vault.on("modify", (file) => {
				if (isMarkdownFile(file)) {
					this.dataService?.invalidateFile(file.path);
					this.scheduleDashboardRefresh(this.pluginSettings.autoRefresh);
				}
			}),
		);
		this.registerEvent(
			this.app.vault.on("delete", (file) => {
				this.updateReviewPaths(file.path);
				if (isMarkdownFile(file)) {
					this.dataService?.deleteFile(file.path);
					this.scheduleDashboardRefresh(this.pluginSettings.autoRefresh);
				}
			}),
		);
		this.registerEvent(
			this.app.vault.on("rename", (file, oldPath) => {
				this.updateReviewPaths(oldPath, file.path);
				if (isMarkdownFile(file) || oldPath.toLocaleLowerCase().endsWith(".md")) {
					this.dataService?.renameFile(oldPath, file.path);
					this.scheduleDashboardRefresh(this.pluginSettings.autoRefresh);
				}
			}),
		);
		this.registerEvent(
			this.app.metadataCache.on("resolved", () => {
				this.dataService?.invalidateGraph();
				this.scheduleDashboardRefresh(this.pluginSettings.autoRefresh);
			}),
		);
	}

	private openDashboard(): void {
		if (!this.dataService) {
			return;
		}

		let dashboard: KnowledgeHeatmapModal;
		dashboard = new KnowledgeHeatmapModal(
			this.app,
			this.dataService,
			() => this.pluginSettings,
			() => this.healthHistory,
			this.deferrals,
			(path, until) => this.changeReviewDate(dashboard, path, until),
			(snapshot) => void this.recordHealthHistory(snapshot).catch(() => undefined),
			() => this.dashboards.delete(dashboard),
		);
		this.dashboards.add(dashboard);
		dashboard.open();
	}

	private async recordHealthHistory(snapshot: AnalysisSnapshot): Promise<void> {
		const nextHistory = updateHistory(this.healthHistory, createHistoryPoint(snapshot));
		if (JSON.stringify(nextHistory) === JSON.stringify(this.healthHistory)) return;
		this.healthHistory = nextHistory;
		await this.persistData();
	}

	private async changeReviewDate(source: KnowledgeHeatmapModal, path: string, until: number | undefined): Promise<void> {
		if (until !== undefined && !(this.app.vault.getAbstractFileByPath(path) instanceof TFile)) {
			throw new Error("Missing note");
		}
		const previous = this.deferrals.get(path);
		if (until === undefined) this.deferrals.delete(path);
		else this.deferrals.set(path, until);
		try {
			await this.persistData();
		} catch (error) {
			if (this.deferrals.get(path) === until) {
				if (previous === undefined) this.deferrals.delete(path);
				else this.deferrals.set(path, previous);
			}
			throw error;
		}
		for (const dashboard of this.dashboards) {
			if (dashboard !== source) dashboard.updateReviewQueue();
		}
	}

	private updateReviewPaths(oldPath: string, newPath?: string): void {
		if (relocateDeferrals(this.deferrals, oldPath, newPath)) {
			void this.persistData().catch(() => new Notice("Could not save the updated Knowledge Heatmap review dates."));
		}
	}

	private persistData(): Promise<void> {
		const save = this.pendingSave.then(() => {
			const now = Date.now();
			return this.saveData({
				...this.pluginSettings,
				healthHistory: this.healthHistory,
				reviewDeferrals: Object.fromEntries([...this.deferrals].filter(([, until]) => until > now)),
			});
		});
		this.pendingSave = save.catch(() => undefined);
		return save;
	}

	private scheduleDashboardRefresh(enabled: boolean): void {
		if (!enabled || this.dashboards.size === 0) {
			return;
		}

		if (this.refreshTimer !== undefined) {
			window.clearTimeout(this.refreshTimer);
		}
		this.refreshTimer = window.setTimeout(() => {
			this.refreshTimer = undefined;
			for (const dashboard of this.dashboards) {
				dashboard.requestRefresh();
			}
		}, this.pluginSettings.eventDebounceMs);
	}
}
