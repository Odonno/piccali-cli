import { Tag as TagIcon } from "@lucide/solid";
import type { Component } from "solid-js";
import { Show } from "solid-js";
import { Badge } from "@/components/ui/badge";
import type { Tag } from "@/schemas/data";

/** Renders a single tag as a Badge, optionally wrapped in an <a> link. */
export const TagBadge: Component<{ tag: Tag; small?: boolean }> = (props) => {
	const className = () =>
		props.small
			? "text-[10px] gap-0.5 font-mono h-4 px-1"
			: "gap-1 text-xs font-mono";
	const iconClass = () => (props.small ? "size-2.5" : "size-3");

	return (
		<Show
			when={props.tag.url}
			fallback={
				<Badge variant="secondary" class={className()}>
					<TagIcon class={iconClass()} />
					{props.tag.name}
				</Badge>
			}
		>
			<Badge
				variant="outline"
				class={`${className()} cursor-pointer border-primary/30 text-primary hover:bg-primary/10 transition-colors`}
			>
				<a
					href={props.tag.url}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex items-center gap-1"
				>
					<TagIcon class={iconClass()} />
					{props.tag.name}
				</a>
			</Badge>
		</Show>
	);
};
