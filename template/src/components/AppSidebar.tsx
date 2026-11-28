import { useSelector } from "@tanstack/solid-store";
import { type Component, createMemo } from "solid-js";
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
} from "@/components/ui/sidebar";
import { SidebarResizer } from "@/components/SidebarResizer";
import { countFeaturesInFolders } from "@/functions/feature";

export const AppSidebar: Component = () => {
	const folders = useSelector(foldersAtom);
	const totalFeatures = createMemo(() => countFeaturesInFolders(folders()));

	return (
		<Sidebar collapsible="icon">
			<SidebarHeader>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton
							size="lg"
							class="pointer-events-none"
							tooltip="Features"
						>
							<div class="flex size-8 items-center justify-center rounded-lg bg-primary/10 border border-primary/20 shrink-0">
								<img src="./logo.png" alt="" class="size-6" />
							</div>
							<div class="flex flex-col gap-0.5 leading-none">
								<span class="font-semibold text-sm">Features</span>
								<span class="text-xs text-muted-foreground">
									{totalFeatures()} file{totalFeatures() !== 1 ? "s" : ""}
								</span>
							</div>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarHeader>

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
