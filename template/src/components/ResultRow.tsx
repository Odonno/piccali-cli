import {
	ChevronRight,
	FileText,
	ListChecks,
	Tag as TagIcon,
} from "@lucide/solid";
import type { Component } from "solid-js";
import { Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import { HighlightedText } from "@/components/HighlightedText";
import { cn } from "@/lib/utils";
import type { SearchResult, SearchResultKind } from "@/types/search";

const KIND_ICON: Record<
	SearchResultKind,
	{ icon: Component<{ class?: string }>; class: string }
> = {
	feature: { icon: FileText, class: "size-3.5 shrink-0 text-primary" },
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

export const KIND_LABEL: Record<SearchResultKind, string> = {
	feature: "Feature",
	scenario: "Scenario",
	step: "Step",
	tag: "Tag",
};

type ResultRowProps = {
	result: SearchResult;
	query: string;
	isActive: boolean;
	onClick: () => void;
	onMouseEnter: () => void;
};

export const ResultRow: Component<ResultRowProps> = (props) => (
	<button
		type="button"
		role="option"
		aria-selected={props.isActive ? "true" : "false"}
		onMouseEnter={props.onMouseEnter}
		onClick={props.onClick}
		class={cn(
			"w-full flex items-start gap-3 px-3 py-2.5 text-left transition-colors",
			"focus:outline-none",
			props.isActive
				? "bg-accent text-accent-foreground"
				: "hover:bg-accent/50",
		)}
	>
		{/* Kind icon */}
		<span class="mt-0.5 flex-none">
			<KindIcon kind={props.result.kind} />
		</span>

		{/* Text */}
		<span class="flex flex-col gap-0.5 min-w-0">
			<span class="text-sm leading-snug truncate">
				<HighlightedText text={props.result.label} query={props.query} />
			</span>
			<span class="flex items-center gap-1 text-[11px] text-muted-foreground truncate">
				<span class="truncate">{props.result.breadcrumb}</span>
				<Show when={props.result.scenarioName}>
					<span class="opacity-40">·</span>
					<span class="italic truncate">{props.result.scenarioName}</span>
				</Show>
			</span>
			<Show when={props.result.kind === "tag" && props.result.matchedTag}>
				{(matchedTag) => (
					<span class="flex items-center gap-1 mt-0.5">
						<span class="inline-flex items-center gap-1 text-[11px] font-mono font-medium px-1.5 py-0.5 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
							<TagIcon class="size-2.5" />
							<HighlightedText text={matchedTag().name} query={props.query} />
						</span>
					</span>
				)}
			</Show>
		</span>
	</button>
);
