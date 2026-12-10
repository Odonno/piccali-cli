import { Link } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { ListChecks } from "@lucide/solid";
import { type Component, createMemo, For, Show } from "solid-js";
import { foldersAtom } from "@/atoms/state";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { buildRuleUrl } from "@/functions/feature";
import type { Feature } from "@/schemas/data";
import type { FeaturePath } from "@/types/navigation";

/** The rules of a feature, each linking to its page; shown when no rule is selected. */
export const RulesList: Component<{ feature: Feature; path: FeaturePath }> = (
	props,
) => {
	const folders = useSelector(foldersAtom);

	return (
		<section class="flex flex-col gap-3">
			<SectionHeader icon={ListChecks} label="Rules" />
			<div class="flex flex-col gap-2">
				<For each={props.feature.rules}>
					{(r, ruleIdx) => {
						const ruleScenarioCount = r.scenarios?.length ?? 0;
						const ruleUrl = createMemo(() => {
							const rule = props.feature.rules?.[ruleIdx()];
							return rule
								? buildRuleUrl(folders(), props.path, props.feature, rule)
								: "/";
						});

						return (
							<Link
								to={ruleUrl()}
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
	);
};
