import { For, Show } from "solid-js";
import { StepList } from "@/components/cucumber/StepList";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import { STATUS_COLOR } from "@/constants/report";
import {
	formatDuration,
	isOutline,
	rowsOf,
	scenarioRowViews,
} from "@/functions/report";
import type { Scenario } from "@/schemas/data";
import type { ReportScenario } from "@/schemas/report";

type Props = {
	scenario: ReportScenario;
	dataScenario?: Scenario;
};

export const ReportScenarioRows = (props: Props) => {
	const s = () => props.scenario;
	const rowViews = () =>
		props.dataScenario ? scenarioRowViews(s(), props.dataScenario) : [];

	return (
		<Show
			when={props.dataScenario}
			fallback={
				<For each={rowsOf(s())}>
					{(row, rowIndex) => (
						<div class="flex flex-col gap-2">
							<Show when={isOutline(s())}>
								<RowHeader row={row} index={rowIndex()} />
							</Show>
							<div class="flex flex-col gap-1">
								<For each={row.steps.map((i) => s().steps[i]).filter(Boolean)}>
									{(step) => (
										<div class="flex items-center gap-2">
											<span
												class="font-mono text-[11px] font-bold"
												style={{ color: STATUS_COLOR[step.status].text }}
											>
												{step.keyword.trim()}
											</span>
											<span class="font-mono text-[13px]">{step.text}</span>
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
