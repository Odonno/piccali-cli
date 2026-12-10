import { createMemo } from "solid-js";
import { ReportOverviewFailures } from "@/components/report/ReportOverviewFailures";
import { ReportOverviewFeatures } from "@/components/report/ReportOverviewFeatures";
import { ReportOverviewHeader } from "@/components/report/ReportOverviewHeader";
import type { ReportKind } from "@/constants/report";
import { bySeverity, type JoinedReportFeature } from "@/functions/report";
import type { Report } from "@/schemas/report";

type Props = {
	/** The normalized report. The E2E one is adapted (`toReport`) since its scenarios nest runs. */
	report: Report;
	/** Its features joined onto the folder tree. */
	joined: JoinedReportFeature[];
	/** `--test-report-run-id` / `--e2e-report-run-id`, for the badges. */
	runId?: string;
	kind: ReportKind;
	/** URL space of the feature pages. */
	base: "/report/features" | "/e2e/features";
	/** Deep link of a failed scenario for the failure cards; defaults to the feature page's anchor. */
	scenarioHref?: (
		joined: JoinedReportFeature,
		index: number,
	) => string | undefined;
};

export const ReportOverview = (props: Props) => {
	const features = createMemo(() =>
		[...props.joined].sort((a, b) => bySeverity(a.report, b.report)),
	);

	return (
		<div class="page-frame flex flex-col gap-3">
			<ReportOverviewHeader
				report={props.report}
				runId={props.runId}
				kind={props.kind}
			/>
			<ReportOverviewFeatures joined={features()} base={props.base} />
			<ReportOverviewFailures
				joined={features()}
				base={props.base}
				scenarioHref={props.scenarioHref}
			/>
		</div>
	);
};
