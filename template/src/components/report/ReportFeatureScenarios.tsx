import { ListChecks } from "@lucide/solid";
import { useRouterState } from "@tanstack/solid-router";
import { createMemo, createSignal, For, Show } from "solid-js";
import { ReportScenarioCard } from "@/components/report/ReportScenarioCard";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { SectionLabel } from "@/components/shared/SectionLabel";
import { matchBlock, plural } from "@/functions/report";
import type { Feature } from "@/schemas/data";
import type { ReportFeature } from "@/schemas/report";

type Props = {
	feature: Feature;
	report: ReportFeature;
};

type Card = {
	scenario: ReportFeature["scenarios"][number];
	dataScenario?: ReturnType<typeof matchBlock>;
	index: number;
};

const SCENARIO_LIMIT = 10;

export const ReportFeatureScenarios = (props: Props) => {
	const [showAll, setShowAll] = createSignal(false);
	const cards = createMemo<Card[]>(() =>
		props.report.scenarios.map((scenario, index) => ({
			scenario,
			index,
			dataScenario: matchBlock(props.feature, scenario),
		})),
	);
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
	// `#scenario-N` (0-based) deep-links a card: highlighted, expanded and never folded behind the limit.
	const hash = useRouterState({ select: (s) => s.location.hash });
	const hashIndex = createMemo(() => {
		const match = hash().match(/^scenario-(\d+)$/);
		return match ? Number(match[1]) : undefined;
	});
	const isLimited = (index: number) =>
		!showAll() && index >= SCENARIO_LIMIT && hashIndex() !== index;
	const hiddenCount = createMemo(() =>
		showAll() ? 0 : cards().filter((c) => c.index >= SCENARIO_LIMIT).length,
	);

	return (
		<section class="flex flex-col gap-3">
			<SectionHeader
				icon={ListChecks}
				label="Scenarios"
				count={props.report.scenarios.length}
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
											active={hashIndex() === card.index}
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
						{props.report.status === "passed" ? " · all passed" : ""}
					</button>
				</Show>
			</div>
		</section>
	);
};
