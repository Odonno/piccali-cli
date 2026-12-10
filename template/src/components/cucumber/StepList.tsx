import { CircleDashed } from "@lucide/solid";
import { Dynamic } from "@solidjs/web";
import { For, Show } from "solid-js";
import { StepTable } from "@/components/cucumber/StepTable";
import { StepTextWithVars } from "@/components/cucumber/StepTextWithVars";
import { ReportErrorPanel } from "@/components/report/ReportErrorPanel";
import { MarkdownContent } from "@/components/shared/MarkdownContent";
import { CONJUNCTION_KEYWORDS } from "@/constants/conjunctionKeywords";
import { STATUS_COLOR, STATUS_ICON } from "@/constants/report";
import { PRIMARY_STEP_TYPES } from "@/constants/steps";
import { cn } from "@/lib/utils";
import type { Step } from "@/schemas/data";
import type { ReportError, ReportStatus } from "@/schemas/report";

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

export type StepStatus = {
	status: ReportStatus;
	error?: ReportError;
};

/** Renders a list of steps with optional step tables and variable substitution.
 *
 * A single grid sizes the keyword column to the widest keyword badge across all
 * steps (e.g. French "Étant donné"), keeping step text aligned. With `statuses`,
 * a status icon column precedes the keyword badge and a failed step gets an error
 * panel under it (the test report overlay); without it the markup is unchanged.
 */
export const StepList = (props: {
	steps: Step[];
	vars?: Record<string, string> | null;
	/** Report overlay keyed by step index. Absent → unchanged rendering. */
	statuses?: ReadonlyMap<number, StepStatus>;
	/** Text override keyed by step index (the report's substituted text for outline rows). */
	texts?: ReadonlyMap<number, string>;
	/** Steps the report never reached (after a failure in the same row): dashed icon, dimmed text. */
	notRun?: ReadonlySet<number>;
}) => {
	const hasOverlay = () =>
		props.statuses !== undefined || props.notRun !== undefined;
	return (
		<div
			class={cn(
				"grid items-baseline gap-x-2.5 gap-y-1",
				hasOverlay()
					? "grid-cols-[max-content_max-content_1fr]"
					: "grid-cols-[max-content_1fr]",
			)}
		>
			<For each={props.steps}>
				{(step, index) => {
					const trimmed = step.keyword.trim();
					// Conjunction keywords (And/But/Et/Mais/…) inherit the previous
					// step's type, so they must be excluded from primary highlighting.
					const isPrimary =
						PRIMARY_STEP_TYPES.includes(step.type) &&
						!CONJUNCTION_KEYWORDS.has(trimmed);
					const color = isPrimary
						? KEYWORD_COLOR[step.type]
						: KEYWORD_COLOR.conjunction;
					const status = () => props.statuses?.get(index());
					const notRun = () => props.notRun?.has(index()) ?? false;
					const icon = () => {
						const s = status();
						if (s) return STATUS_ICON[s.status];
						return notRun() ? CircleDashed : undefined;
					};

					return (
						<>
							<Show when={hasOverlay()}>
								<span class="flex w-3.5 justify-center self-center text-muted-foreground">
									<Show when={icon()} keyed>
										{(Icon) => (
											<Dynamic
												component={Icon}
												class="size-3.5"
												style={
													status()
														? {
																color:
																	STATUS_COLOR[status()?.status ?? "passed"]
																		.text,
															}
														: undefined
												}
											/>
										)}
									</Show>
								</span>
							</Show>
							<span
								class="inline-block w-fit rounded-lg px-2 py-0.5 font-mono text-[11px] font-bold leading-normal"
								style={{
									color,
									"background-color": `color-mix(in srgb, ${color} 10%, transparent)`,
								}}
							>
								{trimmed}
							</span>
							<span class={notRun() ? "text-muted-foreground/60" : undefined}>
								<StepTextWithVars
									text={props.texts?.get(index()) ?? step.text}
									vars={props.vars ?? null}
								/>
							</span>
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
							<Show when={status()?.error} keyed>
								{(error) => <ReportErrorPanel error={error} />}
							</Show>
						</>
					);
				}}
			</For>
		</div>
	);
};
