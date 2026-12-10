import { BookOpen, Search } from "@lucide/solid";
import { createFileRoute } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import {
	type Component,
	createMemo,
	createSignal,
	For,
	Match,
	Show,
	Switch,
} from "solid-js";
import { uniqueStepsAtom } from "@/atoms/state";
import { StepDefinitionCard } from "@/components/cucumber/StepDefinitionCard";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { SectionLabel } from "@/components/shared/SectionLabel";
import { Input } from "@/components/ui/input";
import {
	PRIMARY_STEP_TYPES,
	STEP_FILTERS,
	STEP_TYPE_COLORS,
	type StepFilter,
} from "@/constants/steps";
import {
	continuationTexts,
	filterStepGroups,
	type StepGroupFilter,
} from "@/functions/steps";
import { cn } from "@/lib/utils";
import type { StepType } from "@/schemas/data";
import type { StepGroup } from "@/types/steps";

const groupTexts = (group: StepGroup): string[] =>
	group.matches.map((match) => match.text);
const byPattern = (a: StepGroup, b: StepGroup) =>
	a.pattern.localeCompare(b.pattern);

type Section = {
	key: StepFilter;
	label: string;
	groups: StepGroup[];
	/** Step texts a card lists as "Matched values". */
	values: (group: StepGroup) => string[];
};

type FilterPillProps = {
	label: string;
	count?: number;
	active: boolean;
	/** Type colors of an active pill; omit for the neutral "All" highlight. */
	colors?: { border: string; dimBg: string };
	onClick: () => void;
};

const FilterPill: Component<FilterPillProps> = (props) => (
	<button
		type="button"
		aria-pressed={props.active ? "true" : "false"}
		onClick={props.onClick}
		class={cn(
			"h-8 rounded-md border px-3.5 font-mono text-[13px] font-bold transition-opacity",
			!props.active && "opacity-40",
		)}
		style={
			props.active
				? props.colors
					? {
							"background-color": props.colors.dimBg,
							"border-color": props.colors.border,
							color: props.colors.border,
						}
					: { "background-color": "var(--muted)" }
				: undefined
		}
	>
		{props.label}
		<Show when={props.count !== undefined}>
			<span class="ml-1.5 text-[11px] font-normal">{props.count}</span>
		</Show>
	</button>
);

const StepsPage = () => {
	const uniqueSteps = useSelector(uniqueStepsAtom);

	const [activeTypes, setActiveTypes] = createSignal<Set<StepType>>(
		new Set(PRIMARY_STEP_TYPES),
	);
	const [continuationOnly, setContinuationOnly] = createSignal(false);
	const [search, setSearch] = createSignal("");
	const [expandedIds, setExpandedIds] = createSignal<Set<string>>(new Set());

	const filter = createMemo<StepGroupFilter>(() => ({
		types: activeTypes(),
		continuationOnly: continuationOnly(),
		search: search().trim().toLowerCase(),
	}));
	const visibleSteps = createMemo(() =>
		filterStepGroups(uniqueSteps(), filter()),
	);
	const allActive = createMemo(
		() =>
			activeTypes().size === PRIMARY_STEP_TYPES.length && !continuationOnly(),
	);

	/** Live count of a pill: what it would show under the current search and the other filters. */
	const countFor = (key: StepFilter) =>
		key === "And"
			? filterStepGroups(uniqueSteps(), {
					...filter(),
					continuationOnly: true,
				}).length
			: filterStepGroups(uniqueSteps(), {
					...filter(),
					types: new Set([key]),
				}).length;

	const toggleType = (type: StepType) =>
		setActiveTypes((prev) => {
			const next = new Set(prev);
			if (next.has(type)) {
				next.delete(type);
			} else {
				next.add(type);
			}
			return next;
		});

	const toggleExpanded = (id: string) =>
		setExpandedIds((prev) => {
			const next = new Set(prev);
			if (next.has(id)) {
				next.delete(id);
			} else {
				next.add(id);
			}
			return next;
		});

	/** And on → every visible group under one AND STEPS section; otherwise one section per type. */
	const sections = createMemo<Section[]>(() => {
		if (continuationOnly()) {
			const groups = visibleSteps().toSorted(byPattern);
			return groups.length
				? [
						{
							key: "And",
							label: "And steps",
							groups,
							values: continuationTexts,
						},
					]
				: [];
		}
		return PRIMARY_STEP_TYPES.flatMap((type) => {
			const groups = visibleSteps()
				.filter((group) => group.type === type)
				.toSorted(byPattern);
			return groups.length
				? [{ key: type, label: `${type} steps`, groups, values: groupTexts }]
				: [];
		});
	});

	const subtitle = () => {
		const total = uniqueSteps().length;
		const shown = visibleSteps().length;
		return shown === total
			? `${total} unique step${total !== 1 ? "s" : ""} across all features`
			: `${shown} of ${total} steps shown`;
	};

	return (
		<div class="page-frame flex flex-col gap-6">
			<Breadcrumb items={[{ label: "Step Definitions" }]} />

			<div class="flex items-center gap-3.5">
				<span class="flex size-11 shrink-0 items-center justify-center bg-primary/10">
					<BookOpen class="size-[22px] text-primary" />
				</span>
				<div class="flex flex-col gap-0.5">
					<h1 class="text-[26px] leading-tight font-bold tracking-tight">
						Step Definitions
					</h1>
					<p class="text-sm text-muted-foreground">{subtitle()}</p>
				</div>
			</div>

			<div class="flex flex-wrap items-center gap-2.5">
				<div class="flex flex-wrap items-center gap-2">
					<FilterPill
						label="All"
						active={allActive()}
						onClick={() => {
							setActiveTypes(new Set(PRIMARY_STEP_TYPES));
							setContinuationOnly(false);
						}}
					/>
					<For each={STEP_FILTERS}>
						{(key) => (
							<FilterPill
								label={key}
								count={countFor(key)}
								colors={STEP_TYPE_COLORS[key]}
								active={
									key === "And" ? continuationOnly() : activeTypes().has(key)
								}
								onClick={() => {
									if (key === "And") {
										setContinuationOnly((on) => !on);
									} else {
										toggleType(key);
									}
								}}
							/>
						)}
					</For>
				</div>

				<div class="relative min-w-48 flex-1">
					<Search class="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground pointer-events-none" />
					<Input
						type="search"
						placeholder="Filter by pattern, value, or feature file…"
						value={search()}
						onInput={(e) => setSearch(e.currentTarget.value)}
						class="h-8 pl-8 font-mono text-sm"
					/>
				</div>
			</div>

			<Switch>
				<Match when={uniqueSteps().length === 0}>
					<p class="text-sm text-muted-foreground">No steps found.</p>
				</Match>
				<Match when={sections().length === 0}>
					<p class="text-sm text-muted-foreground">
						No steps match the current filters.
					</p>
				</Match>
				<Match when={true}>
					<For each={sections()}>
						{(section) => (
							<section class="flex flex-col gap-2.5">
								<SectionLabel
									dot={STEP_TYPE_COLORS[section.key].border}
									count={section.groups.length}
								>
									{section.label}
								</SectionLabel>
								<ul class="flex flex-col gap-2.5">
									<For each={section.groups}>
										{(group) => (
											<StepDefinitionCard
												group={group}
												values={section.values(group)}
												expanded={expandedIds().has(group.id)}
												onToggle={() => toggleExpanded(group.id)}
											/>
										)}
									</For>
								</ul>
							</section>
						)}
					</For>
				</Match>
			</Switch>
		</div>
	);
};

export const Route = createFileRoute("/steps")({
	component: StepsPage,
});
