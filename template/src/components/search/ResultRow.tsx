import { Tag as TagIcon } from "@lucide/solid";
import type { Component } from "solid-js";
import { createEffect, Show } from "solid-js";
import { HighlightedText } from "@/components/search/HighlightedText";
import { KindIcon } from "@/components/search/KindIcon";
import { cn } from "@/lib/utils";
import type { SearchResult, SearchResultKind } from "@/types/search";

export const KIND_LABEL: Record<SearchResultKind, string> = {
	feature: "Feature",
	rule: "Rule",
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

export const ResultRow: Component<ResultRowProps> = (props) => {
	let root: HTMLButtonElement | undefined;

	// The row owns its element: scrolling the active row can never hit a stale ref.
	createEffect(
		() => props.isActive,
		(active) => {
			if (active) root?.scrollIntoView({ block: "nearest" });
		},
	);

	return (
		<button
			ref={root}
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
};
