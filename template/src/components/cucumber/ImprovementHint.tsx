import { TriangleAlert } from "@lucide/solid";
import type { Component } from "solid-js";
import { Show } from "solid-js";
import type { ScenarioOutlineImprovement } from "@/functions/scenarioImprovements";

/** Amber notice on a plain scenario: it could join an existing outline, or form one with its neighbours. */
export const ImprovementHint: Component<{
	hint: ScenarioOutlineImprovement;
}> = (props) => (
	<div class="rounded-[6px] border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs dark:border-amber-900/70 dark:bg-amber-950/20">
		<div class="flex items-start gap-2">
			<TriangleAlert class="mt-0.5 size-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
			<div class="min-w-0 space-y-1">
				<p class="font-semibold text-amber-900 dark:text-amber-200">
					Scenario outline improvement
				</p>
				<Show when={props.hint.outlineId !== undefined}>
					<p class="text-amber-800/90 dark:text-amber-300/90">
						Can be merged into an existing Scenario Outline in this section.
					</p>
				</Show>
				<Show when={props.hint.outlineId === undefined}>
					<p class="text-amber-800/90 dark:text-amber-300/90">
						Can be grouped with similar scenarios into a Scenario Outline.
					</p>
				</Show>
			</div>
		</div>
	</div>
);
