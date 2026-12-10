import { useRouterState } from "@tanstack/solid-router";
import { useAtom } from "@tanstack/solid-store";
import { type Component, createMemo, For, Show } from "solid-js";
import { sidebarOpenKeysAtom } from "@/atoms/sidebar";
import { E2eScenarioRows } from "@/components/e2e/E2eScenarioRows";
import { FeatureTooltipContent } from "@/components/sidebar/FeatureTooltipContent";
import { FeatureTreeCount } from "@/components/sidebar/FeatureTreeCount";
import { FeatureTreeLink } from "@/components/sidebar/FeatureTreeLink";
import { childrenClass } from "@/components/sidebar/folderTreeRow";
import { RuleTreeItem } from "@/components/sidebar/RuleTreeItem";
import { useFeatureTreeReport } from "@/components/sidebar/useFeatureTreeReport";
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
} from "@/functions/feature";
import type { Feature, FolderNode } from "@/schemas/data";
import type { FeaturePath } from "@/types/navigation";

type FeatureTreeItemProps = {
	feature: Feature;
	rootFolders: FolderNode[];
	folderPath: number[];
	featureIndex: number;
	itemKey: string;
	base?: FeatureBaseUrl;
};

export const FeatureTreeItem: Component<FeatureTreeItemProps> = (props) => {
	const [openKeys, setOpenKeys] = useAtom(sidebarOpenKeysAtom);
	const location = useRouterState({ select: (s) => s.location.pathname });
	const featurePath = createMemo<FeaturePath>(() => ({
		folderPath: props.folderPath,
		featureIndex: props.featureIndex,
	}));
	const featureUrl = createMemo(() =>
		buildFeatureUrl(props.rootFolders, featurePath(), props.base),
	);
	const label = featureLabel(props.feature);
	const featureIsActive = createMemo(() => location() === featureUrl());
	const featureIsAncestor = createMemo(() =>
		location().startsWith(`${featureUrl()}/`),
	);
	const { reportFeature, e2eScenarios } = useFeatureTreeReport({
		featurePath,
		base: props.base,
		featureIsAncestor,
	});
	const isFeatureOpen = createMemo(() => openKeys()[props.itemKey] ?? false);
	const highlighted = () => isFeatureOpen() || featureIsActive();
	const countSpan = (
		<FeatureTreeCount
			featureCount={featureScenarioCount(props.feature)}
			reportFeature={reportFeature()}
			highlighted={highlighted()}
		/>
	);
	const scenarioRows = (
		<Show when={e2eScenarios()}>
			{(scenarios) => (
				<E2eScenarioRows scenarios={scenarios()} featureUrl={featureUrl} />
			)}
		</Show>
	);
	return (
		<Show
			when={(props.feature.rules?.length ?? 0) === 0}
			fallback={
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
							<FeatureTreeLink
								{...partProps}
								to={featureUrl()}
								isActive={featureIsActive()}
								label={label}
								highlighted={highlighted()}
								isAncestor={featureIsAncestor()}
								showChevron
							>
								{countSpan}
							</FeatureTreeLink>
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
							<FeatureTreeLink
								{...partProps}
								to={featureUrl()}
								isActive={featureIsActive()}
								label={label}
								highlighted={featureIsActive()}
								isAncestor={featureIsAncestor()}
								showChevron={false}
							>
								{countSpan}
							</FeatureTreeLink>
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
