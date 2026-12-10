import { FileCode, FileText, FlaskConical } from "@lucide/solid";
import { Show } from "solid-js";
import { ReportProgressBar } from "@/components/report/ReportProgressBar";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import { MarkdownContent } from "@/components/shared/MarkdownContent";
import { formatDuration, plural, sumDuration } from "@/functions/report";
import type { Feature } from "@/schemas/data";
import type { ReportFeature } from "@/schemas/report";

type Props = {
	feature: Feature;
	report: ReportFeature;
	runId?: string;
};

export const ReportFeatureHeader = (props: Props) => {
	const report = () => props.report;
	const total = () =>
		report().counts.passed + report().counts.failed + report().counts.skipped;

	return (
		<>
			<div class="flex flex-wrap items-center gap-2">
				<span class="flex w-fit items-center gap-1.5 border border-border bg-card px-2.5 py-1 font-mono text-[10px] font-bold tracking-[1px] text-muted-foreground uppercase">
					<FileText class="size-3 text-muted-foreground/60" />
					Feature
				</span>
				<span class="flex w-fit items-center gap-1.5 border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
					<FileCode class="size-3 text-muted-foreground/60" />
					{report().file}
				</span>
				<Show when={props.runId}>
					<span class="flex w-fit items-center gap-1.5 border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
						<FlaskConical class="size-3 text-muted-foreground/60" />
						{props.runId}
					</span>
				</Show>
			</div>

			<div class="flex flex-col gap-3">
				<h1 class="text-3xl font-bold tracking-tight">{props.feature.name}</h1>
				<Show when={props.feature.description} keyed>
					{(description) => (
						<div class="rounded-[8px] border border-border bg-card p-5 text-muted-foreground">
							<MarkdownContent content={description.trim()} />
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
					{formatDuration(sumDuration(report().scenarios))}
				</span>
			</div>

			<ReportProgressBar counts={report().counts} />
		</>
	);
};
