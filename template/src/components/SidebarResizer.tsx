import { useSelector } from "@tanstack/solid-store";
import { type Component, createSignal } from "solid-js";
import { setSidebarWidth, sidebarWidthAtom } from "@/atoms/sidebar";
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
	const [resizing, setResizing] = createSignal(false);

	let dragging = false;
	let startX = 0;
	let startWidth = 0;

	const stopDragging = () => {
		dragging = false;
		setResizing(false);
	};

	const onPointerDown = (
		event: PointerEvent & { currentTarget: HTMLElement },
	) => {
		event.preventDefault(); // no text selection while dragging
		event.currentTarget.setPointerCapture(event.pointerId);
		dragging = true;
		startX = event.clientX;
		startWidth = width();
	};

	const onPointerMove = (event: PointerEvent) => {
		if (!dragging || state() === "collapsed") return;
		const delta = event.clientX - startX;
		// 2px slop so a plain click toggles instead of resizing
		if (resizing() || Math.abs(delta) > 2) {
			setResizing(true);
			setSidebarWidth(resizeSidebarWidth(startWidth, delta));
		}
	};

	const onPointerUp = () => {
		if (!dragging) return;
		if (!resizing()) toggleSidebar();
		stopDragging();
	};

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
		event.preventDefault();
		const step =
			event.key === "ArrowLeft" ? -SIDEBAR_RESIZE_STEP : SIDEBAR_RESIZE_STEP;
		setSidebarWidth(resizeSidebarWidth(width(), step));
	};

	return (
		<hr
			aria-orientation="vertical"
			aria-label="Resize sidebar"
			aria-valuemin={SIDEBAR_MIN_WIDTH}
			aria-valuemax={SIDEBAR_MAX_WIDTH}
			aria-valuenow={width()}
			tabIndex={0}
			title="Drag to resize, click to toggle"
			data-resizing={resizing() ? "" : undefined}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			onLostPointerCapture={stopDragging}
			onKeyDown={onKeyDown}
			class="absolute inset-y-0 z-20 hidden h-full w-4 -translate-x-1/2 border-0 touch-none cursor-w-resize group-data-[state=collapsed]:cursor-e-resize after:absolute after:inset-y-0 after:left-1/2 after:w-[2px] hover:after:bg-sidebar-border data-resizing:after:bg-sidebar-border group-data-[side=left]:-right-4 group-data-[side=right]:left-0 md:block"
		/>
	);
};
