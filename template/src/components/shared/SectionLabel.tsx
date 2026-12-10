import type { JSX } from "@solidjs/web";

import { Show } from "solid-js";

type SectionLabelProps = {
	children: JSX.Element;
	/** CSS color of a leading dot (e.g. a step type color); omit for no dot. */
	dot?: string;
	/** Muted count shown after the label (`· 12`). */
	count?: number;
};

/** Small uppercase section heading ("Folders", "Features"), optionally with a colored dot and a count. */
export const SectionLabel = (props: SectionLabelProps) => (
	<h2 class="flex items-center gap-2 font-mono text-xs font-semibold tracking-[1px] text-muted-foreground uppercase">
		<Show when={props.dot}>
			{(dot) => (
				<span class="size-2 shrink-0" style={{ "background-color": dot() }} />
			)}
		</Show>
		{props.children}
		<Show when={props.count !== undefined}>· {props.count}</Show>
	</h2>
);
