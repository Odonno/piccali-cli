import type { Component } from "solid-js";
import { Show } from "solid-js";
import { Dynamic } from "@solidjs/web";

/** Section heading with its icon and an optional count ("Scenarios 3"). */
export const SectionHeader: Component<{
	icon: Component<{ class?: string }>;
	label: string;
	count?: number;
}> = (props) => (
	<div class="flex items-center gap-2.5">
		<Dynamic component={props.icon} class="size-4 text-muted-foreground" />
		<h2 class="text-base font-semibold">{props.label}</h2>
		<Show when={props.count !== undefined}>
			<span class="bg-secondary px-2 py-px font-mono text-[11px] font-semibold text-muted-foreground">
				{props.count}
			</span>
		</Show>
	</div>
);
