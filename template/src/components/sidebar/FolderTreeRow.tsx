import { ChevronRight, Folder, FolderOpen } from "@lucide/solid";
import { Show } from "solid-js";
import {
	CHEVRON_CLASS,
	countClass,
	folderIconClass,
	labelClass,
} from "@/components/sidebar/folderTreeRow";
import { cn } from "@/lib/utils";
import type { FolderNode } from "@/schemas/data";

type Props = {
	folder: FolderNode;
	highlighted: boolean;
	isActive: boolean;
	isAncestor: boolean;
	isOpen: boolean;
	count: number;
	hasChildren: boolean;
};

export const FolderTreeRow = (props: Props) => (
	<>
		<Show
			when={props.hasChildren}
			fallback={
				<span class="size-3 shrink-0 group-data-[collapsible=icon]:hidden" />
			}
		>
			<ChevronRight
				class={cn(CHEVRON_CLASS, "group-data-[expanded]/collapsible:rotate-90")}
			/>
		</Show>
		<Show
			when={props.isOpen}
			fallback={
				<Folder
					class={cn(
						"shrink-0",
						folderIconClass(props.isActive, props.isAncestor, props.isOpen),
					)}
				/>
			}
		>
			<FolderOpen
				class={cn(
					"shrink-0",
					folderIconClass(props.isActive, props.isAncestor, props.isOpen),
				)}
			/>
		</Show>
		<span class={labelClass(props.highlighted)}>{props.folder.name}</span>
		<Show when={props.count > 0}>
			<span class={countClass(props.highlighted)}>{props.count}</span>
		</Show>
	</>
);
