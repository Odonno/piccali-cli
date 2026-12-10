import { Link } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { FileText, TriangleAlert } from "@lucide/solid";
import { type Component, createMemo, For, Show } from "solid-js";
import { warningScenariosAtom } from "@/atoms/scenarioImprovements";
import { foldersAtom } from "@/atoms/state";
import { TagBadge } from "@/components/cucumber/TagBadge";
import { Badge } from "@/components/ui/badge";
import {
	buildFeatureUrl,
	featureHasWarnings,
	featureLabel,
	featureScenarioCount,
} from "@/functions/feature";
import type { Feature } from "@/schemas/data";

type FeatureListProps = {
	features: Feature[];
	/** Location of the folder holding the features. */
	folderPath: number[];
};

/** The feature files of a folder: label, tags, a warning mark and the scenario count, each linking to its page. */
export const FeatureList: Component<FeatureListProps> = (props) => {
	const folders = useSelector(foldersAtom);
	const warningScenarioIds = useSelector(warningScenariosAtom);

	return (
		<ul class="flex flex-col overflow-hidden rounded-xl border bg-card">
			<For each={props.features}>
				{(feature, featureIndex) => {
					const featureUrl = createMemo(() =>
						buildFeatureUrl(folders(), {
							folderPath: props.folderPath,
							featureIndex: featureIndex(),
						}),
					);
					const count = featureScenarioCount(feature);

					return (
						<li class="border-b last:border-b-0">
							<Link
								to={featureUrl()}
								class="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
							>
								<FileText class="size-4 shrink-0 text-muted-foreground" />
								<span class="min-w-0 flex-1 truncate text-sm font-medium">
									{featureLabel(feature)}
								</span>
								<Show when={(feature.tags?.length ?? 0) > 0}>
									<span class="hidden items-center gap-1 lg:flex">
										<For each={feature.tags}>
											{(tag) => <TagBadge tag={tag} small />}
										</For>
									</span>
								</Show>
								<Show when={featureHasWarnings(feature, warningScenarioIds())}>
									<TriangleAlert class="size-3.5 shrink-0 text-amber-500" />
								</Show>
								<Show when={count > 0}>
									<Badge
										variant="secondary"
										class="h-4 shrink-0 px-1.5 text-[10px] tabular-nums"
									>
										{count}
									</Badge>
								</Show>
							</Link>
						</li>
					);
				}}
			</For>
		</ul>
	);
};
