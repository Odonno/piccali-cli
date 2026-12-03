import { useRouterState } from "@tanstack/solid-router";
import { useAtom, useSelector } from "@tanstack/solid-store";
import { BookMarked, Clapperboard, FlaskConical } from "lucide-solid";
import { type Component, createEffect, createMemo, Show } from "solid-js";
import { sidebarOpenKeysAtom } from "@/atoms/sidebar";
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
import { openKeysForLocation } from "@/functions/sidebar";

// shortcut: no report data source yet, flip once the CLI emits runs.
const SHOW_REPORT_NAV = false;

export const AppSidebar: Component = () => {
	const folders = useSelector(foldersAtom);
	const totalFeatures = createMemo(() => countFeaturesInFolders(folders()));
	const [openKeys, setOpenKeys] = useAtom(sidebarOpenKeysAtom);
	const location = useRouterState({ select: (s) => s.location.pathname });

	// Reveal the active row's ancestors on navigation; open-only, manual toggles stay.
	createEffect(() => {
		const keys = openKeysForLocation(folders(), location());
		if (keys.every((key) => openKeys()[key])) return;
		setOpenKeys({
			...openKeys(),
			...Object.fromEntries(keys.map((key) => [key, true])),
		});
	});

	return (
		<Sidebar collapsible="icon" class="print:hidden">
			{/* pt-5 + pb-4: the mockup's 16px sidebar padding, since the registry panel has none.
			    Icon-collapsed: 8px sides center the 32px buttons on the header's brand box. */}
			<SidebarHeader class="gap-1 px-0 pt-5 pb-4 group-data-[collapsible=icon]:px-2">
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton
							class="pointer-events-none border bg-card h-auto py-1.75 pl-5 pr-3 leading-tight"
							tooltip="Features"
						>
							<BookMarked class="text-primary" />
							<span class="truncate text-[13px] font-semibold">Features</span>
							<span class="ml-auto shrink-0 font-mono text-[11px] text-muted-foreground group-data-[collapsible=icon]:hidden">
								{totalFeatures()} file{totalFeatures() !== 1 ? "s" : ""}
							</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
					<Show when={SHOW_REPORT_NAV}>
						<SidebarMenuItem>
							<SidebarMenuButton
								class="text-muted-foreground h-auto py-1.75 pl-5 pr-3 leading-tight"
								tooltip="Test Report"
							>
								<FlaskConical />
								<span class="truncate text-[13px]">Test Report</span>
							</SidebarMenuButton>
						</SidebarMenuItem>
						<SidebarMenuItem>
							<SidebarMenuButton
								class="text-muted-foreground h-auto py-1.75 pl-5 pr-3 leading-tight"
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

			<SidebarContent class="pb-4">
				<SidebarGroup class="p-0 group-data-[collapsible=icon]:px-2">
					<SidebarGroupContent>
						<SidebarMenu class="gap-0">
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
