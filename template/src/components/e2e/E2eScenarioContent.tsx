import { createMemo, createSignal } from "solid-js";
import { E2eAttachmentsSection } from "@/components/e2e/E2eAttachmentsSection";
import { E2eFailureSection } from "@/components/e2e/E2eFailureSection";
import { E2eScenarioHeader } from "@/components/e2e/E2eScenarioHeader";
import { E2eScenarioMedia } from "@/components/e2e/E2eScenarioMedia";
import { attachmentsOf, sumDurations, videosOf } from "@/functions/e2e";
import { formatDuration, matchBlock } from "@/functions/report";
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

	return (
		<div class="page-frame flex flex-col gap-5">
			<E2eScenarioHeader
				feature={props.feature}
				path={props.path}
				report={props.report}
				scenario={s()}
				dataScenario={dataScenario()}
				folders={props.folders}
				runId={props.runId}
				startedAt={props.startedAt}
				env={props.env}
				featureHref={props.featureHref}
				duration={duration()}
				hasVideo={Boolean(video())}
				videoDuration={videoDuration()}
			/>
			<E2eScenarioMedia
				scenario={s()}
				dataScenario={dataScenario()}
				severalProjects={severalProjects()}
				video={video()}
				videoDuration={videoDuration()}
				onDuration={setVideoDuration}
			/>
			<E2eAttachmentsSection
				attachments={attachments()}
				videoDuration={videoDuration()}
				failed={s().status === "failed"}
			/>
			<E2eFailureSection failedRuns={failedRuns()} />
		</div>
	);
};
