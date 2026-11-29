import { Link } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import {
	AlertCircle,
	BookOpen,
	FileText,
	Layers,
	ListChecks,
	TriangleAlert,
} from "lucide-solid";
import { type Component, createMemo, createSignal, For, Show } from "solid-js";
import { scenarioImprovementsAtom } from "@/atoms/scenarioImprovements";
import { foldersAtom } from "@/atoms/state";
import { Breadcrumb } from "@/components/Breadcrumb";
import { MarkdownContent } from "@/components/MarkdownContent";
import { StepList } from "@/components/StepList";
import { StepTextWithVars } from "@/components/StepTextWithVars";
import { TableCellValue } from "@/components/TableCellValue";
import { TagBadge } from "@/components/TagBadge";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch, SwitchControl, SwitchThumb } from "@/components/ui/switch";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { type ExampleRowKey, resolveExampleVars } from "@/functions/examples";
import {
	buildCrumbs,
	buildFeatureUrl,
	buildRuleUrl,
	featureLabel,
} from "@/functions/feature";
import { isScenarioOutline } from "@/functions/scenario";
import { cn } from "@/lib/utils";
import type { Feature, Rule } from "@/schemas/data";
import type { FeaturePath } from "@/types/navigation";

type FeatureContentProps = {
	feature: Feature;
	path: FeaturePath;
	rule?: Rule;
};

export const FeatureContent: Component<FeatureContentProps> = (props) => {
	const folders = useSelector(foldersAtom);
	const allImprovements = useSelector(scenarioImprovementsAtom);

	const subject = createMemo(() => props.rule ?? props.feature);
	const scenarios = createMemo(() => subject().scenarios ?? []);
	const background = createMemo(() => subject().background);
	const tags = createMemo(() => subject().tags ?? []);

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

	/**
	 * Map of scenarioIndex → selected ExampleRowKey.
	 * Tracks which example row is selected for each Scenario Outline.
	 */
	const [selectedExampleRows, setSelectedExampleRows] = createSignal<
		Record<number, ExampleRowKey | null>
	>({});

	const toggleExampleRow = (
		scenarioIndex: number,
		examplesIndex: number,
		rowIndex: number,
	) => {
		const key: ExampleRowKey = `${examplesIndex}-${rowIndex}`;
		setSelectedExampleRows((prev) => {
			const current = prev[scenarioIndex];
			return {
				...prev,
				[scenarioIndex]: current === key ? null : key,
			};
		});
	};

	const getRuleUrl = (ruleIndex: number): string => {
		const rule = props.feature.rules?.[ruleIndex];
		return rule
			? buildRuleUrl(folders(), props.path, props.feature, rule)
			: "/";
	};

	return (
		<div class="page-frame flex flex-col gap-6">
			<Breadcrumb items={crumbs()} />

			{/* Feature/Rule header */}
			<div class="flex flex-col gap-2">
				<div class="flex items-center gap-2">
					<Show
						when={props.rule}
						fallback={<FileText class="size-5 text-primary shrink-0" />}
					>
						<ListChecks class="size-5 text-primary shrink-0" />
					</Show>
					<span class="text-[10px] font-mono font-medium uppercase tracking-wider px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
						{subject().keyword}
					</span>
				</div>
				<h2 class="text-2xl font-bold tracking-tight">{subject().name}</h2>

				<Show when={subject().description}>
					{(description) => (
						<div class="text-sm text-muted-foreground">
							<MarkdownContent content={description().trim()} />
						</div>
					)}
				</Show>

				<Show when={tags().length > 0}>
					<div class="flex flex-wrap gap-1.5 mt-1">
						<For each={tags()}>{(tag) => <TagBadge tag={tag} />}</For>
					</div>
				</Show>
			</div>

			<Separator />

			{/* Background */}
			<Show when={background()}>
				{(background) => (
					<div class="flex flex-col gap-3">
						<div class="flex items-center gap-2 text-sm font-semibold">
							<BookOpen class="size-4 text-muted-foreground" />
							Background
						</div>
						<div class="rounded-lg border bg-muted/40 px-4 py-3">
							<StepList steps={background().steps} />
						</div>
					</div>
				)}
			</Show>

			{/* Rules list (feature with rules, no rule selected) */}
			<Show when={hasRules()}>
				<div class="flex flex-col gap-3">
					<div class="flex items-center gap-2 text-sm font-semibold">
						<ListChecks class="size-4 text-muted-foreground" />
						Rules
					</div>
					<div class="flex flex-col gap-2">
						<For each={props.feature.rules}>
							{(r, ruleIdx) => {
								const ruleScenarioCount = r.scenarios?.length ?? 0;
								const ruleUrl = createMemo(() => getRuleUrl(ruleIdx()));

								return (
									<Link
										to={ruleUrl() ?? "/"}
										class="flex items-center gap-3 rounded-lg border bg-card px-4 py-3 text-left hover:bg-accent hover:text-accent-foreground transition-colors"
									>
										<ListChecks class="size-4 text-muted-foreground shrink-0" />
										<span class="text-sm font-medium flex-1">
											{r.name || r.keyword}
										</span>
										<Show when={ruleScenarioCount > 0}>
											<Badge variant="secondary" class="text-xs shrink-0">
												{ruleScenarioCount} scenario
												{ruleScenarioCount !== 1 ? "s" : ""}
											</Badge>
										</Show>
									</Link>
								);
							}}
						</For>
					</div>
				</div>
			</Show>

			{/* Scenarios (shown when rule selected, or when feature has root-level scenarios) */}
			<Show when={!hasRules() || scenarios().length > 0}>
				{/* Scenarios count */}
				<div class="flex items-center gap-2 text-muted-foreground">
					<Layers class="size-3.5" />
					<span class="text-xs font-medium uppercase tracking-wider">
						{scenarios().length} scenario{scenarios().length !== 1 ? "s" : ""}
					</span>
				</div>

				<Show when={scenarios().length === 0}>
					<div class="flex flex-col items-center gap-2 py-12 text-muted-foreground">
						<AlertCircle class="size-8 opacity-40" />
						<p class="text-sm">No scenarios defined in this section.</p>
					</div>
				</Show>

				<Show when={scenarios().length > 0}>
					<div class="flex flex-col gap-4">
						<For each={scenarios()}>
							{(scenario, scenarioIndex) => {
								const isOutline = isScenarioOutline(scenario);
								const selectedKey = createMemo(
									() => selectedExampleRows()[scenarioIndex()] ?? null,
								);
								const improvement = createMemo(() =>
									isOutline
										? undefined
										: allImprovements().find(
												(i) => i.scenarioId === scenario.id,
											),
								);
								const exampleVars = createMemo(() =>
									isOutline && scenario.examples
										? resolveExampleVars(scenario.examples, selectedKey())
										: null,
								);

								return (
									<div class="rounded-lg border bg-card p-4 flex flex-col gap-3">
										{/* Scenario header */}
										<div class="flex items-start gap-2">
											<span
												class={cn(
													"text-[10px] font-mono font-semibold uppercase tracking-wider shrink-0 rounded px-1.5 py-0.5 mt-0.5",
													isOutline
														? "bg-muted text-muted-foreground"
														: "bg-primary/10 text-primary",
												)}
											>
												{scenario.keyword}
											</span>
											<span class="text-sm font-semibold leading-snug flex-1">
												<StepTextWithVars
													text={scenario.name}
													vars={exampleVars()}
												/>
											</span>
											<Show when={(scenario.tags ?? []).length > 0}>
												<div class="flex flex-wrap gap-1 ml-auto">
													<For each={scenario.tags}>
														{(tag) => <TagBadge tag={tag} small />}
													</For>
												</div>
											</Show>
										</div>

										{/* Scenario description */}
										<Show when={improvement()}>
											{(improvement) => (
												<div class="rounded-md border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs dark:border-amber-900/70 dark:bg-amber-950/20">
													<div class="flex items-start gap-2">
														<TriangleAlert class="mt-0.5 size-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
														<div class="space-y-1 min-w-0">
															<p class="font-semibold text-amber-900 dark:text-amber-200">
																Scenario outline improvement
															</p>
															<Show
																when={improvement().outlineId !== undefined}
															>
																<p class="text-amber-800/90 dark:text-amber-300/90">
																	Can be merged into an existing Scenario
																	Outline in this section.
																</p>
															</Show>
															<Show
																when={improvement().outlineId === undefined}
															>
																<p class="text-amber-800/90 dark:text-amber-300/90">
																	Can be grouped with similar scenarios into a
																	Scenario Outline.
																</p>
															</Show>
														</div>
													</div>
												</div>
											)}
										</Show>

										{/* Scenario description */}
										<Show when={scenario.description}>
											{(description) => (
												<div class="text-xs text-muted-foreground pl-2 border-l-2 border-muted">
													<MarkdownContent content={description().trim()} />
												</div>
											)}
										</Show>

										{/* Scenario steps */}
										<Show when={(scenario.steps?.length ?? 0) > 0}>
											<div class="rounded-md bg-muted/40 px-4 py-3">
												<StepList steps={scenario.steps} vars={exampleVars()} />
											</div>
										</Show>

										{/* Examples (Scenario Outline) */}
										<Show when={(scenario.examples?.length ?? 0) > 0}>
											<div class="flex flex-col gap-2 mt-1">
												<For each={scenario.examples}>
													{(ex, examplesIndex) => {
														// Build a running row offset so "#" ids are
														// sequential across multiple Examples blocks.
														const priorRowCount = createMemo(
															() =>
																scenario.examples
																	?.slice(0, examplesIndex())
																	.reduce(
																		(acc, e) => acc + e.table.rows.length,
																		0,
																	) ?? 0,
														);

														return (
															<div class="flex flex-col gap-1">
																<span class="text-xs font-mono text-muted-foreground uppercase tracking-widest">
																	{ex.keyword}
																	{ex.name ? `: ${ex.name}` : ""}
																</span>
																<Show when={(ex.tags ?? []).length > 0}>
																	<div class="flex flex-wrap gap-1">
																		<For each={ex.tags}>
																			{(tag) => <TagBadge tag={tag} small />}
																		</For>
																	</div>
																</Show>
																<div class="overflow-x-auto rounded-md border text-xs">
																	<Table>
																		<TableHeader>
																			<TableRow>
																				{/* # column */}
																				<TableHead class="h-7 w-8 px-3 font-mono text-[11px] font-bold text-center">
																					#
																				</TableHead>
																				{/* Preview toggle column */}
																				<TableHead class="h-7 px-3 font-mono text-[11px] font-bold">
																					Preview
																				</TableHead>
																				{/* Data columns */}
																				<For each={ex.table.header}>
																					{(col) => (
																						<TableHead class="h-7 px-3 font-mono text-[11px] font-bold">
																							{col}
																						</TableHead>
																					)}
																				</For>
																			</TableRow>
																		</TableHeader>
																		<TableBody>
																			<For each={ex.table.rows}>
																				{(row, rowIndex) => {
																					const key = createMemo<ExampleRowKey>(
																						() =>
																							`${examplesIndex()}-${rowIndex()}`,
																					);
																					const isSelected = createMemo(
																						() => selectedKey() === key(),
																					);

																					return (
																						<TableRow
																							data-selected={isSelected()}
																							class="data-[selected=true]:bg-violet-50 dark:data-[selected=true]:bg-violet-950/30"
																						>
																							{/* # id */}
																							<TableCell class="py-1.5 px-3 font-mono text-[11px] text-center text-muted-foreground">
																								{priorRowCount() +
																									rowIndex() +
																									1}
																							</TableCell>
																							{/* Preview toggle */}
																							<TableCell class="py-1 px-3">
																								<div class="overflow-hidden py-0.5 px-3">
																									<Switch
																										checked={isSelected()}
																										onChange={() =>
																											toggleExampleRow(
																												scenarioIndex(),
																												examplesIndex(),
																												rowIndex(),
																											)
																										}
																									>
																										<SwitchControl aria-label="Preview this example row">
																											<SwitchThumb />
																										</SwitchControl>
																									</Switch>
																								</div>
																							</TableCell>
																							{/* Data cells */}
																							<For each={row}>
																								{(cell) => (
																									<TableCell class="py-1.5 px-3 font-mono text-[11px]">
																										<TableCellValue
																											value={cell}
																										/>
																									</TableCell>
																								)}
																							</For>
																						</TableRow>
																					);
																				}}
																			</For>
																		</TableBody>
																	</Table>
																</div>
															</div>
														);
													}}
												</For>
											</div>
										</Show>
									</div>
								);
							}}
						</For>
					</div>
				</Show>
			</Show>
		</div>
	);
};
