import { Link } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { FileText, Folder, TriangleAlert } from "lucide-solid";
import { type Component, createMemo, For, Show } from "solid-js";
import { warningScenariosAtom } from "@/atoms/scenarioImprovements";
import { foldersAtom } from "@/atoms/state";
import { FolderCard, FOLDER_GRID_CLASS } from "@/components/FolderCard";
import { SectionLabel } from "@/components/SectionLabel";
import { StatsRow } from "@/components/StatsRow";
import { TagBadge } from "@/components/TagBadge";
import { Badge } from "@/components/ui/badge";
import {
	buildFeatureUrl,
	buildFolderUrl,
	countFeaturesInFolders,
	featureHasWarnings,
	featureLabel,
	featureScenarioCount,
	folderAtPath,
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
	const warningScenarioIds = useSelector(warningScenariosAtom);

	/** The folder and each ancestor, root first; ancestors link to their own page. */
	const crumbs = createMemo(() => {
		const items: { name: string; href: string }[] = [];
		for (let depth = 0; depth < props.folderPath.length; depth++) {
			const path = props.folderPath.slice(0, depth + 1);
			const folder = folderAtPath(folders(), path);
			if (!folder) break;
			items.push({ name: folder.name, href: buildFolderUrl(folders(), path) });
		}
		return items;
	});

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
		<div class="page-frame flex flex-col gap-6">
			<div class="flex flex-col gap-3">
				<nav
					aria-label="Breadcrumb"
					class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
				>
					<For each={crumbs()}>
						{(crumb, index) => (
							<>
								<Show when={index() > 0}>
									<span aria-hidden="true">/</span>
								</Show>
								<Show
									when={index() === crumbs().length - 1}
									fallback={
										<Link
											to={crumb.href}
											class="transition-colors hover:text-foreground"
										>
											{crumb.name}
										</Link>
									}
								>
									<span class="text-foreground" aria-current="page">
										{crumb.name}
									</span>
								</Show>
							</>
						)}
					</For>
				</nav>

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
					<ul class="flex flex-col overflow-hidden rounded-xl border bg-card">
						<For each={props.folder.features}>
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
											<Show
												when={featureHasWarnings(feature, warningScenarioIds())}
											>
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
				</Show>
			</section>
		</div>
	);
};
