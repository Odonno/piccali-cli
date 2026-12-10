import { createFileRoute } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { TriangleAlert } from "@lucide/solid";
import { createMemo, For, Show } from "solid-js";
import { scenarioImprovementsAtom } from "@/atoms/scenarioImprovements";
import {
	featuresAtom,
	foldersAtom,
	scenarioOutlinesAtom,
	scenariosAtom,
	uniqueStepsAtom,
} from "@/atoms/state";
import {
	FolderCard,
	FOLDER_GRID_CLASS,
} from "@/components/cucumber/FolderCard";
import { SectionLabel } from "@/components/shared/SectionLabel";
import { StatsRow } from "@/components/cucumber/StatsRow";
import { buildFolderUrl, countFeaturesInFolders } from "@/functions/feature";

const IndexPage = () => {
	const uniqueSteps = useSelector(uniqueStepsAtom);
	const features = useSelector(featuresAtom);
	const scenarios = useSelector(scenariosAtom);
	const outlines = useSelector(scenarioOutlinesAtom);
	const folders = useSelector(foldersAtom);
	const improvements = useSelector(scenarioImprovementsAtom);

	// A lone root folder (e.g. `features`) is not a useful card: show its children instead.
	const folderCards = createMemo(() => {
		const roots = folders();
		const skipRoot = roots.length === 1 && (roots[0].folders?.length ?? 0) > 0;
		const list = skipRoot ? (roots[0].folders ?? []) : roots;
		return list.map((folder, index) => ({
			folder,
			href: buildFolderUrl(roots, skipRoot ? [0, index] : [index]),
		}));
	});

	const scenariosMatchingOutline = () =>
		improvements().filter((i) => i.outlineId !== undefined).length;
	const scenariosGroupableIntoOutline = () =>
		improvements().filter((i) => i.outlineId === undefined).length;
	const hasWarnings = () => improvements().length > 0;

	return (
		<div class="page-frame flex flex-col gap-3">
			<div class="flex flex-col gap-3">
				<h1 class="text-3xl font-bold tracking-tight">Overview</h1>
				<p class="text-[15px] text-muted-foreground">
					A summary of all feature files parsed from this project.
				</p>

				<StatsRow
					files={features().length}
					scenarios={scenarios().length}
					outlines={outlines().length}
					stepDefinitions={uniqueSteps().length}
					stepsHref="/steps"
				/>
			</div>

			<Show when={hasWarnings()}>
				<div class="flex items-start gap-3 rounded-xl border bg-card p-5">
					<TriangleAlert class="mt-0.5 size-4 shrink-0 text-amber-500" />
					<div class="min-w-0 space-y-1">
						<p class="text-sm font-semibold">
							Scenario outline improvements detected
						</p>
						<p class="text-[13px] text-muted-foreground">
							{scenariosMatchingOutline()} scenario
							{scenariosMatchingOutline() !== 1 ? "s" : ""} can join an existing
							outline, {scenariosGroupableIntoOutline()} scenario
							{scenariosGroupableIntoOutline() !== 1 ? "s" : ""} can be grouped
							into new outlines.
						</p>
					</div>
				</div>
			</Show>

			<Show when={folderCards().length > 0}>
				<section class="flex flex-col gap-3">
					<SectionLabel>Folders</SectionLabel>
					<div class={FOLDER_GRID_CLASS}>
						<For each={folderCards()}>
							{({ folder, href }) => (
								<FolderCard
									name={folder.name}
									fileCount={countFeaturesInFolders([folder])}
									href={href}
								/>
							)}
						</For>
					</div>
				</section>
			</Show>
		</div>
	);
};

export const Route = createFileRoute("/")({
	component: IndexPage,
});
