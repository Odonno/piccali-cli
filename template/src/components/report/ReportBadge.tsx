import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";

/** Mono 11px chip with an icon, as the mockups' badge rows. */
export const ReportBadge = (props: {
	icon: Component<{ class?: string }>;
	children: JSX.Element;
}) => (
	<span class="flex w-fit shrink-0 items-center gap-1.5 border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
		<props.icon class="size-3 text-muted-foreground/60" />
		{props.children}
	</span>
);
