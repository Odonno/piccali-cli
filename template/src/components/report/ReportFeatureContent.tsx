import { createMemo } from "solid-js";
import { ReportFeatureHeader } from "@/components/report/ReportFeatureHeader";
import { ReportFeatureScenarios } from "@/components/report/ReportFeatureScenarios";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { buildCrumbsIn } from "@/functions/feature";
import type { Feature, FolderNode } from "@/schemas/data";
import type { ReportFeature } from "@/schemas/report";
import type { FeaturePath } from "@/types/navigation";

type Props = {
	feature: Feature;
	path: FeaturePath;
	report: ReportFeature;
	/** `--test-report-run-id`, for the run chip. */
	runId?: string;
	folders: FolderNode[];
};

export const ReportFeatureContent = (props: Props) => {
	const crumbs = createMemo(() =>
		buildCrumbsIn("/report/features", props.folders, props.path.folderPath, [
			{ label: props.feature.name },
		]),
	);

	return (
		<div class="page-frame flex flex-col gap-5">
			<Breadcrumb
				root={{ label: "Run Overview", href: "/report" }}
				items={crumbs()}
			/>
			<ReportFeatureHeader
				feature={props.feature}
				report={props.report}
				runId={props.runId}
			/>
			<ReportFeatureScenarios feature={props.feature} report={props.report} />
		</div>
	);
};
