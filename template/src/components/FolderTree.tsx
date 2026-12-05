import { createLink, useRouterState } from "@tanstack/solid-router";
import { useAtom } from "@tanstack/solid-store";
import {
	ChevronRight,
	FileText,
	Folder,
	FolderOpen,
	ListChecks,
	Tag as TagIcon,
} from "lucide-solid";
import { type Component, createMemo, For, Show } from "solid-js";
import { sidebarOpenKeysAtom } from "@/atoms/sidebar";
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
	featureLabel,
	featureScenarioCount,
	folderKey,
	folderTotalScenarioCount,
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

/**
 * Row metrics from the mockup, shared by folder, file and rule rows: 7px vertical
 * padding, 13px text, and a 3px left border that is transparent unless the row is
 * active, so nothing shifts. Highlighted rows (open or active) read in the sidebar
 * foreground; the others stay muted. Icon-collapsed, the 3px border + 14px icon need 6px
 * (not the registry's 8px) to center on the 16px header icons.
 */
const ROW_CLASS =
	"h-auto gap-2 border-l-3 border-transparent py-[7px] pr-3 text-[13px] leading-tight data-[active=true]:border-primary group-data-[collapsible=icon]:!pl-1.5";
/** File and rule rows: the sub button colors every svg, so the icon color is set here. */
const ROW_ICONS =
	"[&>svg]:size-3.5 [&>svg]:text-muted-foreground/60 data-[active=true]:[&>svg]:text-primary";
const CHEVRON_CLASS =
	"!size-3 shrink-0 transition-transform duration-200 group-data-[collapsible=icon]:hidden";
/** Guide line and indent of a children list: the first level sits under the parent's chevron.
 * translate-x-0: the registry's 1px nudge pokes past the flush right edge of the overflow-auto content, drawing a horizontal scrollbar. */
const CHILDREN_CLASS = (firstLevel: boolean) =>
	cn("mx-0 translate-x-0 gap-0 px-0 py-0", firstLevel ? "ml-[26px]" : "ml-5");
const labelClass = (highlighted: boolean) =>
	cn("truncate", highlighted && "font-semibold");
const countClass = (highlighted: boolean) =>
	cn(
		"ml-auto shrink-0 font-mono text-[11px] tabular-nums group-data-[collapsible=icon]:hidden",
		highlighted ? "text-muted-foreground" : "text-muted-foreground/60",
	);

export const FolderTree: Component<FolderTreeProps> = (props) => {
	const [openKeys, setOpenKeys] = useAtom(sidebarOpenKeysAtom);

	const location = useRouterState({ select: (s) => s.location.pathname });

	const toggleKey = (key: string) => {
		setOpenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
	};

	const isRoot = (props.depth ?? 0) === 0;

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
				const isActive = createMemo(() => location() === folderUrl());
				// The folder holding the active page keeps an amber icon, open or closed.
				const isAncestor = createMemo(() =>
					location().startsWith(`${folderUrl()}/`),
				);
				const highlighted = () => isOpen() || isActive();
				const folderIconClass = () =>
					isActive()
						? "text-primary"
						: isAncestor()
							? "text-type-date"
							: isOpen()
								? "text-muted-foreground"
								: "text-muted-foreground/60";
				const rowClass = createMemo(() =>
					cn(
						ROW_CLASS,
						"[&>svg]:size-3.5",
						isRoot ? "pl-5" : "pl-3.5",
						highlighted() ? "text-sidebar-foreground" : "text-muted-foreground",
					),
				);
				const count = folderTotalScenarioCount(folder);
				const hasChildren =
					(folder.folders?.length ?? 0) > 0 ||
					(folder.features?.length ?? 0) > 0;

				return (
					<Collapsible
						as={SidebarMenuItem}
						open={isOpen()}
						onOpenChange={() => toggleKey(key())}
						class="group/collapsible"
					>
						<CollapsibleTrigger
							as={SidebarMenuButton}
							isActive={isActive()}
							class={rowClass()}
							tooltip={folder.name}
						>
							{/* Chevron first, as in the mockup; a spacer keeps rows without children aligned.
							    Both hide in the icon-collapsed sidebar so the folder icon stays visible. */}
							<Show
								when={hasChildren}
								fallback={
									<span class="size-3 shrink-0 group-data-[collapsible=icon]:hidden" />
								}
							>
								<ChevronRight
									class={cn(
										CHEVRON_CLASS,
										"group-data-[expanded]/collapsible:rotate-90",
									)}
								/>
							</Show>
							<Show
								when={isOpen()}
								fallback={<Folder class={cn("shrink-0", folderIconClass())} />}
							>
								<FolderOpen class={cn("shrink-0", folderIconClass())} />
							</Show>
							<span class={labelClass(highlighted())}>{folder.name}</span>
							<Show when={count > 0}>
								<span class={countClass(highlighted())}>{count}</span>
							</Show>
						</CollapsibleTrigger>

						<CollapsibleContent>
							<SidebarMenuSub class={CHILDREN_CLASS(isRoot)}>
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
										// Exact match is the active row; a rule page below makes this an ancestor.
										const featureIsActive = createMemo(
											() => location() === featureUrl(),
										);
										const featureIsAncestor = createMemo(() =>
											location().startsWith(`${featureUrl()}/`),
										);
										const featureItemKey = createMemo(
											() => `${key()}.f${featureIdx()}`,
										);
										const isFeatureOpen = createMemo(
											() => openKeys()[featureItemKey()] ?? false,
										);
										const highlighted = () =>
											isFeatureOpen() || featureIsActive();
										const rowClass = createMemo(() =>
											cn(
												ROW_CLASS,
												ROW_ICONS,
												"pl-3.5",
												featureIsAncestor() && "[&>svg]:text-type-date",
												highlighted()
													? "text-sidebar-foreground"
													: "text-muted-foreground",
											),
										);
										const countSpan = (
											<Show when={featureCount > 0}>
												<span class={countClass(highlighted())}>
													{featureCount}
												</span>
											</Show>
										);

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
															class={rowClass()}
														>
															<ChevronRight
																class={cn(
																	CHEVRON_CLASS,
																	"group-data-[expanded]/feature-collapsible:rotate-90",
																)}
															/>
															<FileText class="shrink-0" />
															<span class={labelClass(highlighted())}>
																{featureLabel(feature)}
															</span>
															{countSpan}
														</CollapsibleTrigger>
														<CollapsibleContent>
															<SidebarMenuSub class={CHILDREN_CLASS(false)}>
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
																		const ruleRowClass = createMemo(() =>
																			cn(
																				ROW_CLASS,
																				ROW_ICONS,
																				"pl-3.5",
																				ruleIsActive()
																					? "text-sidebar-foreground"
																					: "text-muted-foreground",
																			),
																		);

																		return (
																			<SidebarMenuSubItem>
																				<SidebarMenuSubLink
																					to={ruleUrl()}
																					isActive={ruleIsActive()}
																					class={ruleRowClass()}
																				>
																					<ListChecks class="shrink-0" />
																					<span
																						class={labelClass(ruleIsActive())}
																					>
																						{rule.name || rule.keyword}
																					</span>
																					<Show
																						when={
																							(rule.scenarios?.length ?? 0) > 0
																						}
																					>
																						<span
																							class={countClass(ruleIsActive())}
																						>
																							{rule.scenarios?.length}
																						</span>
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
															class={rowClass()}
														>
															<span class="size-3 shrink-0" />
															<FileText class="shrink-0" />
															<span class={labelClass(featureIsActive())}>
																{featureLabel(feature)}
															</span>
															{countSpan}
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
