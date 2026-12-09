import { ChevronDown, ChevronRight, Play } from "@lucide/solid";
import { Dynamic } from "@solidjs/web";
import { createMemo, createSignal, For, Show } from "solid-js";
import { E2eRunSteps } from "@/components/e2e/E2eRunSteps";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import {
	STATUS_CARD_STYLE,
	STATUS_COLOR,
	STATUS_ICON,
} from "@/constants/report";
import { formatDuration } from "@/functions/report";
import { sumDurations, videosOf } from "@/functions/e2e";
import type { Scenario } from "@/schemas/data";
import type { E2eReportScenario } from "@/schemas/e2eReport";

type Props = {
	scenario: E2eReportScenario;
	/** data.json block with the same steps; undefined when the feature is not in this documentation. */
	dataScenario?: Scenario;
	/** The scenario page, opened from the title. */
	href: string;
	/** True to start expanded. */
	initiallyOpen?: boolean;
};

/**
 * One scenario on the E2E feature page: foldable head (status, title → scenario page, video
 * chip, duration, chip) and, expanded, one step list per run (an outline row under a project)
 * overlaid on the data.json steps, with attachment thumbs. A passed card starts folded.
 */
export const E2eScenarioCard = (props: Props) => {
	const [collapsed, setCollapsed] = createSignal(
		!(props.initiallyOpen || props.scenario.status !== "passed"),
	);
	const s = () => props.scenario;
	const title = () => s().name || s().keyword;
	const duration = createMemo(() =>
		formatDuration(sumDurations(s().runs.map((r) => r.durationMs))),
	);
	const hasVideo = createMemo(() => videosOf(s()).length > 0);
	const severalProjects = createMemo(
		() => new Set(s().runs.map((r) => r.project)).size > 1,
	);
	const stepCount = createMemo(
		() =>
			props.dataScenario?.steps.length ??
			s().runs.find((r) => r.steps.length > 0)?.steps.length ??
			0,
	);

	return (
		<div
			class="flex flex-col gap-3 border bg-card p-4.5"
			style={STATUS_CARD_STYLE[s().status]}
		>
			<div class="flex w-full items-center gap-2.5">
				<button
					type="button"
					onClick={() => setCollapsed((c) => !c)}
					aria-expanded={!collapsed() ? "true" : "false"}
					class="flex size-5 shrink-0 items-center justify-center text-muted-foreground/60 hover:text-foreground"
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
				<a
					href={props.href}
					class="min-w-0 flex-1 truncate text-[15px] font-semibold hover:underline"
				>
					{title()}
				</a>
				<Show when={hasVideo()}>
					<span class="flex items-center gap-1.5 bg-secondary px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
						<Play class="size-3 text-violet-600 dark:text-violet-400" />
						video
					</span>
				</Show>
				<Show when={s().runs.some((r) => r.durationMs !== undefined)}>
					<span class="bg-secondary px-2 py-0.5 font-mono text-[11px] text-muted-foreground/60">
						{duration()}
					</span>
				</Show>
				<ReportStatusChip status={s().status} size="sm" />
			</div>

			<Show
				when={!collapsed()}
				fallback={
					<Show when={stepCount() > 0}>
						<div class="flex items-center gap-2 pl-5">
							<span class="border border-border bg-secondary px-2 py-0.5 font-mono text-[13px] font-bold text-muted-foreground">
								⋯
							</span>
							<span class="text-xs text-muted-foreground/60 italic">
								{stepCount()} step{stepCount() !== 1 ? "s" : ""} hidden
								{s().status === "passed"
									? ` · all passed${hasVideo() ? " · video" : ""}`
									: ` · ${s().status}`}
							</span>
						</div>
					</Show>
				}
			>
				<div class="flex flex-col gap-3 pl-5">
					<For each={s().runs}>
						{(run) => (
							<E2eRunSteps
								run={run}
								scenarioName={s().name}
								severalProjects={severalProjects()}
								dataScenario={props.dataScenario}
								showThumbs
							/>
						)}
					</For>
				</div>
			</Show>
		</div>
	);
};
