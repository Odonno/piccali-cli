import { useSelector } from "@tanstack/solid-store";
import type { Component } from "solid-js";
import { setSidebarWidth, sidebarWidthAtom } from "@/atoms/sidebar";
import { EdgeResizer } from "@/components/EdgeResizer";
import { useSidebar } from "@/components/ui/sidebar";
import {
	resizeSidebarWidth,
	SIDEBAR_MAX_WIDTH,
	SIDEBAR_MIN_WIDTH,
	SIDEBAR_RESIZE_STEP,
} from "@/functions/sidebar";

/** Sidebar edge handle: drag (or ←/→) to resize, click to toggle. */
export const SidebarResizer: Component = () => {
	const width = useSelector(sidebarWidthAtom);
	const { state, toggleSidebar } = useSidebar();

	return (
		<EdgeResizer
			side="right"
			width={width()}
			min={SIDEBAR_MIN_WIDTH}
			max={SIDEBAR_MAX_WIDTH}
			step={SIDEBAR_RESIZE_STEP}
			onResize={(delta) => setSidebarWidth(resizeSidebarWidth(width(), delta))}
			onToggle={toggleSidebar}
			collapsed={state() === "collapsed"}
			label="Resize sidebar"
		/>
	);
};
