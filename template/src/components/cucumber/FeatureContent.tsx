import { BookOpen } from "@lucide/solid";
import { useSelector } from "@tanstack/solid-store";
import {
	type Component,
	createEffect,
	createMemo,
	createSignal,
	Show,
} from "solid-js";
import { searchSelectionAtom } from "@/atoms/search";
import { FeatureHeader } from "@/components/cucumber/FeatureHeader";
import { FeatureRail } from "@/components/cucumber/FeatureRail";
import { RulesList } from "@/components/cucumber/RulesList";
import { ScenariosSection } from "@/components/cucumber/ScenariosSection";
import { StepList } from "@/components/cucumber/StepList";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { nextCollapseAll, toggleIndex } from "@/functions/activeScenario";
import type { ExampleRowKey } from "@/functions/examples";
import type { Feature, Rule } from "@/schemas/data";
import type { FeaturePath } from "@/types/navigation";

type FeatureContentProps = {
	feature: Feature;
	path: FeaturePath;
	rule?: Rule;
	/** 1-based index of the scenario selected through `?scenario=`, if any. */
	activeScenario: () => number | undefined;
	onSelectScenario: (index: number) => void;
	hrefForScenario: (index: number) => string;
	/** Row pinned through `?example=`, honoured by the active scenario only. */
	activeExample: () => ExampleRowKey | undefined;
	onSelectExample: (key: ExampleRowKey | null) => void;
};

export const FeatureContent: Component<FeatureContentProps> = (props) => {
	const subject = createMemo(() => props.rule ?? props.feature);
	const scenarios = createMemo(() => subject().scenarios ?? []);
	const background = createMemo(() => subject().background);

	// Collapsed scenario indexes; everything starts expanded and nothing is persisted.
	const [collapsed, setCollapsed] = createSignal<ReadonlySet<number>>(
		new Set(),
	);
	// A scenario selected through the URL opens and comes into view — on arrival and when the
	// search selects it again while it is already active (same URL, so the counter carries it).
	const searchSelection = useSelector(searchSelectionAtom);
	createEffect(
		() => [props.activeScenario(), searchSelection()] as const,
		([index]) => {
			if (index === undefined) return;
			setCollapsed((current) => {
				const next = new Set(current);
				next.delete(index - 1);
				return next;
			});
			document
				.getElementById(`scenario-${index}`)
				?.scrollIntoView({ block: "start" });
		},
	);

	// Feature with rules and no rule selected: show rules list
	const hasRules = createMemo(
		() => !props.rule && (props.feature.rules?.length ?? 0) > 0,
	);

	/** Rail entry: expand the card, select it and bring it into view — even when it is already active. */
	const jumpToScenario = (index: number) => {
		setCollapsed((current) => {
			const next = new Set(current);
			next.delete(index);
			return next;
		});
		props.onSelectScenario(index);
		document
			.getElementById(`scenario-${index + 1}`)
			?.scrollIntoView({ block: "start" });
	};

	return (
		<div class="flex items-start">
			<div class="page-frame flex min-w-0 flex-1 flex-col gap-5">
				<FeatureHeader
					feature={props.feature}
					path={props.path}
					rule={props.rule}
				/>

				<div class="h-px bg-border" />

				{/* Background */}
				<Show when={background()}>
					{(background) => (
						<section class="flex flex-col gap-3">
							<SectionHeader icon={BookOpen} label="Background" />
							<div class="rounded-[8px] border border-border bg-card p-5">
								<StepList steps={background().steps} />
							</div>
						</section>
					)}
				</Show>

				{/* Rules list (feature with rules, no rule selected) */}
				<Show when={hasRules()}>
					<RulesList feature={props.feature} path={props.path} />
				</Show>

				{/* Scenarios (shown when rule selected, or when feature has root-level scenarios) */}
				<Show when={!hasRules() || scenarios().length > 0}>
					<ScenariosSection
						scenarios={scenarios()}
						collapsed={collapsed()}
						onToggle={(index) => setCollapsed(toggleIndex(collapsed(), index))}
						onToggleAll={() =>
							setCollapsed(nextCollapseAll(collapsed(), scenarios().length))
						}
						activeScenario={props.activeScenario}
						onSelectScenario={props.onSelectScenario}
						hrefForScenario={props.hrefForScenario}
						activeExample={props.activeExample}
						onSelectExample={props.onSelectExample}
					/>
				</Show>
			</div>

			{/* Outline rail: only pages that have scenarios to outline. */}
			<Show when={scenarios().length > 0}>
				<FeatureRail
					scenarios={scenarios()}
					activeScenario={props.activeScenario}
					activeExample={props.activeExample}
					onSelectExample={props.onSelectExample}
					onSelectScenario={jumpToScenario}
				/>
			</Show>
		</div>
	);
};
