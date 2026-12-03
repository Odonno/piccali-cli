import {
	createFileRoute,
	useNavigate,
	useRouter,
} from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { createEffect, createMemo, Match, Switch } from "solid-js";
import { foldersAtom } from "@/atoms/state";
import { FeatureContent } from "@/components/FeatureContent";
import { FolderContent } from "@/components/FolderContent";
import {
	parseExampleParam,
	parseScenarioParam,
} from "@/functions/activeScenario";
import type { ExampleRowKey } from "@/functions/examples";
import {
	resolveFeatureBySlug,
	resolveFolderBySlug,
	resolveRuleBySlug,
} from "@/functions/feature";

const FeatureOrRulePage = () => {
	const params = Route.useParams();
	const search = Route.useSearch();
	const navigate = useNavigate();
	const router = useRouter();

	const folders = useSelector(foldersAtom);

	const splat = () => params()._splat ?? "";
	const segments = createMemo(() => splat().split("/").filter(Boolean));

	/** Location of scenario `index` (0-based). A pinned example row travels along; each scenario honours it only when it has that row. */
	const scenarioLocation = (index: number) => ({
		to: "/features/$",
		params: { _splat: splat() },
		search: { scenario: index + 1, example: search().example } as FeatureSearch,
	});

	/** Selects the scenario at `index` (0-based) through the URL, without adding a history entry. */
	const selectScenario = (index: number) =>
		navigate({ ...scenarioLocation(index), replace: true });

	/** Pins (or clears, with null) an example row through the URL, without adding a history entry. */
	const selectExample = (key: ExampleRowKey | null) =>
		navigate({
			to: "/features/$",
			params: { _splat: splat() },
			search: { ...search(), example: key ?? undefined },
			replace: true,
		});

	/** Shareable URL of a scenario — scenario only, a pinned row is not part of it; built through the router so the single-file build's hash routes come out right. */
	const hrefForScenario = (index: number) =>
		new URL(
			router.history.createHref(
				router.buildLocation({
					...scenarioLocation(index),
					search: { scenario: index + 1 },
				}).href,
			),
			location.href,
		).href;

	// Detect rule URL: contains "/rules/" segment
	const rulesIdx = createMemo(() => segments().indexOf("rules"));
	const isRulePage = createMemo(
		() => rulesIdx() !== -1 && rulesIdx() === segments().length - 2,
	);

	const featureSegments = createMemo(() =>
		isRulePage() ? segments().slice(0, rulesIdx()) : segments(),
	);
	const ruleSlug = createMemo(() =>
		isRulePage() ? segments()[segments().length - 1] : null,
	);

	const resolved = createMemo(() =>
		resolveFeatureBySlug(folders(), featureSegments()),
	);

	// Folder pages share the feature URL space; features are tried first (see resolveFolderBySlug).
	const resolvedFolder = createMemo(() =>
		isRulePage() ? undefined : resolveFolderBySlug(folders(), segments()),
	);

	// Resolve rule if on a rule page
	const resolvedRule = createMemo(() => {
		const slug = ruleSlug();
		const feature = resolved()?.feature;
		return slug && feature ? resolveRuleBySlug(feature, slug) : null;
	});

	// If this is a rule page but the URL has no /rules/ — redirect to feature
	// (defensive: shouldn't happen but handle gracefully)
	createEffect(() => {
		if (ruleSlug() && !resolvedRule()) {
			navigate({ to: `/features/${featureSegments().join("/")}` });
		}
	});

	return (
		<Switch>
			<Match when={!resolved() && !resolvedFolder()}>
				<div class="page-frame flex h-64 items-center justify-center text-muted-foreground">
					Feature not found.
				</div>
			</Match>
			<Match when={isRulePage() && !resolvedRule()}>
				<div class="page-frame flex h-64 items-center justify-center text-muted-foreground">
					Rule not found.
				</div>
			</Match>
			<Match when={resolved()} keyed>
				{({ feature, path }) => (
					<FeatureContent
						feature={feature}
						path={path}
						rule={resolvedRule()?.rule}
						activeScenario={() => search().scenario}
						onSelectScenario={selectScenario}
						hrefForScenario={hrefForScenario}
						activeExample={() => search().example}
						onSelectExample={selectExample}
					/>
				)}
			</Match>
			<Match when={resolvedFolder()} keyed>
				{({ folder, folderPath }) => (
					<FolderContent folder={folder} folderPath={folderPath} />
				)}
			</Match>
		</Switch>
	);
};

type FeatureSearch = {
	scenario?: number;
	example?: ExampleRowKey;
};

export const Route = createFileRoute("/features/$")({
	// `?scenario=N` (1-based) keeps one scenario selected across reloads and shares;
	// `?example=B-R` pins one Examples row of the selected outline the same way.
	validateSearch: (search: Record<string, unknown>): FeatureSearch => {
		const scenario = parseScenarioParam(search.scenario);
		const example = parseExampleParam(search.example);
		return {
			...(scenario === undefined ? {} : { scenario }),
			...(example === undefined ? {} : { example }),
		};
	},
	component: FeatureOrRulePage,
});
