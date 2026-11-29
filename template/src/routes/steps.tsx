import { createFileRoute } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { BookOpen, Search } from "lucide-solid";
import { createMemo, createSignal, For, Match, Show, Switch } from "solid-js";
import { uniqueStepsAtom } from "@/atoms/state";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	PRIMARY_STEP_TYPES,
	STEP_TYPE_COLORS,
	STEP_TYPE_ORDER,
} from "@/constants/steps";
import { cn } from "@/lib/utils";
import type { StepType } from "@/schemas/data";

const StepsPage = () => {
	const uniqueSteps = useSelector(uniqueStepsAtom);

	const [activeTypes, setActiveTypes] = createSignal<Set<StepType>>(
		new Set(PRIMARY_STEP_TYPES),
	);
	const [search, setSearch] = createSignal("");

	const toggleType = (type: StepType) => {
		setActiveTypes((prev) => {
			const next = new Set(prev);
			if (next.has(type)) {
				next.delete(type);
			} else {
				next.add(type);
			}
			return next;
		});
	};

	const normalizedSearch = createMemo(() => search().trim().toLowerCase());

	const filteredSteps = createMemo(() =>
		uniqueSteps()
			.filter((group) => {
				if (!activeTypes().has(group.type)) {
					return false;
				}

				if (normalizedSearch()) {
					// Match against pattern or any of the original step texts
					const inPattern = group.pattern
						.toLowerCase()
						.includes(normalizedSearch());
					const inMatches = group.matches.some((s) =>
						s.text.toLowerCase().includes(normalizedSearch()),
					);
					if (!inPattern && !inMatches) {
						return false;
					}
				}

				return true;
			})
			.toSorted((a, b) => STEP_TYPE_ORDER[a.type] - STEP_TYPE_ORDER[b.type]),
	);

	const isFiltered = createMemo(
		() =>
			filteredSteps().length !== uniqueSteps().length ||
			activeTypes().size !== PRIMARY_STEP_TYPES.length ||
			normalizedSearch() !== "",
	);

	return (
		<div class="page-frame flex flex-col gap-6">
			<Breadcrumb items={[{ label: "Step Definitions" }]} />

			{/* Header */}
			<div class="flex items-center gap-3">
				<div class="size-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 text-primary">
					<BookOpen class="size-5" />
				</div>
				<div>
					<h1 class="text-xl font-semibold">Step Definitions</h1>
					<p class="text-sm text-muted-foreground">
						{isFiltered()
							? `${filteredSteps().length} of ${uniqueSteps().length} step${uniqueSteps().length !== 1 ? "s" : ""} shown`
							: `${uniqueSteps().length} unique step${uniqueSteps().length !== 1 ? "s" : ""} across all features`}
					</p>
				</div>
			</div>

			{/* Controls: toggle filters + search */}
			<div class="flex flex-wrap items-center gap-2 mb-4">
				<div class="flex items-center gap-1">
					<For each={PRIMARY_STEP_TYPES}>
						{(type) => {
							const active = () => activeTypes().has(type);
							const colors = STEP_TYPE_COLORS[type];
							return (
								<Button
									variant="outline"
									size="sm"
									aria-pressed={active()}
									onClick={() => toggleType(type)}
									class={cn(
										"font-mono text-xs h-8 px-3 border transition-opacity",
										!active() && "opacity-40",
									)}
									style={
										active()
											? {
													"background-color": colors.dimBg,
													"border-color": colors.border,
													color: colors.border,
												}
											: undefined
									}
								>
									{type}
								</Button>
							);
						}}
					</For>
				</div>

				<div class="relative flex-1 min-w-48">
					<Search class="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
					<Input
						type="search"
						placeholder="Filter steps…"
						value={search()}
						onInput={(e) => setSearch(e.currentTarget.value)}
						class="h-8 pl-8 text-sm font-mono"
					/>
				</div>
			</div>

			{/* Step list */}
			<Switch>
				<Match when={uniqueSteps().length === 0}>
					<p class="text-muted-foreground text-sm">No steps found.</p>
				</Match>
				<Match when={filteredSteps().length === 0}>
					<p class="text-muted-foreground text-sm">
						No steps match the current filters.
					</p>
				</Match>
				<Match when={true}>
					<ul class="flex flex-col gap-2">
						<For each={filteredSteps()}>
							{(group) => {
								const colors = STEP_TYPE_COLORS[group.type];
								return (
									<li
										class="flex items-baseline gap-3 rounded-md border px-4 py-2.5 text-sm bg-card"
										style={{
											"border-left-color": colors.border,
											"border-left-width": "3px",
										}}
									>
										<span
											class="shrink-0 font-mono text-xs font-semibold rounded-sm px-1.5 py-0.5"
											style={{
												"background-color": colors.bg,
												color: colors.text,
											}}
										>
											{group.type}
										</span>
										<span class="font-mono text-sm text-foreground flex-1">
											{group.matches.length > 1
												? group.pattern
												: group.matches[0].text}
										</span>
										<Show when={group.matches.length > 1}>
											<span class="shrink-0 text-xs text-muted-foreground tabular-nums">
												{group.matches.length} variants
											</span>
										</Show>
									</li>
								);
							}}
						</For>
					</ul>
				</Match>
			</Switch>
		</div>
	);
};

export const Route = createFileRoute("/steps")({
	component: StepsPage,
});
