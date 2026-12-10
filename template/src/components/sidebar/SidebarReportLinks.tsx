import { BookMarked, Clapperboard, FlaskConical } from "@lucide/solid";
import { Show } from "solid-js";
import { SidebarMenuSubLink } from "@/components/sidebar/SidebarMenuSubLink";
import {
	SidebarHeader,
	SidebarMenu,
	SidebarMenuItem,
} from "@/components/ui/sidebar";

const REPORT_ROW_CLASS =
	"border border-transparent h-auto py-1.75 pl-5 pr-3 leading-tight data-active:border-border data-active:bg-card data-active:text-sidebar-accent-foreground [&>svg]:text-muted-foreground/60";
const META_CLASS =
	"ml-auto shrink-0 font-mono text-[11px] text-muted-foreground group-data-[collapsible=icon]:hidden";

type Props = {
	totalFeatures: number;
	hasReport: boolean;
	reportMeta?: string;
	hasE2e: boolean;
	e2eMeta?: string;
	inDocs: boolean;
	inReport: boolean;
	inE2e: boolean;
};

export const SidebarReportLinks = (props: Props) => (
	<SidebarHeader class="gap-1 px-0 pt-5 pb-4 group-data-[collapsible=icon]:px-2">
		<SidebarMenu>
			<SidebarMenuItem>
				<SidebarMenuSubLink
					to="/"
					isActive={props.inDocs}
					class={`${REPORT_ROW_CLASS} data-active:[&>svg]:text-primary`}
					tooltip="Features"
				>
					<BookMarked />
					<span class="truncate text-[13px] font-semibold">Features</span>
					<span class={META_CLASS}>
						{props.totalFeatures} file{props.totalFeatures !== 1 ? "s" : ""}
					</span>
				</SidebarMenuSubLink>
			</SidebarMenuItem>
			<Show when={props.hasReport}>
				<SidebarMenuItem>
					<SidebarMenuSubLink
						to="/report"
						isActive={props.inReport}
						class={`${REPORT_ROW_CLASS} data-active:[&>svg]:text-type-number`}
						tooltip="Test Report"
					>
						<FlaskConical />
						<span class="truncate text-[13px] font-semibold">Test Report</span>
						<Show when={props.reportMeta}>
							{(meta) => <span class={META_CLASS}>{meta()}</span>}
						</Show>
					</SidebarMenuSubLink>
				</SidebarMenuItem>
			</Show>
			<Show when={props.hasE2e}>
				<SidebarMenuItem>
					<SidebarMenuSubLink
						to="/e2e"
						isActive={props.inE2e}
						class={`${REPORT_ROW_CLASS} data-active:[&>svg]:text-violet-600 dark:data-active:[&>svg]:text-violet-400`}
						tooltip="E2E Report"
					>
						<Clapperboard />
						<span class="truncate text-[13px] font-semibold">E2E Report</span>
						<Show when={props.e2eMeta}>
							{(meta) => <span class={META_CLASS}>{meta()}</span>}
						</Show>
					</SidebarMenuSubLink>
				</SidebarMenuItem>
			</Show>
		</SidebarMenu>
	</SidebarHeader>
);
