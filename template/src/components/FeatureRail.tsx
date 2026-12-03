import { ChevronsLeft, ChevronsRight } from "lucide-solid";
import { type Component, createMemo, createSignal, For, Show } from "solid-js";
import { RAIL_WIDTH_STORAGE_KEY } from "@/constants/storage/rail";
import { EdgeResizer } from "@/components/EdgeResizer";
import { SectionLabel } from "@/components/SectionLabel";
import { StepTextWithVars } from "@/components/StepTextWithVars";
import {
	type ExampleRowKey,
	exampleChips,
	isSingleParameter,
	resolveExampleVars,
} from "@/functions/examples";
import { isScenarioOutline } from "@/functions/scenario";
import {
	RAIL_DEFAULT_WIDTH,
	RAIL_MAX_WIDTH,
	RAIL_MIN_WIDTH,
	RAIL_RESIZE_STEP,
	resizeRailWidth,
} from "@/functions/sidebar";
import { cn } from "@/lib/utils";
import type { Scenario } from "@/schemas/data";

const RAIL_COOKIE = "rail:state";
const RAIL_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

// Open unless the cookie says otherwise, the convention of `ui/sidebar.tsx`.
const readOpen = () => !document.cookie.includes(`${RAIL_COOKIE}=false`);

const writeOpen = (open: boolean) => {
	// biome-ignore lint/suspicious/noDocumentCookie: rail state cookie, as the sidebar does
	document.cookie = `${RAIL_COOKIE}=${open}; path=/; max-age=${RAIL_COOKIE_MAX_AGE}`;
};

const readWidth = () => {
	const stored = Number(localStorage.getItem(RAIL_WIDTH_STORAGE_KEY));
	return stored > 0 ? resizeRailWidth(stored, 0) : RAIL_DEFAULT_WIDTH;
};

type FeatureRailProps = {
	scenarios: Scenario[];
	activeScenario: () => number | undefined;
	activeExample: () => ExampleRowKey | undefined;
	onSelectExample: (key: ExampleRowKey | null) => void;
	/** Selects the scenario and brings its card into view. */
	onSelectScenario: (index: number) => void;
};

/**
 * Right rail of a feature page: the active outline's example row (values + row chips, both
 * synced with `?example=`), then an "On this page" outline synced with `?scenario=`.
 * Open/closed lives in a cookie, width in localStorage.
 */
export const FeatureRail: Component<FeatureRailProps> = (props) => {
	const [open, setOpen] = createSignal(readOpen());
	const [width, setWidth] = createSignal(readWidth());

	const toggle = () => {
		const next = !open();
		setOpen(next);
		writeOpen(next);
	};

	const resize = (delta: number) => {
		const next = resizeRailWidth(width(), delta);
		localStorage.setItem(RAIL_WIDTH_STORAGE_KEY, String(next));
		setWidth(next);
	};

	const active = createMemo((): Scenario | undefined => {
		const index = props.activeScenario();
		return index === undefined ? undefined : props.scenarios[index - 1];
	});
	/** The active scenario when it is an outline — the ACTIVE EXAMPLE section's subject. */
	const outline = createMemo(() => {
		const scenario = active();
		return scenario && isScenarioOutline(scenario) ? scenario : undefined;
	});
	const vars = createMemo(() => {
		const scenario = outline();
		return scenario
			? resolveExampleVars(scenario.examples, props.activeExample())
			: null;
	});
	/** Block of the selected row (first block when none); its header names the parameters. */
	const paramHeader = createMemo(() => {
		const scenario = outline();
		if (!scenario) return [];
		const [blockIndex] = (props.activeExample() ?? "0-0").split("-");
		return scenario.examples[Number(blockIndex)]?.table.header ?? [];
	});
	const single = createMemo(() => {
		const scenario = outline();
		return scenario ? isSingleParameter(scenario.examples) : false;
	});
	const chips = createMemo(() => {
		const scenario = outline();
		return scenario ? exampleChips(scenario.examples) : [];
	});
	// Only the active outline's title follows the pinned row, like its card head.
	const varsFor = (index: number) =>
		props.activeScenario() === index + 1 ? vars() : null;

	return (
		<div
			class="sticky top-0 hidden h-[calc(100svh-4rem)] shrink-0 print:hidden lg:block"
			style={{ width: `${open() ? width() : 0}px` }}
		>
			<Show when={open()}>
				<aside
					aria-label="Outline"
					class="flex h-full flex-col gap-4 overflow-y-auto border-l border-border bg-sidebar px-5 py-8"
				>
					<Show when={outline()}>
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
													{vars()?.[name] || "—"}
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
													aria-pressed={selected()}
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
						<div class="h-px bg-border" />
					</Show>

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
													class={
														isActive() ? accent() : "text-muted-foreground/70"
													}
												>
													{String(index() + 1).padStart(2, "0")}
												</span>
												<span
													class={cn("tracking-[0.5px] uppercase", accent())}
												>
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
												<StepTextWithVars
													text={scenario.name}
													vars={varsFor(index())}
												/>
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
				</aside>

				<EdgeResizer
					side="left"
					width={width()}
					min={RAIL_MIN_WIDTH}
					max={RAIL_MAX_WIDTH}
					step={RAIL_RESIZE_STEP}
					onResize={resize}
					onToggle={toggle}
					label="Resize outline rail"
				/>
			</Show>

			{/* Hangs off the rail's inner edge; flush against the content edge when the rail is closed. */}
			<button
				type="button"
				onClick={toggle}
				aria-label={open() ? "Hide outline rail" : "Show outline rail"}
				aria-expanded={open()}
				class="absolute bottom-8 left-0 z-30 flex size-7 -translate-x-full items-center justify-center rounded-l-[8px] border border-r-0 bg-card text-muted-foreground hover:text-foreground cursor-pointer"
			>
				<Show when={open()} fallback={<ChevronsLeft class="size-3.5" />}>
					<ChevronsRight class="size-3.5" />
				</Show>
			</button>
		</div>
	);
};
