import { type Component, createMemo } from "solid-js";
import { isHexColor } from "@/functions/colors";

/**
 * A color editor component
 */
export const ColorSwatch: Component<{ color: string }> = (props) => {
	// if it's a readable hex or named color, show it; otherwise show a pattern for complex values
	const isReadable = createMemo(
		() =>
			isHexColor(props.color) ||
			/^rgb/.test(props.color) ||
			/^oklch/.test(props.color),
	);

	return (
		<div
			class="size-4 rounded border border-border/50 shrink-0"
			style={
				isReadable()
					? { "background-color": props.color }
					: {
							background:
								"repeating-linear-gradient(45deg, #ccc 0, #ccc 2px, transparent 0, transparent 50%) 0 / 4px 4px",
						}
			}
			title={props.color}
		/>
	);
};
