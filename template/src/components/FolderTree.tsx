import { createLink, useRouterState } from "@tanstack/solid-router";
import { useAtom, useSelector } from "@tanstack/solid-store";
import {
	ChevronRight,
	FileText,
	Folder,
	FolderOpen,
	ListChecks,
	Tag as TagIcon,
	TriangleAlert,
} from "lucide-solid";
import { type Component, createMemo, For, Show } from "solid-js";
import { warningScenariosAtom } from "@/atoms/scenarioImprovements";
import { sidebarOpenKeysAtom } from "@/atoms/sidebar";
import { Badge } from "@/components/ui/badge";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import {
	buildFeatureUrl,
	buildFolderUrl,
	buildRuleUrl,
	featureHasWarnings,
	featureLabel,
	featureScenarioCount,
	folderHasWarnings,
	folderKey,
	folderTotalScenarioCount,
	ruleHasWarnings,
} from "@/functions/feature";
import { cn } from "@/lib/utils";
import type { FolderNode } from "@/schemas/data";
import type { FeaturePath } from "@/types/navigation";

/** Sidebar sub button that navigates client-side like a router `<Link>`. */
const SidebarMenuSubLink = createLink(SidebarMenuSubButton);

type FolderTreeProps = {
	/** The current level's folders to render. */
	folders: FolderNode[];
	/** Root-level folders — used for URL building (paths are absolute from root). */
	rootFolders: FolderNode[];
	folderPath: number[];
	depth?: number;
};

export const FolderTree: Component<FolderTreeProps> = (props) => {
	const [openKeys, setOpenKeys] = useAtom(sidebarOpenKeysAtom);
	const warningScenarioIds = useSelector(warningScenariosAtom);

	const location = useRouterState({ select: (s) => s.location.pathname });

	const toggleKey = (key: string) => {
		setOpenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
	};

	return (
		<For each={props.folders}>
			{(folder, folderIdx) => {
				const currentPath = createMemo(() => [
					...props.folderPath,
					folderIdx(),
				]);
				const key = createMemo(() => folderKey(currentPath()));
				const isOpen = createMemo(() => openKeys()[key()] ?? false);
				const folderUrl = createMemo(() =>
					buildFolderUrl(props.rootFolders, currentPath()),
				);
				// Inactive rows are muted; nested rows are lighter than the root's.
				const isRoot = (props.depth ?? 0) === 0;
				const folderIconClass = isRoot
					? "shrink-0 text-muted-foreground"
					: "shrink-0 text-muted-foreground/60";
				const count = folderTotalScenarioCount(folder);
				const hasChildren =
					(folder.folders?.length ?? 0) > 0 ||
					(folder.features?.length ?? 0) > 0;
				const hasWarning = () =>
					folderHasWarnings(folder, warningScenarioIds());

				return (
					<Collapsible
						as={SidebarMenuItem}
						open={isOpen()}
						onOpenChange={() => toggleKey(key())}
						class="group/collapsible"
					>
						<CollapsibleTrigger
							as={SidebarMenuButton}
							isActive={location() === folderUrl()}
							class={cn("text-[13px] text-muted-foreground", !isRoot && "pl-4")}
							tooltip={folder.name}
						>
							{/* Chevron first, as in the mockup; a spacer keeps rows without children aligned.
							    Both hide in the icon-collapsed sidebar so the folder icon stays visible. */}
							<Show
								when={hasChildren}
								fallback={
									<span class="size-4 shrink-0 group-data-[collapsible=icon]:hidden" />
								}
							>
								<ChevronRight class="size-3.5 shrink-0 transition-transform duration-200 group-data-[collapsible=icon]:hidden group-data-[expanded]/collapsible:rotate-90" />
							</Show>
							<Show
								when={isOpen()}
								fallback={<Folder class={folderIconClass} />}
							>
								<FolderOpen class={folderIconClass} />
							</Show>
							<span
								class={cn("truncate", isRoot ? "font-semibold" : "font-normal")}
							>
								{folder.name}
							</span>
							<Show when={count > 0}>
								<Badge
									variant="outline"
									class="ml-auto h-4 shrink-0 px-1.5 font-mono text-[10px] font-normal text-muted-foreground/60 group-data-[expanded]/collapsible:hidden"
								>
									{count}
								</Badge>
							</Show>
							<Show when={!isOpen() && hasWarning()}>
								<TriangleAlert class="size-3.5 shrink-0 text-yellow-500" />
							</Show>
						</CollapsibleTrigger>

						<CollapsibleContent>
							{/* mr-0 pr-0: indent on the left only, so nested items keep the full sidebar width. */}
							<SidebarMenuSub class="mr-0 pr-0">
								{/* Sub-folders */}
								<Show when={(folder.folders?.length ?? 0) > 0}>
									<FolderTree
										folders={folder.folders ?? []}
										rootFolders={props.rootFolders}
										folderPath={currentPath()}
										depth={(props.depth ?? 0) + 1}
									/>
								</Show>

								{/* Feature files in this folder */}
								<For each={folder.features}>
									{(feature, featureIdx) => {
										const featurePath = createMemo<FeaturePath>(() => ({
											folderPath: currentPath(),
											featureIndex: featureIdx(),
										}));
										const featureUrl = createMemo(() =>
											buildFeatureUrl(props.rootFolders, featurePath()),
										);
										const hasRules = (feature.rules?.length ?? 0) > 0;
										const featureCount = featureScenarioCount(feature);
										const featureIsActive = createMemo(
											() =>
												location() === featureUrl() ||
												location().startsWith(`${featureUrl()}/`),
										);
										const featureItemKey = createMemo(
											() => `${key()}.f${featureIdx()}`,
										);
										const isFeatureOpen = createMemo(
											() => openKeys()[featureItemKey()] ?? false,
										);
										const featureWarning = () =>
											featureHasWarnings(feature, warningScenarioIds());

										return (
											<Show
												when={!hasRules}
												fallback={
													/* Feature with rules — nested collapsible inside the folder */
													<Collapsible
														as={SidebarMenuSubItem}
														open={isFeatureOpen()}
														onOpenChange={() => toggleKey(featureItemKey())}
														class="group/feature-collapsible"
													>
														<CollapsibleTrigger
															as={SidebarMenuSubLink}
															to={featureUrl()}
															isActive={featureIsActive()}
														>
															<FileText class="shrink-0" />
															<span class="truncate">
																{featureLabel(feature)}
															</span>
															<Show when={featureCount > 0}>
																<Badge
																	variant="secondary"
																	class={cn(
																		"ml-auto shrink-0 text-[10px] h-4 px-1.5",
																		"group-data-[expanded]/feature-collapsible:hidden",
																	)}
																>
																	{featureCount}
																</Badge>
															</Show>
															<Show when={!isFeatureOpen() && featureWarning()}>
																<TriangleAlert class="size-3.5 shrink-0 text-yellow-500" />
															</Show>
															<ChevronRight
																class={cn(
																	"size-3.5 shrink-0 transition-transform duration-200",
																	"group-data-[expanded]/feature-collapsible:rotate-90",
																	featureCount > 0 &&
																		"group-data-[closed]/feature-collapsible:hidden",
																)}
															/>
														</CollapsibleTrigger>
														<CollapsibleContent>
															<SidebarMenuSub class="mr-0 pr-0">
																<For each={feature.rules}>
																	{(rule) => {
																		const ruleUrl = createMemo(() =>
																			buildRuleUrl(
																				props.rootFolders,
																				featurePath(),
																				feature,
																				rule,
																			),
																		);
																		const ruleIsActive = createMemo(
																			() => location() === ruleUrl(),
																		);
																		const hasWarnings = () =>
																			ruleHasWarnings(
																				rule,
																				warningScenarioIds(),
																			);

																		return (
																			<SidebarMenuSubItem>
																				<SidebarMenuSubLink
																					to={ruleUrl()}
																					isActive={ruleIsActive()}
																				>
																					<ListChecks class="shrink-0" />
																					<span class="truncate">
																						{rule.name || rule.keyword}
																					</span>
																					<Show
																						when={
																							(rule.scenarios?.length ?? 0) > 0
																						}
																					>
																						<Badge
																							variant="secondary"
																							class="ml-auto shrink-0 text-[10px] h-4 px-1.5"
																						>
																							{rule.scenarios?.length}
																						</Badge>
																					</Show>
																					<Show when={hasWarnings()}>
																						<TriangleAlert class="size-3.5 shrink-0 text-yellow-500" />
																					</Show>
																				</SidebarMenuSubLink>
																			</SidebarMenuSubItem>
																		);
																	}}
																</For>
															</SidebarMenuSub>
														</CollapsibleContent>
													</Collapsible>
												}
											>
												<SidebarMenuSubItem>
													<Tooltip placement="right">
														<TooltipTrigger
															as={SidebarMenuSubLink}
															to={featureUrl()}
															isActive={featureIsActive()}
														>
															<FileText class="shrink-0" />
															<span class="truncate">
																{featureLabel(feature)}
															</span>
															<Show when={featureCount > 0}>
																<Badge
																	variant="secondary"
																	class="ml-auto shrink-0 text-[10px] h-4 px-1.5"
																>
																	{featureCount}
																</Badge>
															</Show>
															<Show when={featureWarning()}>
																<TriangleAlert class="size-3.5 shrink-0 text-yellow-500" />
															</Show>
														</TooltipTrigger>
														<TooltipContent>
															<p class="font-medium">{featureLabel(feature)}</p>
															<Show
																when={feature.tags && feature.tags.length > 0}
															>
																<div class="flex flex-wrap gap-1 mt-1">
																	<For each={feature.tags}>
																		{(tag) => (
																			<Show
																				when={tag.url}
																				fallback={
																					<span class="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
																						<TagIcon class="size-2.5" />
																						{tag.name}
																					</span>
																				}
																			>
																				<a
																					href={tag.url}
																					target="_blank"
																					rel="noopener noreferrer"
																				>
																					<span class="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
																						<TagIcon class="size-2.5" />
																						{tag.name}
																					</span>
																				</a>
																			</Show>
																		)}
																	</For>
																</div>
															</Show>
														</TooltipContent>
													</Tooltip>
												</SidebarMenuSubItem>
											</Show>
										);
									}}
								</For>
							</SidebarMenuSub>
						</CollapsibleContent>
					</Collapsible>
				);
			}}
		</For>
	);
};
