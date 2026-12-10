import { ExternalLink, ListChecks, Video } from "@lucide/solid";
import { For, Show } from "solid-js";
import { E2eRunSteps } from "@/components/e2e/E2eRunSteps";
import { E2eVideoPlayer } from "@/components/e2e/E2eVideoPlayer";
import { formatClock } from "@/functions/e2e";
import { cn } from "@/lib/utils";
import type { Scenario } from "@/schemas/data";
import type {
	E2eReportAttachment,
	E2eReportScenario,
} from "@/schemas/e2eReport";

type Props = {
	scenario: E2eReportScenario;
	dataScenario?: Scenario;
	severalProjects: boolean;
	video?: E2eReportAttachment;
	videoDuration?: number;
	onDuration: (duration: number) => void;
};

export const E2eScenarioMedia = (props: Props) => {
	const s = () => props.scenario;
	return (
		<div class={cn("flex flex-col gap-4", props.video && "lg:flex-row")}>
			<Show when={props.video}>
				{(video) => (
					<E2eVideoPlayer
						url={video().url}
						onDuration={props.onDuration}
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
								severalProjects={props.severalProjects}
								dataScenario={props.dataScenario}
							/>
						</div>
					)}
				</For>
				<Show when={props.video}>
					{(video) => (
						<VideoMetaCard url={video().url} duration={props.videoDuration} />
					)}
				</Show>
			</div>
		</div>
	);
};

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
