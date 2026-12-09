import {
	Camera,
	CircleX,
	ExternalLink,
	FileText,
	ListChecks,
	Paperclip,
	Play,
	Video,
} from "@lucide/solid";
import { createMemo, createSignal, For, Show } from "solid-js";
import { E2eBadges } from "@/components/e2e/E2eBadges";
import {
	AttachmentCard,
	AttachmentThumb,
	attachmentSummary,
} from "@/components/e2e/E2eAttachments";
import { E2eRunSteps } from "@/components/e2e/E2eRunSteps";
import { E2eVideoPlayer } from "@/components/e2e/E2eVideoPlayer";
import { Breadcrumb } from "@/components/Breadcrumb";
import { MarkdownContent } from "@/components/MarkdownContent";
import { ReportBadge } from "@/components/report/ReportBadge";
import { ReportErrorPanel } from "@/components/report/ReportErrorPanel";
import { matchBlock } from "@/components/report/ReportFeatureContent";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import {
	attachmentsOf,
	errorOf,
	formatClock,
	isImage,
	isVideo,
	sumDurations,
	videosOf,
} from "@/functions/e2e";
import { buildCrumbsIn } from "@/functions/feature";
import { formatDuration, plural } from "@/functions/report";
import { cn } from "@/lib/utils";
import type { Feature, FolderNode } from "@/schemas/data";
import type { E2eReportFeature, E2eReportScenario } from "@/schemas/e2eReport";
import type { FeaturePath } from "@/types/navigation";

type Props = {
	feature: Feature;
	path: FeaturePath;
	report: E2eReportFeature;
	scenario: E2eReportScenario;
	folders: FolderNode[];
	runId?: string;
	startedAt: string;
	env?: string;
	/** The feature page, for the breadcrumb. */
	featureHref: string;
};

const CHIP_CLASS =
	"border border-border bg-card px-3 py-1 text-xs text-muted-foreground";

/** The video's facts under the steps: what it is, where it comes from, how to open it. */
const VideoMetaCard = (props: {
	url: string;
	duration: number | undefined;
}) => (
	<div class="flex flex-col gap-2 border border-border bg-card p-3.5">
		<div class="flex items-center gap-2">
			<Video class="size-3.5 text-violet-600 dark:text-violet-400" />
			<span class="text-[13px] font-semibold">Video attachment</span>
		</div>
		<span class="font-mono text-[11px] text-muted-foreground/60">
			{formatClock(props.duration)} · page video
		</span>
		<span class="text-[11px] text-muted-foreground">
			Recorded during the run by Playwright.
		</span>
		<a
			href={props.url}
			target="_blank"
			rel="noopener noreferrer"
			class="flex w-fit items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
		>
			<ExternalLink class="size-3" />
			Open in new tab
		</a>
	</div>
);

/**
 * The scenario page: breadcrumb and badges, title and description, status / duration / video
 * chips, then the video beside its runs' steps, every attachment as a filmstrip, and the
 * failure (error with Expected / Received, next to the screenshot Playwright took).
 */
export const E2eScenarioContent = (props: Props) => {
	const s = () => props.scenario;
	const [videoDuration, setVideoDuration] = createSignal<number>();
	const dataScenario = createMemo(() => matchBlock(props.feature, s()));
	const video = createMemo(() => videosOf(s())[0]);
	const attachments = createMemo(() => attachmentsOf(s()));
	const severalProjects = createMemo(
		() => new Set(s().runs.map((r) => r.project)).size > 1,
	);
	const duration = createMemo(() =>
		formatDuration(sumDurations(s().runs.map((r) => r.durationMs))),
	);
	const failedRuns = createMemo(() =>
		s().runs.filter((r) => r.status === "failed"),
	);
	const crumbs = createMemo(() => [
		...buildCrumbsIn("/e2e/features", props.folders, props.path.folderPath, [
			{ label: props.feature.name, href: props.featureHref },
		]),
		{ label: s().name || s().keyword },
	]);

	return (
		<div class="page-frame flex flex-col gap-5">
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
				<Show when={dataScenario()?.description}>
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
					<span class={CHIP_CLASS}>{duration()}</span>
				</Show>
				<Show when={video()}>
					{(_) => (
						<span class={cn(CHIP_CLASS, "flex items-center gap-1.5")}>
							<Play class="size-3 text-violet-600 dark:text-violet-400" />
							video {formatClock(videoDuration())}
						</span>
					)}
				</Show>
			</div>

			<div class={cn("flex flex-col gap-4", video() && "lg:flex-row")}>
				<Show when={video()}>
					{(v) => (
						<E2eVideoPlayer
							url={v().url}
							onDuration={setVideoDuration}
							class="w-full lg:w-[640px] shrink-0"
						/>
					)}
				</Show>
				<div class="flex min-w-0 flex-1 flex-col gap-2">
					<div class="flex items-center gap-2">
						<ListChecks class="size-3.5 text-primary" />
						<span class="text-[13px] font-semibold">Steps</span>
						<span class="h-px flex-1" />
					</div>
					<For each={s().runs}>
						{(run) => (
							<div class="border border-border bg-card px-2.5 py-2">
								<E2eRunSteps
									run={run}
									scenarioName={s().name}
									severalProjects={severalProjects()}
									dataScenario={dataScenario()}
								/>
							</div>
						)}
					</For>
					<Show when={video()}>
						{(v) => <VideoMetaCard url={v().url} duration={videoDuration()} />}
					</Show>
				</div>
			</div>

			<Show when={attachments().length > 0}>
				<section class="flex flex-col gap-3">
					<div class="flex items-center gap-2.5">
						<Paperclip class="size-4 text-primary" />
						<h2 class="text-base font-semibold">Attachments</h2>
						<span class="bg-secondary px-2 py-px font-mono text-[11px] font-semibold text-muted-foreground">
							{attachmentSummary(attachments())}
						</span>
					</div>
					<div class="flex flex-wrap items-start gap-3">
						<For each={attachments()}>
							{(a) => (
								<AttachmentCard
									attachment={a}
									duration={isVideo(a) ? videoDuration() : undefined}
									failed={s().status === "failed"}
								/>
							)}
						</For>
					</div>
				</section>
			</Show>

			<Show when={failedRuns().length > 0}>
				<section class="flex flex-col gap-3">
					<div class="flex items-center gap-2.5">
						<CircleX class="size-4" style={{ color: "var(--type-string)" }} />
						<h2 class="text-base font-semibold">Failure</h2>
						<span class="bg-secondary px-2 py-px font-mono text-[11px] text-muted-foreground">
							{failedRuns().length} failed {plural(failedRuns().length, "run")}
						</span>
					</div>
					<For each={failedRuns()}>
						{(run) => (
							<div class="flex flex-col gap-3 lg:flex-row">
								<Show when={errorOf(run)}>
									{(error) => (
										<div class="min-w-0 flex-1">
											<ReportErrorPanel error={error()} />
										</div>
									)}
								</Show>
								<Show when={run.attachments.find(isImage)}>
									{(shot) => (
										<div class="flex w-fit flex-col gap-2">
											<AttachmentThumb attachment={shot()} size="lg" failed />
											<span class="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground/60">
												<Camera class="size-2.5" />
												captured on failure
											</span>
										</div>
									)}
								</Show>
							</div>
						)}
					</For>
				</section>
			</Show>
		</div>
	);
};
