import {
	AlertCircle,
	ChevronsDownUp,
	ChevronsUpDown,
	Layers,
} from "@lucide/solid";
import { type Component, createMemo, For, Show } from "solid-js";
import { ScenarioCard } from "@/components/cucumber/ScenarioCard";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { Button } from "@/components/ui/button";
import type { ExampleRowKey } from "@/functions/examples";
import type { Scenario } from "@/schemas/data";

type ScenariosSectionProps = {
	scenarios: Scenario[];
	/** Collapsed scenario indexes (0-based). */
	collapsed: ReadonlySet<number>;
	onToggle: (index: number) => void;
	onToggleAll: () => void;
	activeScenario: () => number | undefined;
	onSelectScenario: (index: number) => void;
	hrefForScenario: (index: number) => string;
	/** Row pinned through `?example=`, honoured by the active scenario only. */
	activeExample: () => ExampleRowKey | undefined;
	onSelectExample: (key: ExampleRowKey | null) => void;
};

/** The scenarios of the page: a collapse-all control, then one card each (or an empty notice). */
export const ScenariosSection: Component<ScenariosSectionProps> = (props) => {
	const allCollapsed = createMemo(
		() =>
			props.scenarios.length > 0 &&
			props.collapsed.size >= props.scenarios.length,
	);

	return (
		<section class="flex flex-col gap-2.5">
			<div class="flex items-center gap-2.5">
				<SectionHeader
					icon={Layers}
					label="Scenarios"
					count={props.scenarios.length}
				/>
				<div class="flex-1" />
				<Show when={props.scenarios.length > 1}>
					<Button
						variant="ghost"
						size="sm"
						onClick={props.onToggleAll}
						class="gap-1.5 px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer print:hidden"
					>
						<Show
							when={allCollapsed()}
							fallback={<ChevronsDownUp class="size-3.5" />}
						>
							<ChevronsUpDown class="size-3.5" />
						</Show>
						{allCollapsed() ? "Expand all" : "Collapse all"}
					</Button>
				</Show>
			</div>

			<Show
				when={props.scenarios.length > 0}
				fallback={
					<div class="flex flex-col items-center gap-2 py-12 text-muted-foreground">
						<AlertCircle class="size-8 opacity-40" />
						<p class="text-sm">No scenarios defined in this section.</p>
					</div>
				}
			>
				<For each={props.scenarios}>
					{(scenario, index) => (
						<ScenarioCard
							scenario={scenario}
							index={index()}
							active={props.activeScenario() === index() + 1}
							collapsed={props.collapsed.has(index())}
							onToggle={() => props.onToggle(index())}
							onSelect={() => props.onSelectScenario(index())}
							href={() => props.hrefForScenario(index())}
							activeExample={props.activeExample}
							onSelectExample={props.onSelectExample}
						/>
					)}
				</For>
			</Show>
		</section>
	);
};
