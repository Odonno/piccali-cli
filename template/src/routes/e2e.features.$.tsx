import { createFileRoute } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { createMemo, Match, Switch } from "solid-js";
import { e2eReportAtom, foldersAtom, metadataAtom } from "@/atoms/state";
import { E2eFeatureContent } from "@/components/e2e/E2eFeatureContent";
import { E2eScenarioContent } from "@/components/e2e/E2eScenarioContent";
import { buildFeatureUrl, resolveFeatureBySlug } from "@/functions/feature";
import { scenarioUrl } from "@/functions/e2e";

/**
 * `/e2e/features/<folder…>/<feature>` and its scenario pages `…/scenarios/<n>` (1-based): the
 * router cannot match a fixed segment after a splat, so both live here. A path that resolves to a
 * feature as a whole is that feature's page — only otherwise does a trailing `scenarios/<n>` name
 * a scenario, so a folder called `scenarios` keeps working.
 */
const E2eFeaturePage = () => {
	const params = Route.useParams();
	const folders = useSelector(foldersAtom);
	const e2eReport = useSelector(e2eReportAtom);
	const metadata = useSelector(metadataAtom);

	const segments = createMemo(() =>
		(params()._splat ?? "").split("/").filter(Boolean),
	);
	const resolved = createMemo(() =>
		resolveFeatureBySlug(folders(), segments()),
	);
	const scenarioIndex = createMemo(() => {
		const s = segments();
		return s.at(-2) === "scenarios" && /^\d+$/.test(s.at(-1) ?? "")
			? Number(s.at(-1)) - 1
			: undefined;
	});
	const scenarioFeature = createMemo(() => {
		const i = scenarioIndex();
		return i === undefined
			? undefined
			: resolveFeatureBySlug(folders(), segments().slice(0, -2));
	});
	/** The feature page: the data.json feature and its report entry. */
	const matched = createMemo(() => {
		const r = resolved();
		const report = r
			? e2eReport()?.features.find((f) => f.name === r.feature.name)
			: undefined;
		return r && report ? { ...r, report } : undefined;
	});
	/** The scenario page: those plus the scenario at the URL's 1-based index. */
	const matchedScenario = createMemo(() => {
		const r = scenarioFeature();
		const report = r
			? e2eReport()?.features.find((f) => f.name === r.feature.name)
			: undefined;
		const index = scenarioIndex();
		const scenario = report?.scenarios[index ?? -1];
		return r && report && scenario
			? { ...r, report, scenario, index }
			: undefined;
	});
	const runId = createMemo(
		() => metadata()?.e2eReport?.runId ?? e2eReport()?.runId,
	);
	const startedAt = createMemo(() => e2eReport()?.startedAt ?? "");
	const env = createMemo(() => e2eReport()?.env);

	return (
		<Switch>
			<Match when={!e2eReport()}>
				<div class="page-frame flex h-64 items-center justify-center text-muted-foreground">
					Loading E2E report…
				</div>
			</Match>
			<Match when={scenarioIndex() === undefined && !resolved()}>
				<div class="page-frame flex h-64 items-center justify-center text-muted-foreground">
					Feature not found.
				</div>
			</Match>
			<Match when={scenarioIndex() === undefined && !matched()}>
				<div class="page-frame flex h-64 items-center justify-center text-muted-foreground">
					No E2E report for this feature.
				</div>
			</Match>
			<Match when={scenarioIndex() === undefined && matched()} keyed>
				{(m) => (
					<E2eFeatureContent
						feature={m.feature}
						path={m.path}
						report={m.report}
						folders={folders()}
						runId={runId()}
						startedAt={startedAt()}
						env={env()}
						hrefForScenario={(index) => scenarioUrl(folders(), m.path, index)}
					/>
				)}
			</Match>
			<Match when={!matchedScenario()}>
				<div class="page-frame flex h-64 items-center justify-center text-muted-foreground">
					Scenario not found.
				</div>
			</Match>
			<Match when={matchedScenario()} keyed>
				{(m) => (
					<E2eScenarioContent
						feature={m.feature}
						path={m.path}
						report={m.report}
						scenario={m.scenario}
						folders={folders()}
						runId={runId()}
						startedAt={startedAt()}
						env={env()}
						featureHref={buildFeatureUrl(folders(), m.path, "/e2e/features")}
					/>
				)}
			</Match>
		</Switch>
	);
};

export const Route = createFileRoute("/e2e/features/$")({
	component: E2eFeaturePage,
});
