import { formatDate, formatRelative } from "@/functions/date";
import { buildFeatureUrl } from "@/functions/feature";
import { plural } from "@/functions/report";
import type { FolderNode } from "@/schemas/data";
import type {
	E2eReport,
	E2eReportAttachment,
	E2eReportError,
	E2eReportFeature,
	E2eReportRun,
	E2eReportScenario,
} from "@/schemas/e2eReport";
import type {
	Report,
	ReportFeature,
	ReportScenario,
	ReportStep,
} from "@/schemas/report";
import type { FeaturePath } from "@/types/navigation";

// ─── Overview adapter ────────────────────────────────────────────────────────
// The shared overview (feature rows, failure cards, stats) reads the Vitest shape. An E2E
// scenario nests its executions in `runs` (one per Examples row × project); flattening them
// into one step list is all the overview needs. The E2E pages themselves read the real shape.

export const toReportScenario = (s: E2eReportScenario): ReportScenario => {
	// The overview's failure cards are summaries: a step's error keeps its first line only (the
	// scenario page shows the whole message).
	const steps: ReportStep[] = s.runs.flatMap((run) =>
		run.steps.map((step) =>
			step.error
				? {
						...step,
						error: {
							...step.error,
							message: step.error.message.split("\n")[0],
						},
					}
				: step,
		),
	);
	const ran = s.runs.filter((run) => run.durationMs !== undefined);
	return {
		name: s.name,
		keyword: s.keyword,
		rule: s.rule,
		status: s.status,
		durationMs:
			ran.length === 0
				? undefined
				: ran.reduce((sum, run) => sum + (run.durationMs ?? 0), 0),
		steps,
	};
};

export const toReportFeature = (f: E2eReportFeature): ReportFeature => ({
	name: f.name,
	file: f.file,
	status: f.status,
	counts: f.counts,
	scenarios: f.scenarios.map(toReportScenario),
});

export const toReport = (r: E2eReport): Report => ({
	startedAt: r.startedAt,
	runId: r.runId,
	env: r.env,
	totals: r.totals,
	features: r.features.map(toReportFeature),
});

// ─── URLs & titles ───────────────────────────────────────────────────────────

/** Scenario page of the 0-based scenario of a feature (`…/scenarios/1` is the first). */
export const scenarioUrl = (
	folders: FolderNode[],
	path: FeaturePath,
	index: number,
) =>
	`${buildFeatureUrl(folders, path, "/e2e/features")}/scenarios/${index + 1}`;

/** CamelCase → spaced, case kept (`SearchByVin` → `Search By Vin`, `VINLookup` → `VIN Lookup`); a spaced name is unchanged. */
export const featureTitle = (name: string) =>
	name
		.replace(/(?<=[a-z0-9])(?=[A-Z])/g, " ")
		.replace(/(?<=[A-Z])(?=[A-Z][a-z])/g, " ");

/** The run chip: the CLI's run id and how long ago the run started, else the date. */
export const runLabel = (runId: string | undefined, startedAt: Date) =>
	runId ? `${runId} · ${formatRelative(startedAt)}` : formatDate(startedAt);

// ─── Attachments & errors ────────────────────────────────────────────────────

export const isVideo = (a: E2eReportAttachment) =>
	a.contentType.startsWith("video/");
export const isImage = (a: E2eReportAttachment) =>
	a.contentType.startsWith("image/");

/** The scenario's videos, across its runs (Playwright's `video` attachment). */
export const videosOf = (s: E2eReportScenario): E2eReportAttachment[] =>
	attachmentsOf(s).filter(isVideo);

/** Every attachment of a scenario, across its runs. */
export const attachmentsOf = (s: E2eReportScenario): E2eReportAttachment[] =>
	s.runs.flatMap((run) => run.attachments);

/** "1 video · 2 screenshots · 1 file", for the attachments section header. */
export const attachmentSummary = (list: E2eReportAttachment[]) => {
	const videos = list.filter(isVideo).length;
	const images = list.filter(isImage).length;
	const files = list.length - videos - images;
	return [
		videos > 0 && `${videos} ${plural(videos, "video")}`,
		images > 0 && `${images} ${plural(images, "screenshot")}`,
		files > 0 && `${files} ${plural(files, "file")}`,
	]
		.filter(Boolean)
		.join(" · ");
};

/** Seconds → `m:ss` (`0:24`, `12:05`); `—` while unknown. */
export const formatClock = (seconds: number | undefined) =>
	seconds === undefined || Number.isNaN(seconds)
		? "—"
		: `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** The error to show for a failed run: its failing step's, else the scenario-level one (a Background failure). */
export const errorOf = (run: E2eReportRun): E2eReportError | undefined =>
	run.steps.find((s) => s.error)?.error ?? run.error;

/** Sum of the durations the report gives; undefined when none ran (every run skipped). */
export const sumDurations = (
	durations: (number | undefined)[],
): number | undefined => {
	const ran = durations.filter((d) => d !== undefined);
	return ran.length === 0
		? undefined
		: ran.reduce<number>((sum, d) => sum + (d ?? 0), 0);
};
