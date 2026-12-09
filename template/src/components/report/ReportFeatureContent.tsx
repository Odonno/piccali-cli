import { FileCode, FileText, FlaskConical, ListChecks } from "@lucide/solid";
import { createMemo, createSignal, For, Show } from "solid-js";
import { Breadcrumb } from "@/components/Breadcrumb";
import { MarkdownContent } from "@/components/MarkdownContent";
import { SectionHeader } from "@/components/SectionHeader";
import { SectionLabel } from "@/components/SectionLabel";
import { ReportProgressBar } from "@/components/report/ReportProgressBar";
import { ReportScenarioCard } from "@/components/report/ReportScenarioCard";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import { buildCrumbsIn } from "@/functions/feature";
import { formatDuration, plural } from "@/functions/report";
import type { Feature, FolderNode, Scenario } from "@/schemas/data";
import type { ReportFeature, ReportScenario } from "@/schemas/report";
import type { FeaturePath } from "@/types/navigation";

type Props = {
	feature: Feature;
	path: FeaturePath;
	report: ReportFeature;
	/** `--test-report-run-id`, for the run chip. */
	runId?: string;
	folders: FolderNode[];
};

type Card = {
	scenario: ReportScenario;
	dataScenario?: Scenario;
	index: number;
};

const SCENARIO_LIMIT = 10;

/** The data.json block a report block joins onto: same rule scope, same keyword (any case) and name; a Background by its rule scope. */
export const matchBlock = (
	feature: Feature,
	scenario: Pick<ReportScenario, "name" | "keyword" | "rule">,
): Scenario | undefined => {
	const scope = scenario.rule
		? feature.rules?.find((r) => r.name === scenario.rule)
		: feature;
	if (scenario.name === "") {
		const bg = scope?.background;
		return bg
			? { id: "", keyword: bg.keyword, name: "", steps: bg.steps }
			: undefined;
	}
	return scope?.scenarios?.find(
		(c) =>
			c.name === scenario.name &&
			c.keyword.trim().toLowerCase() === scenario.keyword.trim().toLowerCase(),
	);
};

/** Sum of the durations the report gives; undefined when none ran (every step skipped). */
const sumDuration = (scenarios: ReportScenario[]) => {
	const ran = scenarios.filter((s) => s.durationMs !== undefined);
	return ran.length === 0
		? undefined
		: ran.reduce((sum, s) => sum + (s.durationMs ?? 0), 0);
};

export const ReportFeatureContent = (props: Props) => {
	const [showAll, setShowAll] = createSignal(false);
	const report = () => props.report;
	const total = () =>
		report().counts.passed + report().counts.failed + report().counts.skipped;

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

	// Collapsed cards beyond the limit until "N more" is clicked; deep links bypass it.
	const hashIndex = () => {
		const match = location.hash.match(/^#scenario-(\d+)$/);
		return match ? Number(match[1]) : undefined;
	};
	const isLimited = (index: number) =>
		!showAll() && index >= SCENARIO_LIMIT && hashIndex() !== index;
	const hiddenCount = createMemo(() =>
		showAll() ? 0 : cards().filter((c) => c.index >= SCENARIO_LIMIT).length,
	);

	const crumbs = createMemo(() =>
		buildCrumbsIn("/report/features", props.folders, props.path.folderPath, [
			{ label: props.feature.name },
		]),
	);

	return (
		<div class="page-frame flex flex-col gap-5">
			<Breadcrumb
				root={{ label: "Run Overview", href: "/report" }}
				items={crumbs()}
			/>

			<div class="flex flex-wrap items-center gap-2">
				<span class="flex w-fit items-center gap-1.5 border border-border bg-card px-2.5 py-1 font-mono text-[10px] font-bold tracking-[1px] text-muted-foreground uppercase">
					<FileText class="size-3 text-muted-foreground/60" />
					Feature
				</span>
				<span class="flex w-fit items-center gap-1.5 border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
					<FileCode class="size-3 text-muted-foreground/60" />
					{report().file}
				</span>
				<Show when={props.runId}>
					<span class="flex w-fit items-center gap-1.5 border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
						<FlaskConical class="size-3 text-muted-foreground/60" />
						{props.runId}
					</span>
				</Show>
			</div>

			<div class="flex flex-col gap-3">
				<h1 class="text-3xl font-bold tracking-tight">{props.feature.name}</h1>
				<Show when={props.feature.description} keyed>
					{(description) => (
						<div class="rounded-[8px] border border-border bg-card p-5 text-muted-foreground">
							<MarkdownContent content={description.trim()} />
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
					{formatDuration(sumDuration(report().scenarios))}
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
					<For each={groups()}>
						{(group) => (
							<div class="flex flex-col gap-2">
								<Show when={group.rule} keyed>
									{(rule) => <SectionLabel>{rule}</SectionLabel>}
								</Show>
								<For each={group.cards}>
									{(card) => (
										<Show when={!isLimited(card.index)}>
											<ReportScenarioCard
												scenario={card.scenario}
												dataScenario={card.dataScenario}
												index={card.index}
												initiallyOpen={hashIndex() === card.index}
											/>
										</Show>
									)}
								</For>
							</div>
						)}
					</For>
					<Show when={hiddenCount() > 0}>
						<button
							type="button"
							onClick={() => setShowAll(true)}
							class="flex w-fit items-center gap-2 p-1 text-xs text-muted-foreground/60 italic hover:text-muted-foreground"
						>
							{hiddenCount()} more {plural(hiddenCount(), "scenario")}
							{report().status === "passed" ? " · all passed" : ""}
						</button>
					</Show>
				</div>
			</section>
		</div>
	);
};
