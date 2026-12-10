import { ChevronDown, ChevronRight } from "@lucide/solid";
import { type Component, For, Show } from "solid-js";
import { CopyLinkButton } from "@/components/cucumber/CopyLinkButton";
import { StepTextWithVars } from "@/components/cucumber/StepTextWithVars";
import { TagBadge } from "@/components/cucumber/TagBadge";
import { isScenarioOutline } from "@/functions/scenario";
import { cn } from "@/lib/utils";
import type { Scenario } from "@/schemas/data";

type ScenarioHeadProps = {
	scenario: Scenario;
	/** 0-based position in the page's scenario list; shown as `01`, `02`, … */
	index: number;
	collapsed: boolean;
	onToggle: () => void;
	onSelect: () => void;
	href: () => string;
	/** Values of the previewed example row, substituted in the title. */
	exampleVars: () => Record<string, string> | null;
};

/** Head row: the title button spans index, type and title; selecting a collapsed card expands it (see `onSelect`). */
export const ScenarioHead: Component<ScenarioHeadProps> = (props) => {
	const isOutline = () => isScenarioOutline(props.scenario);
	const stepCount = () => props.scenario.steps.length;

	return (
		<div class="flex flex-wrap items-center gap-2.5 border-b border-border bg-background/40 px-4 py-2.5 transition-colors hover:bg-accent/50">
			<button
				type="button"
				onClick={props.onToggle}
				aria-expanded={!props.collapsed ? "true" : "false"}
				aria-label={props.collapsed ? "Expand scenario" : "Collapse scenario"}
				class="shrink-0 text-muted-foreground hover:text-foreground cursor-pointer print:hidden"
			>
				<Show
					when={props.collapsed}
					fallback={<ChevronDown class="size-3.5" />}
				>
					<ChevronRight class="size-3.5" />
				</Show>
			</button>
			<button
				type="button"
				onClick={props.onSelect}
				class="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
			>
				<span class="font-mono text-[11px] font-bold text-muted-foreground/70">
					{String(props.index + 1).padStart(2, "0")}
				</span>
				<span
					class={cn(
						"shrink-0 px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.8px] uppercase",
						isOutline()
							? "bg-violet-600/10 text-violet-600 dark:text-violet-400"
							: "bg-primary/10 text-primary",
					)}
				>
					{props.scenario.keyword}
				</span>
				<span class="min-w-0 flex-1 text-[15px] font-semibold leading-snug">
					<StepTextWithVars
						text={props.scenario.name}
						vars={props.exampleVars()}
					/>
				</span>
			</button>
			<Show when={(props.scenario.tags ?? []).length > 0}>
				<div class="flex shrink-0 flex-wrap gap-1.5">
					<For each={props.scenario.tags}>
						{(tag) => <TagBadge tag={tag} small />}
					</For>
				</div>
			</Show>
			<span class="shrink-0 font-mono text-[10px] text-muted-foreground">
				{stepCount()} step{stepCount() !== 1 ? "s" : ""}
			</span>
			<CopyLinkButton
				href={props.href}
				variant="ghost"
				class="size-7 shrink-0 text-muted-foreground/70"
			/>
		</div>
	);
};
