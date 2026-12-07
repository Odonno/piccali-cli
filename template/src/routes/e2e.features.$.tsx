import { createFileRoute } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { createMemo, Match, Switch } from "solid-js";
import { foldersAtom } from "@/atoms/state";
import { E2eReportPlaceholder } from "@/components/e2e/E2eReportPlaceholder";
import { resolveFeatureBySlug } from "@/functions/feature";

const E2eFeaturePage = () => {
	const params = Route.useParams();
	const folders = useSelector(foldersAtom);

	const segments = createMemo(() =>
		(params()._splat ?? "").split("/").filter(Boolean),
	);
	const resolved = createMemo(() =>
		resolveFeatureBySlug(folders(), segments()),
	);

	return (
		<Switch>
			<Match when={!resolved()}>
				<div class="page-frame flex h-64 items-center justify-center text-muted-foreground">
					Feature not found.
				</div>
			</Match>
			<Match when={resolved()} keyed>
				{(r) => <E2eReportPlaceholder feature={r.feature.name} />}
			</Match>
		</Switch>
	);
};

export const Route = createFileRoute("/e2e/features/$")({
	component: E2eFeaturePage,
});
