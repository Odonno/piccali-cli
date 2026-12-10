import { useSelector } from "@tanstack/solid-store";
import {
	type Component,
	createEffect,
	createMemo,
	createSignal,
	Show,
} from "solid-js";
import { scenarioImprovementsAtom } from "@/atoms/scenarioImprovements";
import { ExamplesTable } from "@/components/cucumber/ExamplesTable";
import { ImprovementHint } from "@/components/cucumber/ImprovementHint";
import { ScenarioHead } from "@/components/cucumber/ScenarioHead";
import { StepList } from "@/components/cucumber/StepList";
import { MarkdownContent } from "@/components/shared/MarkdownContent";
import { type ExampleRowKey, resolveExampleVars } from "@/functions/examples";
import { isScenarioOutline } from "@/functions/scenario";
import { cn } from "@/lib/utils";
import type { Scenario } from "@/schemas/data";

type ScenarioCardProps = {
	scenario: Scenario;
	/** 0-based position in the page's scenario list; shown as `01`, `02`, … */
	index: number;
	active: boolean;
	collapsed: boolean;
	onToggle: () => void;
	onSelect: () => void;
	href: () => string;
	/** Row pinned through `?example=`, when this card is the active scenario. */
	activeExample: () => ExampleRowKey | undefined;
	onSelectExample: (key: ExampleRowKey | null) => void;
};

/**
 * One scenario: a head (toggle, index, type, title, link, tags, step count) that selects the
 * scenario when clicked, and a collapsible body (improvement hint, description, steps, examples).
 * The body always prints, whatever the collapse state.
 */
export const ScenarioCard: Component<ScenarioCardProps> = (props) => {
	const improvements = useSelector(scenarioImprovementsAtom);
	// Row previewed in memory, shown while the card is not the active one.
	const [localExample, setLocalExample] = createSignal<ExampleRowKey>();
	// Active card: the pinned row belongs to it only, so a stale `?example=` never leaks here.
	const selectedExample = () =>
		props.active ? props.activeExample() : localExample();

	const isOutline = () => isScenarioOutline(props.scenario);
	const stepCount = () => props.scenario.steps.length;
	const exampleVars = createMemo(() =>
		isOutline() && props.scenario.examples
			? resolveExampleVars(props.scenario.examples, selectedExample())
			: null,
	);
	const improvement = createMemo(() =>
		isOutline()
			? undefined
			: improvements().find((i) => i.scenarioId === props.scenario.id),
	);

	// Scroll into view when the selection arrives through the URL (load, back/forward),
	// not when this card's own click caused it.
	let root: HTMLDivElement | undefined;
	let clicked = false;
	createEffect(
		() => [props.active, props.activeExample()] as const,
		([active, activeExample], prev) => {
			const wasActive = prev?.[0] ?? false;
			if (active && !wasActive && !clicked)
				root?.scrollIntoView({ block: "start" });
			// The previewed row follows the card between memory and the URL, so it never
			// disappears: pinned when the card becomes active, kept in memory when a
			// scenario change resets the URL row.
			const local = localExample();
			if (active && !wasActive && local) {
				props.onSelectExample(local);
				setLocalExample(undefined);
			} else if (!active && wasActive && prev?.[1]) {
				setLocalExample(activeExample);
			}
			clicked = false;
		},
	);

	const select = () => {
		if (props.collapsed) props.onToggle();
		if (props.active) return;
		clicked = true;
		props.onSelect();
	};
	// Active card: pin through the URL; otherwise preview in memory only.
	const selectExample = (key: ExampleRowKey | null) =>
		props.active
			? props.onSelectExample(key)
			: setLocalExample(key ?? undefined);

	return (
		<div
			id={`scenario-${props.index + 1}`}
			ref={root}
			class={cn(
				"scroll-mt-4 break-inside-avoid overflow-hidden rounded-[8px] border bg-card transition-colors",
				props.active
					? isOutline()
						? "border-violet-500 dark:border-violet-400"
						: "border-primary"
					: "border-border",
			)}
		>
			<ScenarioHead
				scenario={props.scenario}
				index={props.index}
				collapsed={props.collapsed}
				onToggle={props.onToggle}
				onSelect={select}
				href={props.href}
				exampleVars={exampleVars}
			/>

			<div
				class={cn(
					"flex flex-col gap-3 px-4 pb-4 pt-3 print:block",
					props.collapsed && "hidden",
				)}
			>
				<Show when={improvement()} keyed>
					{(hint) => <ImprovementHint hint={hint} />}
				</Show>

				<Show when={props.scenario.description} keyed>
					{(description) => (
						<div class="border-l-2 border-muted pl-3 text-xs text-muted-foreground">
							<MarkdownContent content={description.trim()} />
						</div>
					)}
				</Show>

				<Show when={stepCount() > 0}>
					<StepList steps={props.scenario.steps} vars={exampleVars()} />
				</Show>

				<ExamplesTable
					examples={props.scenario.examples}
					selected={selectedExample}
					onSelect={selectExample}
				/>
			</div>
		</div>
	);
};
