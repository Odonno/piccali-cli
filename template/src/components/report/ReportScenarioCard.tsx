import { ChevronDown, ChevronRight } from "@lucide/solid";
import { Dynamic } from "@solidjs/web";
import { createMemo, createSignal, For, Show } from "solid-js";
import { StepList } from "@/components/StepList";
import type { StepStatus } from "@/components/StepList";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import {
	STATUS_CARD_STYLE,
	STATUS_COLOR,
	STATUS_ICON,
} from "@/constants/report";
import { exampleChips, resolveExampleVars } from "@/functions/examples";
import { formatDuration, isOutline, rowsOf } from "@/functions/report";
import type { Scenario } from "@/schemas/data";
import type { ReportScenario } from "@/schemas/report";

type Props = {
	scenario: ReportScenario;
	/** data.json block with the same steps (scenario, rule scenario, background or outline); undefined when the feature is not in this documentation. */
	dataScenario?: Scenario;
	/** 0-based position in the feature's scenario list; the card's anchor id. */
	index: number;
	/** True to start expanded (deep-linked from the overview). */
	initiallyOpen?: boolean;
};

/**
 * One report block: foldable head (status, title, duration, chip) and, expanded, the
 * data.json steps overlaid with the report's statuses. Outlines render one step list
 * per Examples row, with the row's values substituted; steps the report never reached
 * (after a failure in the same row) show as not run.
 */
export const ReportScenarioCard = (props: Props) => {
	const [collapsed, setCollapsed] = createSignal(
		!(props.initiallyOpen || props.scenario.status !== "passed"),
	);
	const s = () => props.scenario;
	const title = () => s().name || s().keyword;
	const dataSteps = () => props.dataScenario?.steps ?? [];

	/** Per-row view: statuses keyed by data.json step index, substituted texts, not-run indexes. */
	const rowViews = createMemo(() => {
		const dataScenario = props.dataScenario;
		if (!dataScenario) return [];
		const steps = dataScenario.steps;
		const rows = rowsOf(s());
		// Examples rows flattened across blocks, in the table's sequential order (`exampleChips` keys).
		const chips = exampleChips(dataScenario.examples ?? []);
		return rows.map((row, rowIndex) => {
			const statuses = new Map<number, StepStatus>();
			const texts = new Map<number, string>();
			for (const stepIndex of row.steps) {
				const step = s().steps[stepIndex];
				// Bounds check: a feature outside --input may index past data.json.
				if (!step || step.index >= steps.length) continue;
				statuses.set(step.index, { status: step.status, error: step.error });
				texts.set(step.index, step.text);
			}
			// Row values for highlighting need the raw `<placeholders>` and an Examples row per
			// report row (aborted rows / no join break that); otherwise show the report's substituted text.
			const aligned = chips.length === rows.length;
			const vars = aligned
				? resolveExampleVars(dataScenario.examples ?? [], chips[rowIndex].key)
				: null;
			const reported = [...statuses.keys()];
			const lastReported = reported.length ? Math.max(...reported) : -1;
			// Steps after the last reported one in this row were never run (a failure stopped the row).
			const notRun = new Set<number>();
			for (let i = lastReported + 1; i < steps.length; i++) notRun.add(i);
			return {
				row,
				statuses,
				texts: aligned ? undefined : texts,
				vars,
				notRun,
			};
		});
	});

	return (
		<div
			id={`scenario-${props.index}`}
			class="scroll-mt-4 flex flex-col gap-3 border bg-card p-4.5"
			style={STATUS_CARD_STYLE[s().status]}
		>
			<div class="flex w-full items-center gap-2.5">
				<button
					type="button"
					onClick={() => setCollapsed((c) => !c)}
					aria-expanded={!collapsed() ? "true" : "false"}
					class="flex size-5 items-center justify-center text-muted-foreground/60 hover:text-foreground"
				>
					{collapsed() ? (
						<ChevronRight class="size-3.5" />
					) : (
						<ChevronDown class="size-3.5" />
					)}
				</button>
				<Dynamic
					component={STATUS_ICON[s().status]}
					class="size-4 shrink-0"
					style={{ color: STATUS_COLOR[s().status].text }}
				/>
				<span class="min-w-0 flex-1 truncate text-[15px] font-semibold">
					{title()}
				</span>
				<Show when={s().durationMs !== undefined}>
					<span class="bg-secondary px-2 py-0.5 font-mono text-[11px] text-muted-foreground/60">
						{formatDuration(s().durationMs)}
					</span>
				</Show>
				<ReportStatusChip status={s().status} size="sm" />
			</div>

			<Show
				when={!collapsed()}
				fallback={
					<Show when={(dataSteps()?.length ?? 0) > 0}>
						<div class="flex items-center gap-2 pl-5">
							<span class="border border-border bg-secondary px-2 py-0.5 font-mono text-[13px] font-bold text-muted-foreground">
								⋯
							</span>
							<span class="text-xs text-muted-foreground/60 italic">
								{dataSteps().length} step{dataSteps().length !== 1 ? "s" : ""}{" "}
								hidden
								{s().status === "passed" ? " · all passed" : ` · ${s().status}`}
							</span>
						</div>
					</Show>
				}
			>
				<div class="flex flex-col gap-3 pl-5">
					<Show
						when={props.dataScenario}
						fallback={
							/* Not in data.json: list the report's own steps, per row. */
							<For each={rowsOf(s())}>
								{(row, rowIndex) => (
									<div class="flex flex-col gap-2">
										<Show when={isOutline(s())}>
											<RowHeader row={row} index={rowIndex()} />
										</Show>
										<div class="flex flex-col gap-1">
											<For
												each={row.steps
													.map((i) => s().steps[i])
													.filter(Boolean)}
											>
												{(step) => (
													<div class="flex items-center gap-2">
														<span
															class="font-mono text-[11px] font-bold"
															style={{ color: STATUS_COLOR[step.status].text }}
														>
															{step.keyword.trim()}
														</span>
														<span class="font-mono text-[13px]">
															{step.text}
														</span>
													</div>
												)}
											</For>
										</div>
									</div>
								)}
							</For>
						}
					>
						{(dataScenario) => (
							<For each={rowViews()}>
								{(view, rowIndex) => (
									<div class="flex flex-col gap-2">
										<Show when={isOutline(s())}>
											<RowHeader row={view.row} index={rowIndex()} />
										</Show>
										<StepList
											steps={dataScenario().steps}
											statuses={view.statuses}
											vars={view.vars}
											texts={view.texts}
											notRun={view.notRun}
										/>
									</div>
								)}
							</For>
						)}
					</Show>
				</div>
			</Show>
		</div>
	);
};

const RowHeader = (props: {
	row: { status: "passed" | "failed" | "skipped"; durationMs?: number };
	index: number;
}) => (
	<div class="flex items-center gap-2">
		<span class="bg-secondary px-2 py-0.5 font-mono text-[11px] text-muted-foreground/80">
			Row {props.index + 1}
		</span>
		<ReportStatusChip status={props.row.status} size="sm" />
		<Show when={props.row.durationMs !== undefined}>
			<span class="font-mono text-[11px] text-muted-foreground/60">
				{formatDuration(props.row.durationMs)}
			</span>
		</Show>
	</div>
);
