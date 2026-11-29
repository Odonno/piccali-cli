import { useSelector } from "@tanstack/solid-store";
import { BookMarked } from "lucide-solid";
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
	SidebarSeparator,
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
							<div class="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
								<BookMarked class="size-4" />
							</div>
							<div class="flex min-w-0 flex-col gap-0.5 leading-none">
								<span class="text-[15px] font-semibold">Features</span>
								<span class="text-[11px] text-muted-foreground">
									{totalFeatures()} file{totalFeatures() !== 1 ? "s" : ""}
								</span>
							</div>
						</SidebarMenuButton>
					</SidebarMenuItem>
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
