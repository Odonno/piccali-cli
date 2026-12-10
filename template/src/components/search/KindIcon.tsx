import {
	ChevronRight,
	FileText,
	ListChecks,
	Scale,
	Tag as TagIcon,
} from "@lucide/solid";
import { Dynamic } from "@solidjs/web";
import type { Component } from "solid-js";
import type { SearchResultKind } from "@/types/search";

const KIND_ICON: Record<
	SearchResultKind,
	{ icon: Component<{ class?: string }>; class: string }
> = {
	feature: { icon: FileText, class: "size-3.5 shrink-0 text-primary" },
	rule: { icon: Scale, class: "size-3.5 shrink-0 text-sky-500" },
	scenario: { icon: ListChecks, class: "size-3.5 shrink-0 text-emerald-500" },
	step: { icon: ChevronRight, class: "size-3.5 shrink-0 text-amber-500" },
	tag: { icon: TagIcon, class: "size-3.5 shrink-0 text-violet-500" },
};

export const KindIcon: Component<{ kind: SearchResultKind }> = (props) => (
	<Dynamic
		component={KIND_ICON[props.kind].icon}
		class={KIND_ICON[props.kind].class}
	/>
);
