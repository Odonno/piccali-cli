import type {
	ReportCounts,
	ReportFeature,
	ReportRow,
	ReportScenario,
	ReportStatus,
	ReportStep,
} from "@/schemas/report";
import type { FolderNode } from "@/schemas/data";
import type { FeaturePath } from "@/types/navigation";

export const STATUS_ORDER: Record<ReportStatus, number> = {
	failed: 0,
	skipped: 1,
	passed: 2,
};

export const isOutline = (s: ReportScenario) => s.rows !== undefined;
export const isBackground = (s: ReportScenario) => s.name === "";
export const scenarioStatusLabel = (s: ReportScenario) =>
	s.status.toUpperCase();

/** Report-relative duration, e.g. "2.6s" / "412ms" / "—" when undefined. */
export const formatDuration = (ms: number | undefined): string =>
	ms === undefined
		? "—"
		: ms < 1000
			? `${Math.round(ms)}ms`
			: `${(ms / 1000).toFixed(1)}s`;

/**
 * Scenario's steps grouped per outline row; a plain scenario/background is one implicit row.
 * For outlines, each group holds the report step entries (one per assertion) of that row.
 */
export const rowsOf = (s: ReportScenario): ReportRow[] =>
	s.rows ?? [
		{
			status: s.status,
			durationMs: s.durationMs,
			steps: s.steps.map((_, i) => i),
		},
	];

/** Failed steps of a scenario, flattened across rows (for the overview's "Failed Scenarios" cards). */
export const failedSteps = (s: ReportScenario): ReportStep[] =>
	s.steps.filter((st) => st.status === "failed");

/** `passed/total` label of a feature ("6/9"); 0 scenarios → "—". */
export const featureScore = (f: ReportFeature): string => {
	const t = f.counts.passed + f.counts.failed + f.counts.skipped;
	return t === 0 ? "—" : `${f.counts.passed}/${t}`;
};

/** Segment widths (0..1) of a stacked bar: passed, failed, skipped; empty when no scenarios. */
export const statusSegments = (c: ReportCounts) => {
	const t = c.passed + c.failed + c.skipped;
	return t === 0
		? null
		: {
				passed: c.passed / t,
				failed: c.failed / t,
				skipped: c.skipped / t,
			};
};

/** Sort: failed first, then skipped, then passed; stable within a status. */
export const bySeverity = <T extends { status: ReportStatus }>(a: T, b: T) =>
	STATUS_ORDER[a.status] - STATUS_ORDER[b.status];

export const plural = (n: number, s: string) => (n === 1 ? s : `${s}s`);

export type JoinedReportFeature = {
	report: ReportFeature;
	/** Location of the data.json feature with the same name; undefined when none matches. */
	path?: FeaturePath;
};

/**
 * Joins report features onto the folder tree by `Feature:` name, first match in the
 * tree winning (names may repeat across folders). Report features with no match get
 * `path: undefined`; the UI lists them as unmatched instead of binding them wrongly.
 */
export const joinReportFeatures = (
	folders: FolderNode[],
	reportFeatures: ReportFeature[],
): JoinedReportFeature[] => {
	const byName = new Map<string, FeaturePath>();
	const walk = (nodes: FolderNode[], folderPath: number[]) => {
		nodes.forEach((folder, index) => {
			const path = [...folderPath, index];
			folder.features?.forEach((feature, featureIndex) => {
				if (!byName.has(feature.name)) {
					byName.set(feature.name, { folderPath: path, featureIndex });
				}
			});
			walk(folder.folders ?? [], path);
		});
	};
	walk(folders, []);
	return reportFeatures.map((report) => ({
		report,
		path: byName.get(report.name),
	}));
};
