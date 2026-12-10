import { useRouterState } from "@tanstack/solid-router";
import { Dynamic } from "@solidjs/web";
import { For } from "solid-js";
import {
	ROW_CLASS,
	ROW_ICONS,
	childrenClass,
	labelClass,
} from "@/components/sidebar/folderTreeRow";
import { SidebarMenuSubLink } from "@/components/sidebar/SidebarMenuSubLink";
import { SidebarMenuSub, SidebarMenuSubItem } from "@/components/ui/sidebar";
import { STATUS_COLOR, STATUS_ICON } from "@/constants/report";
import { cn } from "@/lib/utils";
import type { ReportScenario } from "@/schemas/report";

/**
 * The E2E report's scenarios under their feature row: status icon + name, each linking to
 * its scenario page; the open one is highlighted. Shown under the active feature only.
 */
export const E2eScenarioRows = (props: {
	scenarios: ReportScenario[];
	featureUrl: () => string;
}) => {
	const location = useRouterState({ select: (s) => s.location.pathname });
	return (
		<SidebarMenuSub class={childrenClass(false)}>
			<For each={props.scenarios}>
				{(s, index) => {
					const href = () => `${props.featureUrl()}/scenarios/${index() + 1}`;
					const active = () => location() === href();
					return (
						<SidebarMenuSubItem>
							<SidebarMenuSubLink
								to={href()}
								isActive={active()}
								class={cn(
									ROW_CLASS,
									ROW_ICONS,
									"pl-3.5",
									active() &&
										"border-border bg-card text-sidebar-accent-foreground",
								)}
							>
								<Dynamic
									component={STATUS_ICON[s.status]}
									class="size-3.5"
									style={{ color: STATUS_COLOR[s.status].text }}
								/>
								<span class={labelClass(active())}>{s.name || s.keyword}</span>
							</SidebarMenuSubLink>
						</SidebarMenuSubItem>
					);
				}}
			</For>
		</SidebarMenuSub>
	);
};
