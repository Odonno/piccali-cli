import {
	CircleCheck,
	CircleMinus,
	CircleX,
	FileCode,
	Globe,
	Terminal,
	Timer,
} from "@lucide/solid";
import { createMemo, Show } from "solid-js";
import { ReportBadge } from "@/components/report/ReportBadge";
import { StatCard } from "@/components/shared/StatCard";
import { REPORT_KIND, STATUS_COLOR, type ReportKind } from "@/constants/report";
import { formatDate } from "@/functions/date";
import { runLabel } from "@/functions/e2e";
import { formatDuration } from "@/functions/report";
import { cn } from "@/lib/utils";
import type { Report } from "@/schemas/report";

type Props = {
	report: Report;
	runId?: string;
	kind: ReportKind;
};

export const ReportOverviewHeader = (props: Props) => {
	const kind = () => REPORT_KIND[props.kind];
	const startedAt = createMemo(() => new Date(props.report.startedAt));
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
	const runChip = createMemo(() => {
		const runId = props.runId ?? props.report.runId;
		return props.kind === "e2e"
			? runLabel(runId, startedAt())
			: (runId ?? formatDate(startedAt()));
	});

	return (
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
				scenario{totalScenarios() !== 1 ? "s" : ""} · {totalSteps()} step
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
	);
};
