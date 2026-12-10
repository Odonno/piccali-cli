import { createMemo, Show } from "solid-js";
import { E2eBadges } from "@/components/e2e/E2eBadges";
import { ReportProgressBar } from "@/components/report/ReportProgressBar";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { MarkdownContent } from "@/components/shared/MarkdownContent";
import { featureTitle, sumDurations } from "@/functions/e2e";
import { buildCrumbsIn } from "@/functions/feature";
import { formatDuration, plural } from "@/functions/report";
import type { Feature, FolderNode } from "@/schemas/data";
import type { E2eReportFeature } from "@/schemas/e2eReport";
import type { FeaturePath } from "@/types/navigation";

type Props = {
	feature: Feature;
	path: FeaturePath;
	report: E2eReportFeature;
	folders: FolderNode[];
	runId?: string;
	startedAt: string;
	env?: string;
};

export const E2eFeatureHeader = (props: Props) => {
	const report = () => props.report;
	const total = () => {
		const c = report().counts;
		return c.passed + c.failed + c.skipped;
	};
	const duration = createMemo(() =>
		formatDuration(
			sumDurations(
				report().scenarios.flatMap((s) => s.runs.map((r) => r.durationMs)),
			),
		),
	);
	const crumbs = createMemo(() =>
		buildCrumbsIn("/e2e/features", props.folders, props.path.folderPath, [
			{ label: props.feature.name },
		]),
	);

	return (
		<>
			<Breadcrumb
				root={{ label: "Run Overview", href: "/e2e" }}
				items={crumbs()}
			/>
			<E2eBadges
				file={report().file}
				runId={props.runId}
				startedAt={props.startedAt}
				env={props.env}
			/>
			<div class="flex flex-col gap-3">
				<h1 class="text-3xl font-bold tracking-tight">
					{featureTitle(props.feature.name)}
				</h1>
				<Show when={props.feature.description}>
					{(description) => (
						<div class="rounded-[8px] border border-border bg-card p-5 text-muted-foreground">
							<MarkdownContent content={description().trim()} />
						</div>
					)}
				</Show>
			</div>
			<div class="flex flex-wrap items-center gap-2.5">
				<ReportStatusChip status={report().status} size="md" />
				<span class="border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
					{report().counts.passed} / {total()} scenarios passed
				</span>
				<span class="border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
					{[
						report().counts.failed > 0 &&
							`${report().counts.failed} ${plural(report().counts.failed, "failure")}`,
						report().counts.skipped > 0 &&
							`${report().counts.skipped} ${plural(report().counts.skipped, "skip")}`,
					]
						.filter(Boolean)
						.join(" · ") || "no failures"}
				</span>
				<span class="border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground/60">
					{duration()}
				</span>
			</div>
			<ReportProgressBar counts={report().counts} />
		</>
	);
};
