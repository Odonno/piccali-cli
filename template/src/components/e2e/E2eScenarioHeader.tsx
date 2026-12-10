import { FileText, Play } from "@lucide/solid";
import { createMemo, Show } from "solid-js";
import { E2eBadges } from "@/components/e2e/E2eBadges";
import { ReportBadge } from "@/components/report/ReportBadge";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { MarkdownContent } from "@/components/shared/MarkdownContent";
import { formatClock } from "@/functions/e2e";
import { buildCrumbsIn } from "@/functions/feature";
import { cn } from "@/lib/utils";
import type { Feature, FolderNode, Scenario } from "@/schemas/data";
import type { E2eReportFeature, E2eReportScenario } from "@/schemas/e2eReport";
import type { FeaturePath } from "@/types/navigation";

type Props = {
	feature: Feature;
	path: FeaturePath;
	report: E2eReportFeature;
	scenario: E2eReportScenario;
	dataScenario?: Scenario;
	folders: FolderNode[];
	runId?: string;
	startedAt: string;
	env?: string;
	featureHref: string;
	duration: string;
	hasVideo: boolean;
	videoDuration?: number;
};

const CHIP_CLASS =
	"border border-border bg-card px-3 py-1 text-xs text-muted-foreground";

export const E2eScenarioHeader = (props: Props) => {
	const s = () => props.scenario;
	const crumbs = createMemo(() => [
		...buildCrumbsIn("/e2e/features", props.folders, props.path.folderPath, [
			{ label: props.feature.name, href: props.featureHref },
		]),
		{ label: s().name || s().keyword },
	]);

	return (
		<>
			<Breadcrumb
				root={{ label: "Run Overview", href: "/e2e" }}
				items={crumbs()}
			/>
			<E2eBadges
				file={props.report.file}
				runId={props.runId}
				startedAt={props.startedAt}
				env={props.env}
			>
				<ReportBadge icon={FileText}>
					<span class="font-bold tracking-[1px]">SCENARIO</span>
				</ReportBadge>
			</E2eBadges>
			<div class="flex flex-col gap-3">
				<h1 class="text-3xl font-bold tracking-tight">
					{s().name || s().keyword}
				</h1>
				<Show when={props.dataScenario?.description}>
					{(description) => (
						<div class="rounded-[8px] border border-border bg-card p-5 text-muted-foreground">
							<MarkdownContent content={description().trim()} />
						</div>
					)}
				</Show>
			</div>
			<div class="flex flex-wrap items-center gap-2.5">
				<ReportStatusChip status={s().status} size="md" />
				<Show when={s().runs.some((r) => r.durationMs !== undefined)}>
					<span class={CHIP_CLASS}>{props.duration}</span>
				</Show>
				<Show when={props.hasVideo}>
					<span class={cn(CHIP_CLASS, "flex items-center gap-1.5")}>
						<Play class="size-3 text-violet-600 dark:text-violet-400" />
						video {formatClock(props.videoDuration)}
					</span>
				</Show>
			</div>
		</>
	);
};
