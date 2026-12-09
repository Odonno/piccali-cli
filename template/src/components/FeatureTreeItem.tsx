import { useRouterState } from "@tanstack/solid-router";
import { useAtom, useSelector } from "@tanstack/solid-store";
import { ChevronRight, FileText } from "@lucide/solid";
import { type Component, createMemo, For, Show } from "solid-js";
import { sidebarOpenKeysAtom } from "@/atoms/sidebar";
import { e2eReportJoinAtom, reportJoinAtom } from "@/atoms/state";
import { E2eScenarioRows } from "@/components/e2e/E2eScenarioRows";
import { FeatureTooltipContent } from "@/components/FeatureTooltipContent";
import {
	CHEVRON_CLASS,
	childrenClass,
	countClass,
	featureRowClass,
	labelClass,
	SidebarMenuSubLink,
} from "@/components/folderTreeRow";
import { RuleTreeItem } from "@/components/RuleTreeItem";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { SidebarMenuSub, SidebarMenuSubItem } from "@/components/ui/sidebar";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import {
	buildFeatureUrl,
	type FeatureBaseUrl,
	featureLabel,
	featureScenarioCount,
	isSameFeaturePath,
} from "@/functions/feature";
import { featureScore } from "@/functions/report";
import { STATUS_COLOR } from "@/constants/report";
import { cn } from "@/lib/utils";
import type { Feature, FolderNode } from "@/schemas/data";
import type { FeaturePath } from "@/types/navigation";

type FeatureTreeItemProps = {
	feature: Feature;
	/** Root-level folders — used for URL building (paths are absolute from root). */
	rootFolders: FolderNode[];
	/** Location of the folder holding the feature. */
	folderPath: number[];
	featureIndex: number;
	/** Open-key of this row in the sidebar's open-keys: `${folderKey}.f${featureIndex}`. */
	itemKey: string;
	/** URL space of the feature link; the report pages use their own copy of the tree. */
	base?: FeatureBaseUrl;
};

/**
 * A feature file row: a collapsible listing its rules when it has any, otherwise a plain
 * link whose tooltip shows the tags.
 */
export const FeatureTreeItem: Component<FeatureTreeItemProps> = (props) => {
	const [openKeys, setOpenKeys] = useAtom(sidebarOpenKeysAtom);
	const location = useRouterState({ select: (s) => s.location.pathname });
	const reportJoin = useSelector(reportJoinAtom);
	const e2eJoin = useSelector(e2eReportJoinAtom);

	const featurePath = createMemo<FeaturePath>(() => ({
		folderPath: props.folderPath,
		featureIndex: props.featureIndex,
	}));
	const featureUrl = createMemo(() =>
		buildFeatureUrl(props.rootFolders, featurePath(), props.base),
	);
	const hasRules = (props.feature.rules?.length ?? 0) > 0;
	const featureCount = featureScenarioCount(props.feature);
	const label = featureLabel(props.feature);
	// Exact match is the active row; a rule page below makes this an ancestor.
	const featureIsActive = createMemo(() => location() === featureUrl());
	const featureIsAncestor = createMemo(() =>
		location().startsWith(`${featureUrl()}/`),
	);
	const isFeatureOpen = createMemo(() => openKeys()[props.itemKey] ?? false);
	const highlighted = () => isFeatureOpen() || featureIsActive();
	// In a report's URL space the row shows the feature's `passed/total` and a status dot instead of its scenario count.
	const reportFeature = createMemo(() => {
		const join =
			props.base === "/report/features"
				? reportJoin()
				: props.base === "/e2e/features"
					? e2eJoin()
					: [];
		return join.find((j) => j.path && isSameFeaturePath(j.path, featurePath()))
			?.report;
	});
	// The E2E report lists a feature's scenarios under its row while a scenario page below is open.
	const e2eScenarios = createMemo(() =>
		props.base === "/e2e/features" && featureIsAncestor()
			? reportFeature()?.scenarios
			: undefined,
	);
	const scenarioRows = (
		<Show when={e2eScenarios()}>
			{(scenarios) => (
				<E2eScenarioRows scenarios={scenarios()} featureUrl={featureUrl} />
			)}
		</Show>
	);
	const countSpan = (
		<Show
			when={reportFeature()}
			fallback={
				<Show when={featureCount > 0}>
					<span class={countClass(highlighted())}>{featureCount}</span>
				</Show>
			}
		>
			{(f) => (
				<>
					<span class={countClass(highlighted())}>{featureScore(f())}</span>
					<span
						class="size-1.5 shrink-0 rounded-full group-data-[collapsible=icon]:hidden"
						style={{ "background-color": STATUS_COLOR[f().status].text }}
					/>
				</>
			)}
		</Show>
	);

	return (
		<Show
			when={!hasRules}
			fallback={
				/* Feature with rules — nested collapsible inside the folder */
				<Collapsible
					render={(partProps) => <SidebarMenuSubItem {...partProps} />}
					open={isFeatureOpen()}
					onOpenChange={() =>
						setOpenKeys((prev) => ({
							...prev,
							[props.itemKey]: !prev[props.itemKey],
						}))
					}
					class="group/feature-collapsible"
				>
					<CollapsibleTrigger
						render={(partProps) => (
							<SidebarMenuSubLink
								{...partProps}
								to={featureUrl()}
								isActive={featureIsActive()}
								class={featureRowClass(featureIsAncestor(), highlighted())}
							>
								<ChevronRight
									class={cn(
										CHEVRON_CLASS,
										"group-data-[expanded]/feature-collapsible:rotate-90",
									)}
								/>
								<FileText class="shrink-0" />
								<span class={labelClass(highlighted())}>{label}</span>
								{countSpan}
							</SidebarMenuSubLink>
						)}
					/>
					<CollapsibleContent>
						<SidebarMenuSub class={childrenClass(false)}>
							<For each={props.feature.rules}>
								{(rule) => (
									<RuleTreeItem
										rule={rule}
										feature={props.feature}
										featurePath={featurePath()}
										rootFolders={props.rootFolders}
									/>
								)}
							</For>
							{scenarioRows}
						</SidebarMenuSub>
					</CollapsibleContent>
				</Collapsible>
			}
		>
			<SidebarMenuSubItem>
				<Tooltip>
					<TooltipTrigger
						render={(partProps) => (
							<SidebarMenuSubLink
								{...partProps}
								to={featureUrl()}
								isActive={featureIsActive()}
								class={featureRowClass(featureIsAncestor(), highlighted())}
							>
								<span class="size-3 shrink-0" />
								<FileText class="shrink-0" />
								<span class={labelClass(featureIsActive())}>{label}</span>
								{countSpan}
							</SidebarMenuSubLink>
						)}
					/>
					<TooltipContent side="right">
						<FeatureTooltipContent feature={props.feature} label={label} />
					</TooltipContent>
				</Tooltip>
			</SidebarMenuSubItem>
			{scenarioRows}
		</Show>
	);
};
