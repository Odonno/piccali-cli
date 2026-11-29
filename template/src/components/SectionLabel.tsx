import type { JSX } from "solid-js";

/** Small uppercase section heading ("Folders", "Features"). */
export const SectionLabel = (props: { children: JSX.Element }) => (
	<h2 class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
		{props.children}
	</h2>
);
