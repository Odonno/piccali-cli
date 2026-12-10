import { createFileRoute } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { Show } from "solid-js";
import { metadataAtom, reportAtom, reportJoinAtom } from "@/atoms/state";
import { ReportOverview } from "@/components/report/ReportOverview";
import { LoadingState } from "@/components/shared/LoadingState";

const ReportIndexPage = () => {
	const report = useSelector(reportAtom);
	const joined = useSelector(reportJoinAtom);
	const metadata = useSelector(metadataAtom);

	return (
		// The report loads apart from the features, so it gets its own loading state.
		<Show when={report()} fallback={<LoadingState />}>
			{(r) => (
				<ReportOverview
					report={r()}
					joined={joined()}
					runId={metadata()?.testReport?.runId ?? r().runId}
					kind="test"
					base="/report/features"
				/>
			)}
		</Show>
	);
};

export const Route = createFileRoute("/report/")({
	component: ReportIndexPage,
});
