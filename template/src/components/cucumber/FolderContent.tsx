import { Folder } from "@lucide/solid";
import { useSelector } from "@tanstack/solid-store";
import { type Component, createMemo, For, Show } from "solid-js";
import { foldersAtom } from "@/atoms/state";
import { FeatureList } from "@/components/cucumber/FeatureList";
import {
	FOLDER_GRID_CLASS,
	FolderCard,
} from "@/components/cucumber/FolderCard";
import { StatsRow } from "@/components/cucumber/StatsRow";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { SectionLabel } from "@/components/shared/SectionLabel";
import {
	buildCrumbs,
	buildFolderUrl,
	countFeaturesInFolders,
} from "@/functions/feature";
import { isScenarioOutline } from "@/functions/scenario";
import { collectFeatures, collectScenarios } from "@/functions/state";
import { collectUniqueSteps } from "@/functions/steps";
import type { FolderNode } from "@/schemas/data";

type FolderContentProps = {
	folder: FolderNode;
	folderPath: number[];
};

/** Folder page: breadcrumb, stats, sub-folder cards and the features in this folder. */
export const FolderContent: Component<FolderContentProps> = (props) => {
	const folders = useSelector(foldersAtom);

	/** Each ancestor links to its own page; the folder itself is the current crumb. */
	const crumbs = createMemo(() =>
		buildCrumbs(folders(), props.folderPath.slice(0, -1), {
			label: props.folder.name,
		}),
	);

	const stats = createMemo(() => {
		const scenarios = collectScenarios(collectFeatures([props.folder]));
		return {
			scenarios: scenarios.length,
			outlines: scenarios.filter(isScenarioOutline).length,
			stepDefinitions: collectUniqueSteps([props.folder]).length,
		};
	});

	const subFolders = createMemo(() =>
		(props.folder.folders ?? []).map((folder, index) => ({
			folder,
			href: buildFolderUrl(folders(), [...props.folderPath, index]),
		})),
	);

	return (
		<div class="page-frame flex flex-col gap-3">
			<div class="flex flex-col gap-3">
				<Breadcrumb items={crumbs()} />

				<div class="flex items-center gap-2">
					<Folder class="size-5 shrink-0 text-primary" />
					<h1 class="text-3xl font-bold tracking-tight">{props.folder.name}</h1>
				</div>

				<StatsRow
					files={countFeaturesInFolders([props.folder])}
					scenarios={stats().scenarios}
					outlines={stats().outlines}
					stepDefinitions={stats().stepDefinitions}
				/>
			</div>

			<Show when={subFolders().length > 0}>
				<section class="flex flex-col gap-3">
					<SectionLabel>Folders</SectionLabel>
					<div class={FOLDER_GRID_CLASS}>
						<For each={subFolders()}>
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

			<section class="flex flex-col gap-3">
				<SectionLabel>Features</SectionLabel>
				<Show
					when={(props.folder.features?.length ?? 0) > 0}
					fallback={
						<p class="text-sm text-muted-foreground">
							No features in this folder.
						</p>
					}
				>
					<FeatureList
						features={props.folder.features ?? []}
						folderPath={props.folderPath}
					/>
				</Show>
			</section>
		</div>
	);
};
