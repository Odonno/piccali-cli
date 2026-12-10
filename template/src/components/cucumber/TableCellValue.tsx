import { type Component, createMemo, Show } from "solid-js";
import { type CellType, classifyCell } from "@/functions/cell";

const CELL_STYLES: Record<CellType, string> = {
	boolean: "text-[var(--type-boolean)]",
	number: "text-[var(--type-number)]",
	date: "text-[var(--type-date)]",
	string: "text-[var(--type-string)]",
};

/**
 * Renders a single table cell value with colour coding based on its type.
 *
 * Colors are driven by CSS custom properties set by the active theme:
 * - boolean → --type-boolean
 * - number  → --type-number
 * - date    → --type-date
 * - string  → --type-string
 */
export const TableCellValue: Component<{ value: string }> = (props) => {
	const type = createMemo(() => classifyCell(props.value));

	return (
		<Show
			when={props.value.trim() !== ""}
			fallback={<span class="text-muted-foreground/50 italic">—</span>}
		>
			<span class={CELL_STYLES[type()]}>{props.value}</span>
		</Show>
	);
};
