import { Link } from "@tanstack/solid-router";
import { Folder } from "@lucide/solid";
import type { Component } from "solid-js";

type FolderCardProps = {
	name: string;
	/** Feature files in the folder, sub-folders included. */
	fileCount: number;
	/** Folder page URL (see buildFolderUrl). */
	href: string;
};

/** Grid laying out folder cards; shared by the overview and folder pages. */
export const FOLDER_GRID_CLASS =
	"grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4";

/** Folder summary card linking to its folder page. */
export const FolderCard: Component<FolderCardProps> = (props) => (
	<Link
		to={props.href}
		class="flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-ring/50"
	>
		<Folder class="size-4 shrink-0 text-type-date" />
		<span class="flex min-w-0 flex-col gap-0.5">
			<span class="truncate text-sm font-semibold">{props.name}</span>
			<span class="text-xs text-muted-foreground">
				{props.fileCount === 1 ? "1 file" : `${props.fileCount} files`}
			</span>
		</span>
	</Link>
);
