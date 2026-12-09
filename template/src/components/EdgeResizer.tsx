import { type Component, createSignal } from "solid-js";
import { cn } from "@/lib/utils";

type EdgeResizerProps = {
	/**
	 * Edge of the panel the handle sits on. `right` widens when dragged right
	 * (a left panel), `left` when dragged left (a right panel).
	 */
	side: "left" | "right";
	width: number;
	min: number;
	max: number;
	step: number;
	/** Proposed width (start width + pointer travel), oriented by `side`; the owner clamps and stores it. */
	onResize: (width: number) => void;
	onToggle: () => void;
	/** Drags are ignored — a collapsed panel has no width to resize. */
	collapsed?: boolean;
	label: string;
};

/**
 * Panel edge handle: drag (or ←/→) to resize, click to toggle.
 * Only the pointer-to-delta translation lives here; clamping and persistence belong to the owner.
 */
export const EdgeResizer: Component<EdgeResizerProps> = (props) => {
	const [resizing, setResizing] = createSignal(false);

	let dragging = false;
	let startX = 0;
	let startWidth = 0;

	const sign = () => (props.side === "right" ? 1 : -1);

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
		startWidth = props.width;
	};

	const onPointerMove = (event: PointerEvent) => {
		if (!dragging || props.collapsed) return;
		const delta = (event.clientX - startX) * sign();
		// 2px slop so a plain click toggles instead of resizing
		if (resizing() || Math.abs(delta) > 2) {
			setResizing(true);
			props.onResize(startWidth + delta);
		}
	};

	const onPointerUp = () => {
		if (!dragging) return;
		if (!resizing()) props.onToggle();
		stopDragging();
	};

	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
		event.preventDefault();
		const direction = event.key === "ArrowLeft" ? -1 : 1;
		props.onResize(props.width + direction * props.step * sign());
	};

	return (
		<hr
			aria-orientation="vertical"
			aria-label={props.label}
			aria-valuemin={props.min}
			aria-valuemax={props.max}
			aria-valuenow={props.width}
			tabindex={0}
			title="Drag to resize, click to toggle"
			data-resizing={resizing() ? "" : undefined}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
			onLostPointerCapture={stopDragging}
			onKeyDown={onKeyDown}
			class={cn(
				"absolute inset-y-0 z-20 hidden h-full w-4 -translate-x-1/2 border-0 touch-none cursor-w-resize after:absolute after:inset-y-0 after:left-1/2 after:w-[2px] hover:after:bg-sidebar-border data-resizing:after:bg-sidebar-border md:block",
				props.side === "right" ? "-right-4" : "left-0",
				props.collapsed && "cursor-e-resize",
			)}
		/>
	);
};
