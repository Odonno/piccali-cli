import { useRouterState } from "@tanstack/solid-router";
import { useAtom } from "@tanstack/solid-store";
import { type Component, createMemo, For, Show } from "solid-js";
import { sidebarOpenKeysAtom } from "@/atoms/sidebar";
import { FeatureTreeItem } from "@/components/sidebar/FeatureTreeItem";
import { FolderTreeRow } from "@/components/sidebar/FolderTreeRow";
import {
	childrenClass,
	folderRowClass,
} from "@/components/sidebar/folderTreeRow";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
} from "@/components/ui/sidebar";
import {
	buildFolderUrl,
	type FeatureBaseUrl,
	folderKey,
	folderTotalScenarioCount,
} from "@/functions/feature";
import type { FolderNode } from "@/schemas/data";

type FolderTreeProps = {
	/** The current level's folders to render. */
	folders: FolderNode[];
	/** Root-level folders — used for URL building (paths are absolute from root). */
	rootFolders: FolderNode[];
	folderPath: number[];
	depth?: number;
	/** URL space of the folder and feature links: the documentation, or the test report's copy of the tree. */
	base?: FeatureBaseUrl;
};

/** The sidebar's folder rows: one collapsible per folder, nesting sub-folders and feature rows. */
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
					buildFolderUrl(props.rootFolders, currentPath(), props.base),
				);
				const isActive = createMemo(() => location() === folderUrl());
				const isAncestor = createMemo(() =>
					location().startsWith(`${folderUrl()}/`),
				);
				const highlighted = () => isOpen() || isActive();
				const count = folderTotalScenarioCount(folder);
				const hasChildren =
					(folder.folders?.length ?? 0) > 0 ||
					(folder.features?.length ?? 0) > 0;

				return (
					<Collapsible
						render={(partProps) => <SidebarMenuItem {...partProps} />}
						open={isOpen()}
						onOpenChange={() => toggleKey(key())}
						class="group/collapsible"
					>
						<CollapsibleTrigger
							render={(partProps) => (
								<SidebarMenuButton
									{...partProps}
									isActive={isActive()}
									class={folderRowClass(isRoot, highlighted())}
									tooltip={folder.name}
								>
									<FolderTreeRow
										folder={folder}
										highlighted={highlighted()}
										isActive={isActive()}
										isAncestor={isAncestor()}
										isOpen={isOpen()}
										count={count}
										hasChildren={hasChildren}
									/>
								</SidebarMenuButton>
							)}
						/>
						<CollapsibleContent>
							<SidebarMenuSub class={childrenClass(isRoot)}>
								<Show when={(folder.folders?.length ?? 0) > 0}>
									<FolderTree
										folders={folder.folders ?? []}
										rootFolders={props.rootFolders}
										folderPath={currentPath()}
										depth={(props.depth ?? 0) + 1}
										base={props.base}
									/>
								</Show>
								<For each={folder.features}>
									{(feature, featureIdx) => (
										<FeatureTreeItem
											feature={feature}
											rootFolders={props.rootFolders}
											folderPath={currentPath()}
											featureIndex={featureIdx()}
											itemKey={`${key()}.f${featureIdx()}`}
											base={props.base}
										/>
									)}
								</For>
							</SidebarMenuSub>
						</CollapsibleContent>
					</Collapsible>
				);
			}}
		</For>
	);
};
