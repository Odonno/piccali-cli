import { createFileRoute } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { createMemo, Match, Switch } from "solid-js";
import {
	foldersAtom,
	metadataAtom,
	reportAtom,
	reportFeaturesAtom,
} from "@/atoms/state";
import { ReportFeatureContent } from "@/components/report/ReportFeatureContent";
import { resolveFeatureBySlug } from "@/functions/feature";

const ReportFeaturePage = () => {
	const params = Route.useParams();
	const folders = useSelector(foldersAtom);
	const report = useSelector(reportAtom);
	const reportFeatures = useSelector(reportFeaturesAtom);
	const metadata = useSelector(metadataAtom);

	const segments = createMemo(() =>
		(params()._splat ?? "").split("/").filter(Boolean),
	);
	const resolved = createMemo(() =>
		resolveFeatureBySlug(folders(), segments()),
	);
	const reportFeature = createMemo(() => {
		const name = resolved()?.feature.name;
		return name ? reportFeatures().find((f) => f.name === name) : undefined;
	});
	/** Both resolved: the feature page needs the data.json feature and its report entry. */
	const matched = createMemo(() => {
		const r = resolved();
		const f = reportFeature();
		return r && f ? { ...r, report: f } : undefined;
	});

	return (
		<Switch>
			<Match when={!report()}>
				<div class="page-frame flex h-64 items-center justify-center text-muted-foreground">
					Loading test report…
				</div>
			</Match>
			<Match when={!resolved()}>
				<div class="page-frame flex h-64 items-center justify-center text-muted-foreground">
					Feature not found.
				</div>
			</Match>
			<Match when={!matched()}>
				<div class="page-frame flex h-64 items-center justify-center text-muted-foreground">
					No test report for this feature.
				</div>
			</Match>
			<Match when={matched()} keyed>
				{(m) => (
					<ReportFeatureContent
						feature={m.feature}
						path={m.path}
						report={m.report}
						runId={metadata()?.testReport?.runId ?? report()?.runId}
						folders={folders()}
					/>
				)}
			</Match>
		</Switch>
	);
};

export const Route = createFileRoute("/report/features/$")({
	component: ReportFeaturePage,
});
