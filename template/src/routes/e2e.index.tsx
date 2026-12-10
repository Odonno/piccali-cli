import { createFileRoute } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { createMemo, Show } from "solid-js";
import {
	e2eReportAtom,
	e2eReportJoinAtom,
	foldersAtom,
	metadataAtom,
} from "@/atoms/state";
import { ReportOverview } from "@/components/report/ReportOverview";
import { LoadingState } from "@/components/shared/LoadingState";
import { scenarioUrl, toReport } from "@/functions/e2e";

const E2eIndexPage = () => {
	const e2eReport = useSelector(e2eReportAtom);
	const joined = useSelector(e2eReportJoinAtom);
	const metadata = useSelector(metadataAtom);
	const folders = useSelector(foldersAtom);
	// The shared overview reads the Vitest shape: the E2E report's runs are flattened into it.
	const report = createMemo(() => {
		const r = e2eReport();
		return r && toReport(r);
	});

	return (
		<Show when={report()} fallback={<LoadingState />}>
			{(r) => (
				<ReportOverview
					report={r()}
					joined={joined()}
					runId={metadata()?.e2eReport?.runId ?? r().runId}
					kind="e2e"
					base="/e2e/features"
					scenarioHref={(j, index) =>
						j.path ? scenarioUrl(folders(), j.path, index) : undefined
					}
				/>
			)}
		</Show>
	);
};

export const Route = createFileRoute("/e2e/")({
	component: E2eIndexPage,
});
