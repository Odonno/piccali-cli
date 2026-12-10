import type { ComponentProps } from "@solidjs/web";
import { cn } from "cn";
import type { Component } from "solid-js";
import { omit } from "solid-js";

const Kbd: Component<ComponentProps<"kbd">> = (props) => {
	const local = props;
	const others = omit(props, "class");
	return (
		<kbd
			data-slot="kbd"
			class={cn(
				"pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-none bg-muted px-1 font-mono text-[0.625rem] font-medium text-muted-foreground/60 select-none in-data-[slot=tooltip-content]:bg-background/20 in-data-[slot=tooltip-content]:text-background dark:in-data-[slot=tooltip-content]:bg-background/10 [&_svg:not([class*='size-'])]:size-3",
				local.class,
			)}
			{...others}
		/>
	);
};

const KbdGroup: Component<ComponentProps<"kbd">> = (props) => {
	const local = props;
	const others = omit(props, "class");
	return (
		<kbd
			data-slot="kbd-group"
			class={cn("inline-flex items-center gap-1", local.class)}
			{...others}
		/>
	);
};

export { Kbd, KbdGroup };
