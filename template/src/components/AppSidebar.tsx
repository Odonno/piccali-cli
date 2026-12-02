import { useSelector } from "@tanstack/solid-store";
import { BookMarked, Clapperboard, FlaskConical } from "lucide-solid";
import { type Component, createMemo, Show } from "solid-js";
import { foldersAtom } from "@/atoms/state";
import { FolderTree } from "@/components/FolderTree";
import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarSeparator,
} from "@/components/ui/sidebar";
import { SidebarResizer } from "@/components/SidebarResizer";
import { countFeaturesInFolders } from "@/functions/feature";

// shortcut: no report data source yet, flip once the CLI emits runs.
const SHOW_REPORT_NAV = false;

export const AppSidebar: Component = () => {
	const folders = useSelector(foldersAtom);
	const totalFeatures = createMemo(() => countFeaturesInFolders(folders()));

	return (
		<Sidebar collapsible="icon">
			<SidebarHeader>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton
							class="pointer-events-none border bg-card"
							tooltip="Features"
						>
							<BookMarked class="text-primary" />
							<span class="truncate text-[13px] font-semibold">Features</span>
							<span class="ml-auto shrink-0 font-mono text-[11px] text-muted-foreground">
								{totalFeatures()} file{totalFeatures() !== 1 ? "s" : ""}
							</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
					<Show when={SHOW_REPORT_NAV}>
						<SidebarMenuItem>
							<SidebarMenuButton
								class="text-muted-foreground"
								tooltip="Test Report"
							>
								<FlaskConical />
								<span class="truncate text-[13px]">Test Report</span>
							</SidebarMenuButton>
						</SidebarMenuItem>
						<SidebarMenuItem>
							<SidebarMenuButton
								class="text-muted-foreground"
								tooltip="E2E Report"
							>
								<Clapperboard />
								<span class="truncate text-[13px]">E2E Report</span>
							</SidebarMenuButton>
						</SidebarMenuItem>
					</Show>
				</SidebarMenu>
			</SidebarHeader>

			<SidebarSeparator class="mx-0 w-full" />

			<SidebarContent>
				<SidebarGroup>
					<SidebarGroupContent>
						<SidebarMenu>
							<FolderTree
								folders={folders()}
								rootFolders={folders()}
								folderPath={[]}
							/>
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			</SidebarContent>

			<SidebarResizer />
		</Sidebar>
	);
};
