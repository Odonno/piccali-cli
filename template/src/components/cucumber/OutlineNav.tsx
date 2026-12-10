import { type Component, For, Show } from "solid-js";
import { SectionLabel } from "@/components/shared/SectionLabel";
import { StepTextWithVars } from "@/components/cucumber/StepTextWithVars";
import { isScenarioOutline } from "@/functions/scenario";
import { cn } from "@/lib/utils";
import type { Scenario } from "@/schemas/data";

type OutlineNavProps = {
	scenarios: Scenario[];
	activeScenario: () => number | undefined;
	/** Values of the active outline's pinned row; only its title follows the row, like its card head. */
	vars: () => Record<string, string> | null;
	/** Selects the scenario and brings its card into view. */
	onSelectScenario: (index: number) => void;
};

/** "On this page": one button per scenario, synced with `?scenario=`. */
export const OutlineNav: Component<OutlineNavProps> = (props) => (
	<section class="flex flex-col gap-2">
		<SectionLabel>On this page</SectionLabel>
		<nav class="flex flex-col gap-0.5">
			<For each={props.scenarios}>
				{(scenario, index) => {
					const isActive = () => props.activeScenario() === index() + 1;
					const isOutline = () => isScenarioOutline(scenario);
					const accent = () =>
						isOutline()
							? "text-violet-600 dark:text-violet-400"
							: "text-primary";
					const stepCount = () => scenario.steps.length;
					const exampleCount = () =>
						(scenario.examples ?? []).reduce(
							(total, ex) => total + ex.table.rows.length,
							0,
						);
					const vars = () => (isActive() ? props.vars() : null);

					return (
						<button
							type="button"
							onClick={() => props.onSelectScenario(index())}
							aria-current={isActive() ? "true" : undefined}
							class={cn(
								"flex w-full flex-col gap-[5px] rounded-r-[6px] border-l-2 py-2 pr-2.5 pl-3 text-left cursor-pointer",
								isActive()
									? isOutline()
										? "border-violet-500 bg-violet-600/10 dark:border-violet-400"
										: "border-primary bg-primary/10"
									: "border-transparent hover:bg-accent/50",
							)}
						>
							<div class="flex items-center gap-2 font-mono text-[10px] font-bold">
								<span
									class={isActive() ? accent() : "text-muted-foreground/70"}
								>
									{String(index() + 1).padStart(2, "0")}
								</span>
								<span class={cn("tracking-[0.5px] uppercase", accent())}>
									{scenario.keyword}
								</span>
							</div>
							<div
								class={cn(
									"text-[13px] leading-[18px]",
									isActive()
										? "font-semibold text-foreground"
										: "text-muted-foreground",
								)}
							>
								<StepTextWithVars text={scenario.name} vars={vars()} />
							</div>
							<div class="font-mono text-[10px] text-muted-foreground">
								{stepCount()} step{stepCount() !== 1 ? "s" : ""}
								<Show when={isOutline()}>
									{" "}
									· {exampleCount()} example
									{exampleCount() !== 1 ? "s" : ""}
								</Show>
							</div>
						</button>
					);
				}}
			</For>
		</nav>
	</section>
);
