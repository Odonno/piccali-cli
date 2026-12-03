import { Link } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import {
	AlertCircle,
	BookOpen,
	ChevronsDownUp,
	ChevronsUpDown,
	FileText,
	Layers,
	ListChecks,
	Printer,
} from "lucide-solid";
import { type Component, createMemo, createSignal, For, Show } from "solid-js";
import { Dynamic } from "solid-js/web";
import { foldersAtom } from "@/atoms/state";
import { Breadcrumb } from "@/components/Breadcrumb";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { FeatureRail } from "@/components/FeatureRail";
import { MarkdownContent } from "@/components/MarkdownContent";
import { ScenarioCard } from "@/components/ScenarioCard";
import { StepList } from "@/components/StepList";
import { TagBadge } from "@/components/TagBadge";
import { Button } from "@/components/ui/button";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { nextCollapseAll, toggleIndex } from "@/functions/activeScenario";
import type { ExampleRowKey } from "@/functions/examples";
import {
	buildCrumbs,
	buildFeatureUrl,
	buildRuleUrl,
	featureLabel,
} from "@/functions/feature";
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

/** Section heading with its icon and an optional count ("Scenarios 3"). */
const SectionHeader: Component<{
	icon: Component<{ class?: string }>;
	label: string;
	count?: number;
}> = (props) => (
	<div class="flex items-center gap-2.5">
		<Dynamic component={props.icon} class="size-4 text-muted-foreground" />
		<h2 class="text-base font-semibold">{props.label}</h2>
		<Show when={props.count !== undefined}>
			<span class="bg-secondary px-2 py-px font-mono text-[11px] font-semibold text-muted-foreground">
				{props.count}
			</span>
		</Show>
	</div>
);

export const FeatureContent: Component<FeatureContentProps> = (props) => {
	const folders = useSelector(foldersAtom);

	const subject = createMemo(() => props.rule ?? props.feature);
	const scenarios = createMemo(() => subject().scenarios ?? []);
	const background = createMemo(() => subject().background);
	const tags = createMemo(() => subject().tags ?? []);

	// Collapsed scenario indexes; everything starts expanded and nothing is persisted.
	const [collapsed, setCollapsed] = createSignal<ReadonlySet<number>>(
		new Set(),
	);
	const allCollapsed = createMemo(
		() => scenarios().length > 0 && collapsed().size >= scenarios().length,
	);

	// On a rule page the feature becomes a link and the rule is the current crumb.
	const crumbs = createMemo(() => {
		const label = featureLabel(props.feature);
		const rule = props.rule;
		if (!rule) {
			return buildCrumbs(folders(), props.path.folderPath, { label });
		}
		return buildCrumbs(
			folders(),
			props.path.folderPath,
			{ label, href: buildFeatureUrl(folders(), props.path) },
			{ label: rule.name || rule.keyword },
		);
	});

	// Feature with rules and no rule selected: show rules list
	const hasRules = createMemo(
		() => !props.rule && (props.feature.rules?.length ?? 0) > 0,
	);

	const getRuleUrl = (ruleIndex: number): string => {
		const rule = props.feature.rules?.[ruleIndex];
		return rule
			? buildRuleUrl(folders(), props.path, props.feature, rule)
			: "/";
	};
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
				{/* Header: breadcrumb, title with the page actions, then the keyword badge and tags. */}
				<div class="flex flex-col gap-3">
					<Breadcrumb items={crumbs()} />

					<div class="flex items-center gap-3.5">
						<h2 class="min-w-0 flex-1 text-3xl font-bold tracking-tight">
							{subject().name}
						</h2>
						<CopyLinkButton href={() => window.location.href} />
						<Tooltip>
							<TooltipTrigger
								as={Button<"button">}
								variant="outline"
								size="icon"
								onClick={() => window.print()}
								aria-label="Print"
								class="size-8 rounded-[6px] text-muted-foreground hover:text-foreground cursor-pointer print:hidden"
							>
								<Printer class="size-3.5" />
							</TooltipTrigger>
							<TooltipContent>Print</TooltipContent>
						</Tooltip>
					</div>

					<div class="flex flex-wrap items-center gap-2.5">
						<span class="flex items-center gap-1.5 border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.5px] text-muted-foreground uppercase">
							<FileText class="size-3 text-muted-foreground" />
							{subject().keyword}
						</span>
						<For each={tags()}>{(tag) => <TagBadge tag={tag} />}</For>
					</div>

					<Show when={subject().description} keyed>
						{(description) => (
							<div class="rounded-[8px] border border-border bg-card p-5 text-muted-foreground">
								<MarkdownContent content={description.trim()} />
							</div>
						)}
					</Show>
				</div>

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
					<section class="flex flex-col gap-3">
						<SectionHeader icon={ListChecks} label="Rules" />
						<div class="flex flex-col gap-2">
							<For each={props.feature.rules}>
								{(r, ruleIdx) => {
									const ruleScenarioCount = r.scenarios?.length ?? 0;
									const ruleUrl = createMemo(() => getRuleUrl(ruleIdx()));

									return (
										<Link
											to={ruleUrl() ?? "/"}
											class="flex items-center gap-3 rounded-[8px] border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-accent/50"
										>
											<ListChecks class="size-4 text-muted-foreground shrink-0" />
											<span class="flex-1 text-sm font-medium">
												{r.name || r.keyword}
											</span>
											<Show when={ruleScenarioCount > 0}>
												<span class="shrink-0 bg-secondary px-2 py-px font-mono text-[11px] font-semibold text-muted-foreground">
													{ruleScenarioCount} scenario
													{ruleScenarioCount !== 1 ? "s" : ""}
												</span>
											</Show>
										</Link>
									);
								}}
							</For>
						</div>
					</section>
				</Show>

				{/* Scenarios (shown when rule selected, or when feature has root-level scenarios) */}
				<Show when={!hasRules() || scenarios().length > 0}>
					<section class="flex flex-col gap-2.5">
						<div class="flex items-center gap-2.5">
							<SectionHeader
								icon={Layers}
								label="Scenarios"
								count={scenarios().length}
							/>
							<div class="flex-1" />
							<Show when={scenarios().length > 1}>
								<Button
									variant="ghost"
									size="sm"
									onClick={() =>
										setCollapsed(
											nextCollapseAll(collapsed(), scenarios().length),
										)
									}
									class="gap-1.5 px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer print:hidden"
								>
									<Show
										when={allCollapsed()}
										fallback={<ChevronsDownUp class="size-3.5" />}
									>
										<ChevronsUpDown class="size-3.5" />
									</Show>
									{allCollapsed() ? "Expand all" : "Collapse all"}
								</Button>
							</Show>
						</div>

						<Show
							when={scenarios().length > 0}
							fallback={
								<div class="flex flex-col items-center gap-2 py-12 text-muted-foreground">
									<AlertCircle class="size-8 opacity-40" />
									<p class="text-sm">No scenarios defined in this section.</p>
								</div>
							}
						>
							<For each={scenarios()}>
								{(scenario, index) => (
									<ScenarioCard
										scenario={scenario}
										index={index()}
										active={props.activeScenario() === index() + 1}
										collapsed={collapsed().has(index())}
										onToggle={() =>
											setCollapsed(toggleIndex(collapsed(), index()))
										}
										onSelect={() => props.onSelectScenario(index())}
										href={() => props.hrefForScenario(index())}
										activeExample={props.activeExample}
										onSelectExample={props.onSelectExample}
									/>
								)}
							</For>
						</Show>
					</section>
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
