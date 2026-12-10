import { createMemo, For, Show } from "solid-js";
import { E2eScenarioCard } from "@/components/e2e/E2eScenarioCard";
import { SectionLabel } from "@/components/shared/SectionLabel";
import { matchBlock } from "@/functions/report";
import type { Feature } from "@/schemas/data";
import type { E2eReportFeature, E2eReportScenario } from "@/schemas/e2eReport";

type Card = {
	scenario: E2eReportScenario;
	dataScenario: ReturnType<typeof matchBlock>;
	index: number;
};

type Props = {
	feature: Feature;
	report: E2eReportFeature;
	hrefForScenario: (index: number) => string;
};

export const E2eScenarioGroups = (props: Props) => {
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

	return (
		<div class="flex flex-col gap-2">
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
	);
};
