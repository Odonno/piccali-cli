import { Link } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { ChevronDown, ChevronUp, FileText } from "@lucide/solid";
import { For, Show, type Component } from "solid-js";
import { cn } from "@/lib/utils";
import { foldersAtom } from "@/atoms/state";
import { STEP_TYPE_COLORS } from "@/constants/steps";
import { buildFeatureUrl, buildRuleUrl } from "@/functions/feature";
import { splitPattern } from "@/functions/steps";
import type { StepGroup } from "@/types/steps";

type StepDefinitionCardProps = {
	group: StepGroup;
	/** Step texts listed as "Matched values": the group's variants, or only its `And`/`But`-written ones. */
	values: string[];
	expanded: boolean;
	onToggle: () => void;
};

const LABEL_CLASS =
	"font-mono text-[11px] font-bold tracking-[0.5px] text-muted-foreground uppercase";

/**
 * One step definition: keyword badge, pattern with parameter chips, usage and
 * variant counts; expands to the features using it and example values.
 */
export const StepDefinitionCard: Component<StepDefinitionCardProps> = (
	props,
) => {
	const folders = useSelector(foldersAtom);
	const colors = () => STEP_TYPE_COLORS[props.group.type];

	/** Text and parameter parts of the headline; a lone variant shows its raw text, not the pattern. */
	const parts = () =>
		props.group.matches.length > 1
			? splitPattern(props.group.pattern)
			: [{ text: props.group.matches[0].text, param: false }];

	/** One chip per feature, linked to its first usage (rule page and scenario when known). */
	const usedIn = () => {
		const seen = new Set<string>();
		const links: { name: string; href: string; scenario?: number }[] = [];
		for (const usage of props.group.usages) {
			if (seen.has(usage.feature.id)) {
				continue;
			}
			seen.add(usage.feature.id);
			links.push({
				name: usage.feature.name,
				href: usage.rule
					? buildRuleUrl(folders(), usage.path, usage.feature, usage.rule)
					: buildFeatureUrl(folders(), usage.path),
				scenario: usage.scenarioIndex,
			});
		}
		return links;
	};

	return (
		<li
			class={cn(
				"flex flex-col rounded-md border bg-card",
				props.expanded && "border-ring/50",
			)}
		>
			<button
				type="button"
				aria-expanded={props.expanded ? "true" : "false"}
				onClick={props.onToggle}
				class="flex w-full cursor-pointer items-center gap-3.5 p-4 text-left"
			>
				<span
					class="shrink-0 rounded-sm px-2.5 py-1 font-mono text-xs font-bold"
					style={{ "background-color": colors().dimBg, color: colors().border }}
				>
					{props.group.type}
				</span>
				<span class="flex min-w-0 flex-1 flex-wrap items-center gap-y-1 font-mono text-[13px]">
					<For each={parts()}>
						{(part) => (
							<Show when={part.param} fallback={part.text}>
								<span class="rounded-sm border border-border/80 bg-muted/60 px-1.5 py-0.5 font-semibold">
									{part.text}
								</span>
							</Show>
						)}
					</For>
				</span>
				<span class="flex shrink-0 items-center gap-1 font-mono text-xs text-muted-foreground tabular-nums">
					<FileText class="size-3" />
					{props.group.usages.length}
				</span>
				<Show when={props.group.matches.length > 1}>
					<span class="shrink-0 rounded-sm border px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
						{props.group.matches.length} variants
					</span>
				</Show>
				<Show
					when={props.expanded}
					fallback={
						<ChevronDown class="size-[15px] shrink-0 text-muted-foreground" />
					}
				>
					<ChevronUp class="size-[15px] shrink-0 text-muted-foreground" />
				</Show>
			</button>

			<Show when={props.expanded}>
				<div class="flex flex-col gap-3.5 border-t p-4">
					<div class="flex flex-col gap-2">
						<span class={LABEL_CLASS}>Used in</span>
						<div class="flex flex-wrap gap-2">
							<For each={usedIn()}>
								{(item) => (
									<Link
										to={item.href}
										search={item.scenario ? { scenario: item.scenario } : {}}
										class="flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-ring/50 hover:text-foreground"
									>
										<FileText class="size-3 text-primary" />
										{item.name}
									</Link>
								)}
							</For>
						</div>
					</div>

					<Show
						when={props.values.length > 1 || props.group.matches.length > 1}
					>
						<div class="flex flex-col gap-2">
							<span class={LABEL_CLASS}>Matched values</span>
							<div class="flex flex-col gap-2">
								<For each={props.values}>
									{(text) => (
										<span class="w-fit bg-muted px-3 py-2 font-mono text-xs">
											{text}
										</span>
									)}
								</For>
							</div>
						</div>
					</Show>
				</div>
			</Show>
		</li>
	);
};
