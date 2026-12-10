import { Dynamic } from "@solidjs/web";
import { createMemo, For, Show } from "solid-js";
import { StepList, type StepStatus } from "@/components/cucumber/StepList";
import { E2eAttachmentThumb } from "@/components/e2e/E2eAttachmentThumb";
import { ReportErrorPanel } from "@/components/report/ReportErrorPanel";
import { STATUS_COLOR, STATUS_ICON, keywordColor } from "@/constants/report";
import { isImage } from "@/functions/e2e";
import type { Scenario } from "@/schemas/data";
import type { E2eReportRun } from "@/schemas/e2eReport";

export const E2eRunSteps = (props: {
	run: E2eReportRun;
	/** The scenario's name as written: an outline row's substituted title is shown when it differs. */
	scenarioName: string;
	/** True when the scenario ran under several Playwright projects: each run gets its project chip. */
	severalProjects: boolean;
	/** The data.json block (scenario, rule scenario or background); undefined when the feature is not in this documentation. */
	dataScenario?: Scenario;
	/** Attachment thumbs under the steps (the scenario card); the scenario page has its own section. */
	showThumbs?: boolean;
}) => {
	const run = () => props.run;

	/** Statuses keyed by data.json step index, the report's substituted texts, and the steps the run never reached. */
	const view = createMemo(() => {
		const steps = props.dataScenario?.steps;
		if (!steps) return undefined;
		const statuses = new Map<number, StepStatus>();
		const texts = new Map<number, string>();
		for (const step of run().steps) {
			// Bounds check: a feature outside --input may index past data.json.
			if (step.index >= steps.length) continue;
			statuses.set(step.index, { status: step.status, error: step.error });
			texts.set(step.index, step.text);
		}
		const reported = [...statuses.keys()];
		const lastReported = reported.length ? Math.max(...reported) : -1;
		const notRun = new Set<number>();
		for (let i = lastReported + 1; i < steps.length; i++) notRun.add(i);
		return { statuses, texts, notRun };
	});

	const rowTitle = createMemo(() =>
		run().title !== props.scenarioName ? run().title : undefined,
	);
	const project = createMemo(() =>
		props.severalProjects ? run().project : undefined,
	);
	const showThumbs = createMemo(
		() => (props.showThumbs ?? false) && run().attachments.length > 0,
	);
	/** A failure in a hook (the Background) has no failing step: its error is the run's own. */
	const scenarioError = createMemo(() =>
		run().steps.some((s) => s.error) ? undefined : run().error,
	);

	return (
		<div class="flex flex-col gap-2">
			<Show when={rowTitle() || project()}>
				<div class="flex flex-wrap items-center gap-2">
					<Show when={rowTitle()}>
						{(title) => (
							<span class="bg-secondary px-2 py-0.5 font-mono text-[11px] text-muted-foreground/80">
								{title()}
							</span>
						)}
					</Show>
					<Show when={project()}>
						{(p) => (
							<span class="border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground/60">
								{p()}
							</span>
						)}
					</Show>
				</div>
			</Show>

			<Show
				when={props.dataScenario}
				fallback={
					/* Not in data.json: list the run's own steps. */
					<div class="flex flex-col gap-1.5">
						<For each={run().steps}>
							{(step) => (
								<div class="flex items-center gap-2">
									<Dynamic
										component={STATUS_ICON[step.status]}
										class="size-3.5 shrink-0"
										style={{ color: STATUS_COLOR[step.status].text }}
									/>
									<span
										class="rounded px-2 py-0.5 font-mono text-[11px] font-bold"
										style={{
											color: keywordColor(step.keyword),
											"background-color": `color-mix(in srgb, ${keywordColor(step.keyword)} 10%, transparent)`,
										}}
									>
										{step.keyword.trim()}
									</span>
									<span class="font-mono text-[13px]">{step.text}</span>
								</div>
							)}
						</For>
					</div>
				}
			>
				{(dataScenario) => (
					<StepList
						steps={dataScenario().steps}
						statuses={view()?.statuses}
						texts={view()?.texts}
						notRun={view()?.notRun}
					/>
				)}
			</Show>

			<Show when={scenarioError()}>
				{(error) => <ReportErrorPanel error={error()} />}
			</Show>

			<Show when={showThumbs()}>
				<div class="flex flex-wrap items-start gap-2 pl-[18px]">
					<For each={run().attachments}>
						{(a) => (
							<E2eAttachmentThumb
								attachment={a}
								size={run().status === "failed" && isImage(a) ? "lg" : "sm"}
								failed={run().status === "failed"}
							/>
						)}
					</For>
				</div>
			</Show>
		</div>
	);
};
