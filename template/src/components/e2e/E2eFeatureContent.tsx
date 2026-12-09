import { ListChecks } from "@lucide/solid";
import { Dynamic } from "@solidjs/web";
import { createMemo, For, Show } from "solid-js";
import { E2eBadges } from "@/components/e2e/E2eBadges";
import { E2eScenarioCard } from "@/components/e2e/E2eScenarioCard";
import { Breadcrumb } from "@/components/Breadcrumb";
import { MarkdownContent } from "@/components/MarkdownContent";
import { matchBlock } from "@/components/report/ReportFeatureContent";
import { ReportProgressBar } from "@/components/report/ReportProgressBar";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import { SectionHeader } from "@/components/SectionHeader";
import { SectionLabel } from "@/components/SectionLabel";
import { StepList, type StepStatus } from "@/components/StepList";
import {
	STATUS_CARD_STYLE,
	STATUS_COLOR,
	STATUS_ICON,
} from "@/constants/report";
import { featureTitle, sumDurations } from "@/functions/e2e";
import { buildCrumbsIn } from "@/functions/feature";
import { formatDuration, plural } from "@/functions/report";
import type { Feature, FolderNode, Step } from "@/schemas/data";
import type {
	E2eReportBackground,
	E2eReportFeature,
	E2eReportScenario,
} from "@/schemas/e2eReport";
import type { FeaturePath } from "@/types/navigation";

type Props = {
	feature: Feature;
	path: FeaturePath;
	report: E2eReportFeature;
	folders: FolderNode[];
	runId?: string;
	startedAt: string;
	env?: string;
	/** The scenario page of the 0-based scenario. */
	hrefForScenario: (index: number) => string;
};

type Card = {
	scenario: E2eReportScenario;
	dataScenario: ReturnType<typeof matchBlock>;
	index: number;
};

/** The feature's Background as piccali parsed it, under the status inferred from the run (Playwright never reports its steps). */
const BackgroundCard = (props: {
	background: E2eReportBackground;
	steps: Step[];
}) => {
	const statuses = createMemo(
		() =>
			new Map<number, StepStatus>(
				props.background.steps.map((step) => [
					step.index,
					{ status: step.status },
				]),
			),
	);
	const Icon = () => STATUS_ICON[props.background.status];
	return (
		<div
			class="flex flex-col gap-3 border bg-card p-4.5"
			style={STATUS_CARD_STYLE[props.background.status]}
		>
			<div class="flex w-full items-center gap-2.5">
				<Dynamic
					component={Icon()}
					class="size-4 shrink-0"
					style={{ color: STATUS_COLOR[props.background.status].text }}
				/>
				<span class="text-[15px] font-semibold">Background</span>
				<span class="bg-secondary px-2 py-px text-[11px] text-muted-foreground italic">
					runs before each scenario
				</span>
			</div>
			<div class="pl-[18px]">
				<StepList steps={props.steps} statuses={statuses()} />
			</div>
		</div>
	);
};

export const E2eFeatureContent = (props: Props) => {
	const report = () => props.report;
	const total = () => {
		const c = report().counts;
		return c.passed + c.failed + c.skipped;
	};
	const duration = createMemo(() =>
		formatDuration(
			sumDurations(
				report().scenarios.flatMap((s) => s.runs.map((r) => r.durationMs)),
			),
		),
	);

	const cards = createMemo<Card[]>(() =>
		report().scenarios.map((scenario, index) => ({
			scenario,
			index,
			dataScenario: matchBlock(props.feature, scenario),
		})),
	);
	/** Grouped by rule in first-appearance order; `rule: undefined` is the feature level. */
	const groups = createMemo(() => {
		const order: (string | undefined)[] = [];
		for (const c of cards()) {
			if (!order.includes(c.scenario.rule)) order.push(c.scenario.rule);
		}
		return order.map((rule) => ({
			rule,
			cards: cards().filter((c) => c.scenario.rule === rule),
		}));
	});

	const crumbs = createMemo(() =>
		buildCrumbsIn("/e2e/features", props.folders, props.path.folderPath, [
			{ label: props.feature.name },
		]),
	);
	const background = createMemo(() => {
		const r = report().background;
		const steps = props.feature.background?.steps;
		return r && steps ? { report: r, steps } : undefined;
	});

	return (
		<div class="page-frame flex flex-col gap-5">
			<Breadcrumb
				root={{ label: "Run Overview", href: "/e2e" }}
				items={crumbs()}
			/>

			<E2eBadges
				file={report().file}
				runId={props.runId}
				startedAt={props.startedAt}
				env={props.env}
			/>

			<div class="flex flex-col gap-3">
				<h1 class="text-3xl font-bold tracking-tight">
					{featureTitle(props.feature.name)}
				</h1>
				<Show when={props.feature.description}>
					{(description) => (
						<div class="rounded-[8px] border border-border bg-card p-5 text-muted-foreground">
							<MarkdownContent content={description().trim()} />
						</div>
					)}
				</Show>
			</div>

			<div class="flex flex-wrap items-center gap-2.5">
				<ReportStatusChip status={report().status} size="md" />
				<span class="border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
					{report().counts.passed} / {total()} scenarios passed
				</span>
				<span class="border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
					{[
						report().counts.failed > 0 &&
							`${report().counts.failed} ${plural(report().counts.failed, "failure")}`,
						report().counts.skipped > 0 &&
							`${report().counts.skipped} ${plural(report().counts.skipped, "skip")}`,
					]
						.filter(Boolean)
						.join(" · ") || "no failures"}
				</span>
				<span class="border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground/60">
					{duration()}
				</span>
			</div>

			<ReportProgressBar counts={report().counts} />

			<section class="flex flex-col gap-3">
				<SectionHeader
					icon={ListChecks}
					label="Scenarios"
					count={report().scenarios.length}
				/>
				<div class="flex flex-col gap-2">
					<Show when={background()}>
						{(bg) => (
							<BackgroundCard background={bg().report} steps={bg().steps} />
						)}
					</Show>
					<For each={groups()}>
						{(group) => (
							<div class="flex flex-col gap-2">
								<Show when={group.rule}>
									{(rule) => <SectionLabel>{rule()}</SectionLabel>}
								</Show>
								<For each={group.cards}>
									{(card) => (
										<E2eScenarioCard
											scenario={card.scenario}
											dataScenario={card.dataScenario}
											href={props.hrefForScenario(card.index)}
										/>
									)}
								</For>
							</div>
						)}
					</For>
				</div>
			</section>
		</div>
	);
};
