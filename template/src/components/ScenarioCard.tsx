import { useSelector } from "@tanstack/solid-store";
import { Check, ChevronDown, ChevronRight, TriangleAlert } from "lucide-solid";
import {
	type Component,
	createEffect,
	createMemo,
	createSignal,
	For,
	on,
	Show,
} from "solid-js";
import { scenarioImprovementsAtom } from "@/atoms/scenarioImprovements";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { MarkdownContent } from "@/components/MarkdownContent";
import { StepList } from "@/components/StepList";
import { StepTextWithVars } from "@/components/StepTextWithVars";
import { TableCellValue } from "@/components/TableCellValue";
import { TagBadge } from "@/components/TagBadge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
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
		on([() => props.active, () => props.activeExample()], ([active], prev) => {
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
				setLocalExample(prev[1]);
			}
			clicked = false;
		}),
	);

	const select = () => {
		if (props.collapsed) props.onToggle();
		if (props.active) return;
		clicked = true;
		props.onSelect();
	};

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
			{/* Head: the title button spans index, type and title; selecting a collapsed card expands it. */}
			<div class="flex flex-wrap items-center gap-2.5 border-b border-border bg-background/40 px-4 py-2.5 transition-colors hover:bg-accent/50">
				<button
					type="button"
					onClick={props.onToggle}
					aria-expanded={!props.collapsed}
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
					onClick={select}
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
						<StepTextWithVars text={props.scenario.name} vars={exampleVars()} />
					</span>
				</button>
				<CopyLinkButton
					href={props.href}
					variant="ghost"
					class="size-7 shrink-0 text-muted-foreground/70"
				/>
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
			</div>

			<div
				class={cn(
					"flex flex-col gap-3 px-4 pb-4 pt-3 print:block",
					props.collapsed && "hidden",
				)}
			>
				<Show when={improvement()} keyed>
					{(hint) => (
						<div class="rounded-[6px] border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs dark:border-amber-900/70 dark:bg-amber-950/20">
							<div class="flex items-start gap-2">
								<TriangleAlert class="mt-0.5 size-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
								<div class="min-w-0 space-y-1">
									<p class="font-semibold text-amber-900 dark:text-amber-200">
										Scenario outline improvement
									</p>
									<Show when={hint.outlineId !== undefined}>
										<p class="text-amber-800/90 dark:text-amber-300/90">
											Can be merged into an existing Scenario Outline in this
											section.
										</p>
									</Show>
									<Show when={hint.outlineId === undefined}>
										<p class="text-amber-800/90 dark:text-amber-300/90">
											Can be grouped with similar scenarios into a Scenario
											Outline.
										</p>
									</Show>
								</div>
							</div>
						</div>
					)}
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

				{/* Examples: clicking a row previews its values in the steps; `#` stays sequential across blocks. */}
				<For each={props.scenario.examples}>
					{(ex, examplesIndex) => {
						const priorRowCount = createMemo(
							() =>
								props.scenario.examples
									?.slice(0, examplesIndex())
									.reduce((acc, e) => acc + e.table.rows.length, 0) ?? 0,
						);

						return (
							<div class="flex flex-col gap-2">
								<div class="flex items-center gap-2">
									<span class="font-mono text-[11px] font-bold tracking-[0.5px] text-muted-foreground uppercase">
										{ex.keyword}
										{ex.name ? `: ${ex.name}` : ""}
									</span>
									<Show when={(ex.tags ?? []).length > 0}>
										<div class="flex flex-wrap gap-1">
											<For each={ex.tags}>
												{(tag) => <TagBadge tag={tag} small />}
											</For>
										</div>
									</Show>
								</div>
								<div class="overflow-x-auto rounded-[6px] border border-border">
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead class="h-7 w-5 px-3" />
												<TableHead class="h-7 w-5 px-3 text-center font-mono text-[11px] font-semibold text-muted-foreground">
													#
												</TableHead>
												<For each={ex.table.header}>
													{(col) => (
														<TableHead class="h-7 px-3 font-mono text-[11px] font-semibold text-muted-foreground">
															{col}
														</TableHead>
													)}
												</For>
											</TableRow>
										</TableHeader>
										<TableBody>
											<For each={ex.table.rows}>
												{(row, rowIndex) => {
													const key = (): ExampleRowKey =>
														`${examplesIndex()}-${rowIndex()}`;
													const isSelected = () => selectedExample() === key();
													const toggle = () => {
														const next = isSelected() ? null : key();
														// Active card: pin through the URL; otherwise preview in memory only.
														if (props.active) props.onSelectExample(next);
														else setLocalExample(next ?? undefined);
													};

													return (
														<TableRow
															tabindex={0}
															aria-selected={isSelected()}
															data-selected={isSelected()}
															onClick={toggle}
															onKeyDown={(e) => {
																if (e.key === "Enter" || e.key === " ") {
																	e.preventDefault();
																	toggle();
																}
															}}
															class="cursor-pointer data-[selected=true]:bg-violet-600/10"
														>
															<TableCell class="py-1.5 px-3">
																<Show when={isSelected()}>
																	<Check class="size-3 text-violet-600 dark:text-violet-400" />
																</Show>
															</TableCell>
															<TableCell class="py-1.5 px-3 text-center font-mono text-[11px] text-muted-foreground">
																{priorRowCount() + rowIndex() + 1}
															</TableCell>
															<For each={row}>
																{(cell) => (
																	<TableCell class="py-1.5 px-3 font-mono text-[11px]">
																		<span
																			class={cn(
																				isSelected() &&
																					"font-bold text-violet-600 dark:text-violet-400",
																			)}
																		>
																			<TableCellValue value={cell} />
																		</span>
																	</TableCell>
																)}
															</For>
														</TableRow>
													);
												}}
											</For>
										</TableBody>
									</Table>
								</div>
							</div>
						);
					}}
				</For>
			</div>
		</div>
	);
};
