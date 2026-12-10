import { useRouterState } from "@tanstack/solid-router";
import { ListChecks } from "@lucide/solid";
import { type Component, createMemo, Show } from "solid-js";
import {
	countClass,
	labelClass,
	ROW_CLASS,
	ROW_ICONS,
} from "@/components/sidebar/folderTreeRow";
import { SidebarMenuSubLink } from "@/components/sidebar/SidebarMenuSubLink";
import { SidebarMenuSubItem } from "@/components/ui/sidebar";
import { buildRuleUrl, type FeatureBaseUrl } from "@/functions/feature";
import { cn } from "@/lib/utils";
import type { Feature, FolderNode, Rule } from "@/schemas/data";
import type { FeaturePath } from "@/types/navigation";

type RuleTreeItemProps = {
	rule: Rule;
	/** The parent feature, named by the rule URL. */
	feature: Feature;
	/** Location of the parent feature. */
	featurePath: FeaturePath;
	/** Root-level folders — used for URL building (paths are absolute from root). */
	rootFolders: FolderNode[];
	/** URL space of the rule link (report pages link into their own copy of the tree). */
	base?: FeatureBaseUrl;
};

/** A rule row under its feature. */
export const RuleTreeItem: Component<RuleTreeItemProps> = (props) => {
	const location = useRouterState({ select: (s) => s.location.pathname });

	const ruleUrl = createMemo(() =>
		buildRuleUrl(
			props.rootFolders,
			props.featurePath,
			props.feature,
			props.rule,
			props.base,
		),
	);
	const ruleIsActive = createMemo(() => location() === ruleUrl());
	const ruleRowClass = createMemo(() =>
		cn(
			ROW_CLASS,
			ROW_ICONS,
			"pl-3.5",
			ruleIsActive() ? "text-sidebar-foreground" : "text-muted-foreground",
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
				<span class={labelClass(ruleIsActive())}>
					{props.rule.name || props.rule.keyword}
				</span>
				<Show when={(props.rule.scenarios?.length ?? 0) > 0}>
					<span class={countClass(ruleIsActive())}>
						{props.rule.scenarios?.length}
					</span>
				</Show>
			</SidebarMenuSubLink>
		</SidebarMenuSubItem>
	);
};
