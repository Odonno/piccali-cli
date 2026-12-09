import {
	CircleCheck,
	CircleMinus,
	CircleX,
	FileCode,
	Globe,
	ListChecks,
	Terminal,
	Timer,
} from "@lucide/solid";
import { createMemo, createSignal, For, Show } from "solid-js";
import { cn } from "@/lib/utils";
import { useSelector } from "@tanstack/solid-store";
import { foldersAtom } from "@/atoms/state";
import { ReportBadge } from "@/components/report/ReportBadge";
import { ReportFailureCard } from "@/components/report/ReportFailureCard";
import { ReportFeatureRow } from "@/components/report/ReportFeatureRow";
import { SectionHeader } from "@/components/SectionHeader";
import { StatCard } from "@/components/StatCard";
import { REPORT_KIND, STATUS_COLOR, type ReportKind } from "@/constants/report";
import { formatDate } from "@/functions/date";
import { runLabel } from "@/functions/e2e";
import { buildCrumbsIn, buildFeatureUrl } from "@/functions/feature";
import {
	bySeverity,
	formatDuration,
	plural,
	type JoinedReportFeature,
} from "@/functions/report";
import type { FolderNode } from "@/schemas/data";
import type { Report } from "@/schemas/report";

type Filter = "all" | "failed" | "skipped";

type Props = {
	/** The normalized report. The E2E one is adapted (`toReport`) since its scenarios nest runs. */
	report: Report;
	/** Its features joined onto the folder tree. */
	joined: JoinedReportFeature[];
	/** `--test-report-run-id` / `--e2e-report-run-id`, for the badges. */
	runId?: string;
	kind: ReportKind;
	/** URL space of the feature pages. */
	base: "/report/features" | "/e2e/features";
	/** Deep link of a failed scenario for the failure cards; defaults to the feature page's anchor. */
	scenarioHref?: (
		joined: JoinedReportFeature,
		index: number,
	) => string | undefined;
};

/** `features/<folder>/…/` label of a joined feature, or the spec file for an unmatched one. */
const pathLabelOf = (folders: FolderNode[], joined: JoinedReportFeature) => {
	if (!joined.path) return joined.report.file;
	const crumbs = buildCrumbsIn("/features", folders, joined.path.folderPath);
	return `${crumbs.map((c) => c.label).join("/")}/`;
};

const REPORT_FEATURE_LIMIT = 8;
const FAILURE_LIMIT = 5;

export const ReportOverview = (props: Props) => {
	const folders = useSelector(foldersAtom);
	const kind = () => REPORT_KIND[props.kind];

	const [filter, setFilter] = createSignal<Filter>("all");
	const [showAllFeatures, setShowAllFeatures] = createSignal(false);
	const [showAllFailures, setShowAllFailures] = createSignal(false);

	const features = createMemo(() =>
		[...props.joined].sort((a, b) => bySeverity(a.report, b.report)),
	);
	const failedCount = createMemo(
		() => features().filter((j) => j.report.status === "failed").length,
	);
	const skippedCount = createMemo(
		() => features().filter((j) => j.report.counts.skipped > 0).length,
	);
	const visibleFeatures = createMemo(() => {
		const list = features().filter((j) => {
			switch (filter()) {
				case "failed":
					return j.report.status === "failed";
				case "skipped":
					return j.report.counts.skipped > 0;
				default:
					return true;
			}
		});
		return showAllFeatures() ? list : list.slice(0, REPORT_FEATURE_LIMIT);
	});
	const hiddenFeatures = createMemo(
		() => features().length - (showAllFeatures() ? 0 : REPORT_FEATURE_LIMIT),
	);

	/** Failed scenarios with their feature, in report order (severity is implied: all failed). */
	const failures = createMemo(() =>
		features().flatMap((j) =>
			j.report.scenarios
				.filter((s) => s.status === "failed")
				.map((scenario) => ({ scenario, feature: j.report, path: j.path })),
		),
	);
	const visibleFailures = createMemo(() =>
		showAllFailures() ? failures() : failures().slice(0, FAILURE_LIMIT),
	);
	const failureHref = (j: JoinedReportFeature, index: number) =>
		props.scenarioHref
			? props.scenarioHref(j, index)
			: j.path
				? `${buildFeatureUrl(folders(), j.path, props.base)}#scenario-${index}`
				: undefined;

	const totalDuration = createMemo(() =>
		props.report.features.reduce(
			(sum, f) =>
				sum + f.scenarios.reduce((s, sc) => s + (sc.durationMs ?? 0), 0),
			0,
		),
	);
	const totalSteps = createMemo(() =>
		props.report.features.reduce(
			(sum, f) => sum + f.scenarios.reduce((s, sc) => s + sc.steps.length, 0),
			0,
		),
	);
	const totalScenarios = createMemo(() => {
		const t = props.report.totals;
		return t.passed + t.failed + t.skipped;
	});

	const startedAt = createMemo(() => new Date(props.report.startedAt));
	/** The run chip: the CLI's run id, else the date; the E2E report appends how long ago it ran. */
	const runChip = createMemo(() => {
		const runId = props.runId ?? props.report.runId;
		return props.kind === "e2e"
			? runLabel(runId, startedAt())
			: (runId ?? formatDate(startedAt()));
	});

	return (
		<div class="page-frame flex flex-col gap-3">
			<div class="flex flex-col gap-3">
				<div class="flex flex-wrap items-center gap-2">
					<ReportBadge icon={kind().icon}>
						<span
							class={cn(
								"font-bold tracking-[1px]",
								props.kind === "e2e" && "text-violet-600 dark:text-violet-400",
							)}
						>
							{kind().label}
						</span>
					</ReportBadge>
					<ReportBadge icon={FileCode}>{runChip()}</ReportBadge>
					<ReportBadge icon={Timer}>{formatDate(startedAt())}</ReportBadge>
					<Show when={props.report.env} keyed>
						{(env) => (
							<ReportBadge icon={props.kind === "e2e" ? Globe : Terminal}>
								<span class="font-mono">{env}</span>
							</ReportBadge>
						)}
					</Show>
				</div>
				<h1 class="text-3xl font-bold tracking-tight">{kind().title}</h1>
				<p class="text-[15px] text-muted-foreground">
					Imported from {props.report.env ? `${props.report.env} · ` : ""}
					{props.report.features.length} feature file
					{props.report.features.length !== 1 ? "s" : ""} · {totalScenarios()}{" "}
					scenario
					{totalScenarios() !== 1 ? "s" : ""} · {totalSteps()} step
					{totalSteps() !== 1 ? "s" : ""}
				</p>

				<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
					<StatCard
						icon={<CircleCheck class="size-4.5" />}
						value={props.report.totals.passed}
						label="scenarios passed"
						color={STATUS_COLOR.passed.text}
					/>
					<StatCard
						icon={<CircleX class="size-4.5" />}
						value={props.report.totals.failed}
						label="scenarios failed"
						color={STATUS_COLOR.failed.text}
					/>
					<StatCard
						icon={<CircleMinus class="size-4.5" />}
						value={props.report.totals.skipped}
						label="scenarios skipped"
						color={STATUS_COLOR.skipped.text}
					/>
					<StatCard
						icon={<Timer class="size-4.5" />}
						value={formatDuration(totalDuration())}
						label="total duration"
						color="var(--primary)"
					/>
				</div>
			</div>

			<section class="flex flex-col gap-3">
				<SectionHeader
					icon={ListChecks}
					label="Feature Results"
					count={props.report.features.length}
				/>
				<div class="flex flex-wrap items-center gap-2">
					<For
						each={[
							{ key: "all" as Filter, label: `All (${features().length})` },
							{
								key: "failed" as Filter,
								label: `Failed (${failedCount()})`,
							},
							{
								key: "skipped" as Filter,
								label: `Has skips (${skippedCount()})`,
							},
						]}
					>
						{(pill) => (
							<button
								type="button"
								aria-pressed={filter() === pill.key ? "true" : "false"}
								onClick={() => setFilter(pill.key)}
								class={cn(
									"h-8 rounded-md border px-3.5 font-mono text-xs transition-opacity",
									filter() === pill.key && "bg-secondary font-semibold",
									filter() !== pill.key && "opacity-40",
								)}
							>
								{pill.label}
							</button>
						)}
					</For>
				</div>
				<div class="flex flex-col gap-2">
					<For each={visibleFeatures()}>
						{(j) => (
							<ReportFeatureRow
								joined={j}
								pathLabel={pathLabelOf(folders(), j)}
								href={
									j.path
										? buildFeatureUrl(folders(), j.path, props.base)
										: undefined
								}
							/>
						)}
					</For>
					<Show when={hiddenFeatures() > 0}>
						<button
							type="button"
							onClick={() => setShowAllFeatures(true)}
							class="flex w-fit items-center gap-2 p-1 text-xs text-muted-foreground/60 italic hover:text-muted-foreground"
						>
							{hiddenFeatures()} more feature
							{hiddenFeatures() !== 1 ? "s" : ""}
						</button>
					</Show>
				</div>
			</section>

			<Show when={failures().length > 0}>
				<section class="flex flex-col gap-3">
					<SectionHeader
						icon={CircleX}
						label="Failed Scenarios"
						count={failures().length}
					/>
					<div class="flex flex-col gap-2">
						<For each={visibleFailures()}>
							{({ scenario, feature, path }) => {
								const index = feature.scenarios.indexOf(scenario);
								return (
									<ReportFailureCard
										scenario={scenario}
										feature={feature}
										href={failureHref({ report: feature, path }, index)}
									/>
								);
							}}
						</For>
						<Show when={failures().length > visibleFailures().length}>
							<button
								type="button"
								onClick={() => setShowAllFailures(true)}
								class="flex w-fit items-center gap-2 p-1 text-xs text-muted-foreground/60 italic hover:text-muted-foreground"
							>
								{failures().length - visibleFailures().length} more{" "}
								{plural(
									failures().length - visibleFailures().length,
									"failure",
								)}
							</button>
						</Show>
					</div>
				</section>
			</Show>
		</div>
	);
};
