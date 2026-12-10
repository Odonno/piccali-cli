import { ChevronDown, ChevronRight } from "@lucide/solid";
import { Dynamic } from "@solidjs/web";
import { createEffect, createSignal, Show } from "solid-js";
import { ReportScenarioRows } from "@/components/report/ReportScenarioRows";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import {
	STATUS_CARD_STYLE,
	STATUS_COLOR,
	STATUS_ICON,
} from "@/constants/report";
import { formatDuration } from "@/functions/report";
import { cn } from "@/lib/utils";
import type { Scenario } from "@/schemas/data";
import type { ReportScenario } from "@/schemas/report";

type Props = {
	scenario: ReportScenario;
	/** data.json block with the same steps (scenario, rule scenario, background or outline); undefined when the feature is not in this documentation. */
	dataScenario?: Scenario;
	/** 0-based position in the feature's scenario list; the card's anchor id. */
	index: number;
	/** Deep-linked through `#scenario-N` (search, overview): highlighted, expanded and scrolled into view by the router. */
	active?: boolean;
};

export const ReportScenarioCard = (props: Props) => {
	const [collapsed, setCollapsed] = createSignal(
		!(props.active || props.scenario.status !== "passed"),
	);
	// A card that becomes the deep-linked one opens, like the docs page's selected scenario.
	createEffect(
		() => props.active,
		(active) => {
			if (active) setCollapsed(false);
		},
	);
	const s = () => props.scenario;
	const title = () => s().name || s().keyword;
	const dataSteps = () => props.dataScenario?.steps ?? [];

	return (
		<div
			id={`scenario-${props.index}`}
			class={cn(
				"scroll-mt-4 flex flex-col gap-3 border bg-card p-4.5",
				props.active && "ring-2 ring-primary",
			)}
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
					<Show when={dataSteps().length > 0}>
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
					<ReportScenarioRows
						scenario={s()}
						dataScenario={props.dataScenario}
					/>
				</div>
			</Show>
		</div>
	);
};
