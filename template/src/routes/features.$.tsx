import { createFileRoute, useNavigate } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { createEffect, createMemo, Match, Show, Switch } from "solid-js";
import { foldersAtom } from "@/atoms/state";
import { FeatureContent } from "@/components/FeatureContent";
import { resolveFeatureBySlug, resolveRuleBySlug } from "@/functions/feature";

const FeatureOrRulePage = () => {
	const params = Route.useParams();
	const navigate = useNavigate();

	const folders = useSelector(foldersAtom);

	const segments = createMemo(() =>
		(params()._splat ?? "").split("/").filter(Boolean),
	);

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
			<Match when={!resolved()}>
				<div class="max-w-4xl mx-auto px-6 py-8 flex items-center justify-center h-64 text-muted-foreground">
					Feature not found.
				</div>
			</Match>
			<Match when={isRulePage() && !resolvedRule()}>
				<div class="max-w-4xl mx-auto px-6 py-8 flex items-center justify-center h-64 text-muted-foreground">
					Rule not found.
				</div>
			</Match>
			<Match when={true}>
				<Show when={resolved()} keyed>
					{({ feature, path }) => (
						<FeatureContent
							feature={feature}
							path={path}
							rule={resolvedRule()?.rule}
						/>
					)}
				</Show>
			</Match>
		</Switch>
	);
};

export const Route = createFileRoute("/features/$")({
	component: FeatureOrRulePage,
});
