import {
	CircleCheck,
	CircleMinus,
	CircleX,
	FileCode,
	FlaskConical,
	ListChecks,
	Terminal,
	Timer,
} from "lucide-solid";
import {
	type Component,
	createMemo,
	createSignal,
	For,
	Show,
	type JSX,
} from "solid-js";
import { useSelector } from "@tanstack/solid-store";
import {
	foldersAtom,
	metadataAtom,
	reportAtom,
	reportJoinAtom,
} from "@/atoms/state";
import { SectionHeader } from "@/components/SectionHeader";
import { StatCard } from "@/components/StatCard";
import { ReportFailureCard } from "@/components/report/ReportFailureCard";
import { ReportFeatureRow } from "@/components/report/ReportFeatureRow";
import { STATUS_COLOR } from "@/constants/report";
import { formatDate } from "@/functions/date";
import { buildCrumbsIn, buildFeatureUrl } from "@/functions/feature";
import {
	bySeverity,
	formatDuration,
	plural,
	type JoinedReportFeature,
} from "@/functions/report";
import type { FolderNode } from "@/schemas/data";

type Filter = "all" | "failed" | "skipped";

/** Mono 11px chip with an icon, as the mockup's badge row. */
const Badge = (props: {
	icon: Component<{ class?: string }>;
	children: JSX.Element;
}) => (
	<span class="flex w-fit shrink-0 items-center gap-1.5 border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
		<props.icon class="size-3 text-muted-foreground/60" />
		{props.children}
	</span>
);

/** `features/<folder>/…/` label of a joined feature, or the spec file for an unmatched one. */
const pathLabelOf = (folders: FolderNode[], joined: JoinedReportFeature) => {
	if (!joined.path) return joined.report.file;
	const crumbs = buildCrumbsIn("/features", folders, joined.path.folderPath);
	return `${crumbs.map((c) => c.label).join("/")}/`;
};

const REPORT_FEATURE_LIMIT = 8;
const FAILURE_LIMIT = 5;

export const ReportOverview = () => {
	const report = useSelector(reportAtom);
	const joined = useSelector(reportJoinAtom);
	const metadata = useSelector(metadataAtom);
	const folders = useSelector(foldersAtom);

	const [filter, setFilter] = createSignal<Filter>("all");
	const [showAllFeatures, setShowAllFeatures] = createSignal(false);
	const [showAllFailures, setShowAllFailures] = createSignal(false);

	const features = createMemo(() =>
		[...joined()].sort((a, b) => bySeverity(a.report, b.report)),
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

	const totalDuration = createMemo(() =>
		(report()?.features ?? []).reduce(
			(sum, f) =>
				sum + f.scenarios.reduce((s, sc) => s + (sc.durationMs ?? 0), 0),
			0,
		),
	);
	const totalSteps = createMemo(() =>
		(report()?.features ?? []).reduce(
			(sum, f) => sum + f.scenarios.reduce((s, sc) => s + sc.steps.length, 0),
			0,
		),
	);
	const totalScenarios = createMemo(() => {
		const t = report()?.totals;
		return t ? t.passed + t.failed + t.skipped : 0;
	});

	const startedAt = createMemo(() => new Date(report()?.startedAt ?? 0));

	return (
		<Show when={report()} keyed>
			{(r) => (
				<div class="page-frame flex flex-col gap-3">
					<div class="flex flex-col gap-3">
						<div class="flex flex-wrap items-center gap-2">
							<Badge icon={FlaskConical}>
								<span class="font-bold tracking-[1px]">TEST REPORT</span>
							</Badge>
							<Badge icon={FileCode}>
								{metadata()?.testReport?.runId ?? formatDate(startedAt())}
							</Badge>
							<Badge icon={Timer}>{formatDate(startedAt())}</Badge>
							<Show when={r.env}>
								{(env) => (
									<Badge icon={Terminal}>
										<span class="font-mono">{env()}</span>
									</Badge>
								)}
							</Show>
						</div>
						<h1 class="text-3xl font-bold tracking-tight">Test Run Overview</h1>
						<p class="text-[15px] text-muted-foreground">
							Imported from {r.env ? `${r.env} · ` : ""}
							{r.features.length} feature file
							{r.features.length !== 1 ? "s" : ""} · {totalScenarios()} scenario
							{totalScenarios() !== 1 ? "s" : ""} · {totalSteps()} step
							{totalSteps() !== 1 ? "s" : ""}
						</p>

						<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
							<StatCard
								icon={<CircleCheck class="size-4.5" />}
								value={r.totals.passed}
								label="scenarios passed"
								color={STATUS_COLOR.passed.text}
							/>
							<StatCard
								icon={<CircleX class="size-4.5" />}
								value={r.totals.failed}
								label="scenarios failed"
								color={STATUS_COLOR.failed.text}
							/>
							<StatCard
								icon={<CircleMinus class="size-4.5" />}
								value={r.totals.skipped}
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
							count={r.features.length}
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
										aria-pressed={filter() === pill.key}
										onClick={() => setFilter(pill.key)}
										class="h-8 rounded-md border px-3.5 font-mono text-xs transition-opacity"
										classList={{
											"bg-secondary font-semibold": filter() === pill.key,
											"opacity-40": filter() !== pill.key,
										}}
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
												? buildFeatureUrl(folders(), j.path, "/report/features")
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
												href={
													path
														? `${buildFeatureUrl(folders(), path, "/report/features")}#scenario-${index}`
														: undefined
												}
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
			)}
		</Show>
	);
};
