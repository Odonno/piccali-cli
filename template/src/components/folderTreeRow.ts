import { createLink } from "@tanstack/solid-router";
import { SidebarMenuSubButton } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

/** Sidebar sub button that navigates client-side like a router `<Link>`. */
export const SidebarMenuSubLink = createLink(SidebarMenuSubButton);

/**
 * Row metrics from the mockup, shared by folder, file and rule rows: 7px vertical
 * padding, 13px text, and a 3px left border that is transparent unless the row is
 * active, so nothing shifts. Highlighted rows (open or active) read in the sidebar
 * foreground; the others stay muted. Icon-collapsed, the 3px border + 14px icon need 6px
 * (not the registry's 8px) to center on the 16px header icons.
 */
export const ROW_CLASS =
	"h-auto gap-2 border-l-3 border-transparent py-[7px] pr-3 text-[13px] leading-tight data-[active=true]:border-primary group-data-[collapsible=icon]:!pl-1.5";
/** File and rule rows: the sub button colors every svg, so the icon color is set here. */
export const ROW_ICONS =
	"[&>svg]:size-3.5 [&>svg]:text-muted-foreground/60 data-[active=true]:[&>svg]:text-primary";
export const CHEVRON_CLASS =
	"!size-3 shrink-0 transition-transform duration-200 group-data-[collapsible=icon]:hidden";
/** Guide line and indent of a children list: the first level sits under the parent's chevron.
 * translate-x-0: the registry's 1px nudge pokes past the flush right edge of the overflow-auto content, drawing a horizontal scrollbar. */
export const childrenClass = (firstLevel: boolean) =>
	cn("mx-0 translate-x-0 gap-0 px-0 py-0", firstLevel ? "ml-[26px]" : "ml-5");
/** Folder row: root rows indent further, so they line up with the header's brand box. */
export const folderRowClass = (isRoot: boolean, highlighted: boolean) =>
	cn(
		ROW_CLASS,
		"[&>svg]:size-3.5",
		isRoot ? "pl-5" : "pl-3.5",
		highlighted ? "text-sidebar-foreground" : "text-muted-foreground",
	);
/** Feature row: the icon turns amber while a rule page below is active. */
export const featureRowClass = (isAncestor: boolean, highlighted: boolean) =>
	cn(
		ROW_CLASS,
		ROW_ICONS,
		"pl-3.5",
		isAncestor && "[&>svg]:text-type-date",
		highlighted ? "text-sidebar-foreground" : "text-muted-foreground",
	);
/** Folder icon color: the active row is primary; the folder holding the active page stays amber, open or closed. */
export const folderIconClass = (
	isActive: boolean,
	isAncestor: boolean,
	isOpen: boolean,
) =>
	isActive
		? "text-primary"
		: isAncestor
			? "text-type-date"
			: isOpen
				? "text-muted-foreground"
				: "text-muted-foreground/60";
export const labelClass = (highlighted: boolean) =>
	cn("truncate", highlighted && "font-semibold");
export const countClass = (highlighted: boolean) =>
	cn(
		"ml-auto shrink-0 font-mono text-[11px] tabular-nums group-data-[collapsible=icon]:hidden",
		highlighted ? "text-muted-foreground" : "text-muted-foreground/60",
	);
