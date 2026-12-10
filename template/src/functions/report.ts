import { exampleChips, resolveExampleVars } from "@/functions/examples";
import type { Feature, FolderNode, Scenario } from "@/schemas/data";
import type {
	ReportCounts,
	ReportError,
	ReportFeature,
	ReportRow,
	ReportScenario,
	ReportStatus,
	ReportStep,
} from "@/schemas/report";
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

/** The data.json block a report block joins onto: same rule scope, same keyword (any case) and name; a Background by its rule scope. */
export const matchBlock = (
	feature: Feature,
	scenario: Pick<ReportScenario, "name" | "keyword" | "rule">,
): Scenario | undefined => {
	const scope = scenario.rule
		? feature.rules?.find((r) => r.name === scenario.rule)
		: feature;
	if (scenario.name === "") {
		const bg = scope?.background;
		return bg
			? { id: "", keyword: bg.keyword, name: "", steps: bg.steps }
			: undefined;
	}
	return scope?.scenarios?.find(
		(c) =>
			c.name === scenario.name &&
			c.keyword.trim().toLowerCase() === scenario.keyword.trim().toLowerCase(),
	);
};

/**
 * Reverse of `matchBlock`: the index in the report's scenario list of the data.json block with
 * the same rule scope, keyword (any case) and name; undefined when the report lacks it. Names
 * may repeat, so the first match wins.
 */
export const reportScenarioIndex = (
	report: Pick<ReportFeature, "scenarios">,
	scenario: Pick<Scenario, "name" | "keyword">,
	ruleName?: string,
): number | undefined => {
	const index = report.scenarios.findIndex(
		(s) =>
			s.name === scenario.name &&
			s.rule === ruleName &&
			s.keyword.trim().toLowerCase() === scenario.keyword.trim().toLowerCase(),
	);
	return index === -1 ? undefined : index;
};

/** Sum of the durations the report gives; undefined when none ran (every step skipped). */
export const sumDuration = (scenarios: ReportScenario[]) => {
	const ran = scenarios.filter((s) => s.durationMs !== undefined);
	return ran.length === 0
		? undefined
		: ran.reduce((sum, s) => sum + (s.durationMs ?? 0), 0);
};

export type ScenarioRowView = {
	row: ReportRow;
	statuses: Map<number, { status: ReportStatus; error?: ReportError }>;
	texts?: Map<number, string>;
	vars: Record<string, string> | null;
	notRun: Set<number>;
};

/** Per-row report overlay: statuses keyed by data.json step index, substituted texts, not-run indexes. */
export const scenarioRowViews = (
	scenario: ReportScenario,
	dataScenario: Scenario,
): ScenarioRowView[] => {
	const steps = dataScenario.steps;
	const rows = rowsOf(scenario);
	const chips = exampleChips(dataScenario.examples ?? []);
	return rows.map((row, rowIndex) => {
		const statuses = new Map<
			number,
			{ status: ReportStatus; error?: ReportError }
		>();
		const texts = new Map<number, string>();
		for (const stepIndex of row.steps) {
			const step = scenario.steps[stepIndex];
			if (!step || step.index >= steps.length) continue;
			statuses.set(step.index, { status: step.status, error: step.error });
			texts.set(step.index, step.text);
		}
		const aligned = chips.length === rows.length;
		const vars = aligned
			? resolveExampleVars(dataScenario.examples ?? [], chips[rowIndex].key)
			: null;
		const reported = [...statuses.keys()];
		const lastReported = reported.length ? Math.max(...reported) : -1;
		const notRun = new Set<number>();
		for (let i = lastReported + 1; i < steps.length; i++) notRun.add(i);
		return {
			row,
			statuses,
			texts: aligned ? undefined : texts,
			vars,
			notRun,
		};
	});
};
