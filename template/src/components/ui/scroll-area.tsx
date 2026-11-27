import type { Component, ComponentProps } from "solid-js";
import { splitProps } from "solid-js";

import { cn } from "@/lib/utils";

// shortcut: native scrollbars (styled globally in index.css) instead of a
// custom-drawn thumb, Kobalte has no ScrollArea; revisit only if the smoke run
// flags the thinner track.
const ScrollArea: Component<ComponentProps<"div">> = (props) => {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<div
			data-slot="scroll-area"
			class={cn("relative size-full overflow-auto", local.class)}
			{...others}
		/>
	);
};

export { ScrollArea };
