import type { JSX } from "solid-js";

/** Small uppercase section heading ("Folders", "Features"). */
export const SectionLabel = (props: { children: JSX.Element }) => (
	<h2 class="font-mono text-xs font-semibold tracking-[1px] text-muted-foreground uppercase">
		{props.children}
	</h2>
);
