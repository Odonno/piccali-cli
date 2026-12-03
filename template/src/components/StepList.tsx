import { For, Show } from "solid-js";
import { MarkdownContent } from "@/components/MarkdownContent";
import { StepTable } from "@/components/StepTable";
import { StepTextWithVars } from "@/components/StepTextWithVars";
import { CONJUNCTION_KEYWORDS } from "@/constants/conjunctionKeywords";
import { PRIMARY_STEP_TYPES } from "@/constants/steps";
import type { Step } from "@/schemas/data";

/**
 * Keyword badge colours, through theme tokens so every theme stays legible:
 * conjunctions (And/But/Et/Mais/…) take the blue whatever type they resolve to.
 */
const KEYWORD_COLOR = {
	Given: "var(--primary)",
	When: "var(--type-date)",
	Then: "var(--type-number)",
	conjunction: "var(--type-boolean)",
} as const;

/** Renders a list of steps with optional step tables and variable substitution.
 *
 * A single grid sizes the keyword column to the widest keyword badge across all
 * steps (e.g. French "Étant donné"), keeping step text aligned.
 */
export const StepList = (props: {
	steps: Step[];
	vars?: Record<string, string> | null;
}) => (
	<div class="grid grid-cols-[max-content_1fr] items-baseline gap-x-2.5 gap-y-1">
		<For each={props.steps}>
			{(step) => {
				const trimmed = step.keyword.trim();
				// Conjunction keywords (And/But/Et/Mais/…) inherit the previous
				// step's type, so they must be excluded from primary highlighting.
				const isPrimary =
					PRIMARY_STEP_TYPES.includes(step.type) &&
					!CONJUNCTION_KEYWORDS.has(trimmed);
				const color = isPrimary
					? KEYWORD_COLOR[step.type]
					: KEYWORD_COLOR.conjunction;

				return (
					<>
						<span
							class="inline-block w-fit rounded-lg px-2 py-0.5 font-mono text-[11px] font-bold leading-normal"
							style={{
								color,
								"background-color": `color-mix(in srgb, ${color} 10%, transparent)`,
							}}
						>
							{trimmed}
						</span>
						<StepTextWithVars text={step.text} vars={props.vars ?? null} />
						<Show when={step.table}>
							<StepTable step={step} vars={props.vars} />
						</Show>
						<Show when={step.doc_string} keyed>
							{(docString) => (
								<div class="col-start-2 rounded-[6px] border border-border bg-muted/30 px-4 py-3 text-muted-foreground">
									<MarkdownContent content={docString} />
								</div>
							)}
						</Show>
					</>
				);
			}}
		</For>
	</div>
);
