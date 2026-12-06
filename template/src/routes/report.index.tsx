import { createFileRoute } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { Show } from "solid-js";
import { reportAtom } from "@/atoms/state";
import { LoadingState } from "@/components/LoadingState";
import { ReportOverview } from "@/components/report/ReportOverview";

const ReportIndexPage = () => {
	const report = useSelector(reportAtom);

	return (
		// The report loads apart from the features, so it gets its own loading state.
		<Show when={report()} fallback={<LoadingState />}>
			<ReportOverview />
		</Show>
	);
};

export const Route = createFileRoute("/report/")({
	component: ReportIndexPage,
});
