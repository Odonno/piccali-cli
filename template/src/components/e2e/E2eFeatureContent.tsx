import { ListChecks } from "@lucide/solid";
import { createMemo, Show } from "solid-js";
import { E2eBackgroundCard } from "@/components/e2e/E2eBackgroundCard";
import { E2eFeatureHeader } from "@/components/e2e/E2eFeatureHeader";
import { E2eScenarioGroups } from "@/components/e2e/E2eScenarioGroups";
import { SectionHeader } from "@/components/shared/SectionHeader";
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
	/** The scenario page of the 0-based scenario. */
	hrefForScenario: (index: number) => string;
};

export const E2eFeatureContent = (props: Props) => {
	const background = createMemo(() => {
		const r = props.report.background;
		const steps = props.feature.background?.steps;
		return r && steps ? { report: r, steps } : undefined;
	});

	return (
		<div class="page-frame flex flex-col gap-5">
			<E2eFeatureHeader
				feature={props.feature}
				path={props.path}
				report={props.report}
				folders={props.folders}
				runId={props.runId}
				startedAt={props.startedAt}
				env={props.env}
			/>
			<section class="flex flex-col gap-3">
				<SectionHeader
					icon={ListChecks}
					label="Scenarios"
					count={props.report.scenarios.length}
				/>
				<Show when={background()}>
					{(bg) => (
						<E2eBackgroundCard background={bg().report} steps={bg().steps} />
					)}
				</Show>
				<E2eScenarioGroups
					feature={props.feature}
					report={props.report}
					hrefForScenario={props.hrefForScenario}
				/>
			</section>
		</div>
	);
};
