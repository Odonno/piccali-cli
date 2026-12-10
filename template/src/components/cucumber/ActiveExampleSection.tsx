import { type Component, createMemo, For } from "solid-js";
import { SectionLabel } from "@/components/shared/SectionLabel";
import {
	type ExampleRowKey,
	exampleChips,
	isSingleParameter,
} from "@/functions/examples";
import { cn } from "@/lib/utils";
import type { Examples, Scenario } from "@/schemas/data";

type ActiveExampleSectionProps = {
	/** The active scenario when it is an outline (see `isScenarioOutline`). */
	outline: Scenario & { examples: Examples[] };
	/** Values of the pinned row, resolved against the outline's examples. */
	vars: () => Record<string, string> | null;
	activeExample: () => ExampleRowKey | undefined;
	onSelectExample: (key: ExampleRowKey | null) => void;
};

/** The active outline's pinned example row: its values, then one chip per row to pin another. */
export const ActiveExampleSection: Component<ActiveExampleSectionProps> = (
	props,
) => {
	/** Block of the selected row (first block when none); its header names the parameters. */
	const paramHeader = createMemo(() => {
		const [blockIndex] = (props.activeExample() ?? "0-0").split("-");
		return props.outline.examples[Number(blockIndex)]?.table.header ?? [];
	});
	const single = createMemo(() => isSingleParameter(props.outline.examples));
	const chips = createMemo(() => exampleChips(props.outline.examples));

	return (
		<section class="flex flex-col gap-2">
			<SectionLabel>Active example</SectionLabel>
			<div class="flex flex-col gap-3 rounded-[6px] border border-border bg-card p-3">
				<div class="flex flex-col gap-2">
					<For each={paramHeader()}>
						{(name) => (
							<div class="flex items-center gap-2">
								<span class="font-mono text-[11px] font-semibold text-muted-foreground">
									{name}
								</span>
								<div class="flex-1" />
								<span
									class={cn(
										"truncate font-mono font-bold text-violet-600 dark:text-violet-400",
										single() ? "text-xl" : "text-[15px]",
									)}
								>
									{props.vars()?.[name] || "—"}
								</span>
							</div>
						)}
					</For>
				</div>
				<div class="h-px bg-border" />
				<div class="flex flex-wrap gap-1.5">
					<For each={chips()}>
						{(chip) => {
							const selected = () => props.activeExample() === chip.key;
							return (
								<button
									type="button"
									onClick={() =>
										props.onSelectExample(selected() ? null : chip.key)
									}
									title={chip.title}
									aria-pressed={selected() ? "true" : "false"}
									class={cn(
										"max-w-32 truncate rounded-[5px] px-2.5 py-0.5 font-mono text-xs cursor-pointer",
										selected()
											? "border border-violet-500/40 bg-violet-600/15 font-bold text-violet-600 dark:border-violet-400/40 dark:text-violet-400"
											: "bg-secondary text-muted-foreground hover:text-foreground",
									)}
								>
									{chip.label}
								</button>
							);
						}}
					</For>
				</div>
			</div>
		</section>
	);
};
