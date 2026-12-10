import { Search } from "@lucide/solid";
import { createEffect, createMemo, For, Match, Show, Switch } from "solid-js";
import { KindIcon } from "@/components/search/KindIcon";
import { KIND_LABEL, ResultRow } from "@/components/search/ResultRow";
import type { SearchResult, SearchResultKind } from "@/types/search";

type SearchDropdownProps = {
	query: string;
	results: SearchResult[];
	activeIndex: number;
	onActivate: (index: number) => void;
	onSelect: (result: SearchResult) => void;
};

const KINDS: SearchResultKind[] = [
	"feature",
	"rule",
	"scenario",
	"step",
	"tag",
];

export const SearchDropdown = (props: SearchDropdownProps) => {
	let activeRef: HTMLDivElement | undefined;

	// Scroll active item into view
	createEffect(
		() => props.activeIndex,
		() => activeRef?.scrollIntoView({ block: "nearest" }),
	);

	// Group results by kind for section headers
	const groups = createMemo(() => {
		const list: Array<{
			kind: SearchResultKind;
			items: Array<{ result: SearchResult; globalIndex: number }>;
		}> = [];
		for (const kind of KINDS) {
			const items = props.results
				.map((result, globalIndex) => ({ result, globalIndex }))
				.filter(({ result }) => result.kind === kind);
			if (items.length > 0) {
				list.push({ kind, items });
			}
		}
		return list;
	});

	return (
		<Switch>
			<Match when={!props.query.trim()}>
				<div class="px-4 py-8 flex flex-col items-center gap-2 text-center">
					<Search class="size-6 text-muted-foreground/40" />
					<p class="text-sm text-muted-foreground">
						Search features, scenarios, steps and tags
					</p>
				</div>
			</Match>
			<Match when={props.results.length === 0}>
				<div class="px-4 py-8 flex flex-col items-center gap-2 text-center">
					<Search class="size-6 text-muted-foreground/40" />
					<p class="text-sm text-muted-foreground">
						No results for{" "}
						<span class="font-medium text-foreground">"{props.query}"</span>
					</p>
				</div>
			</Match>
			<Match when={true}>
				<div role="listbox" class="py-1">
					<For keyed={false} each={groups()}>
						{(group) => (
							<div>
								{/* Section header */}
								<div class="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 select-none">
									<KindIcon kind={group().kind} />
									{KIND_LABEL[group().kind]}s
								</div>

								<For keyed={false} each={group().items}>
									{(item) => (
										<div
											ref={(el) => {
												if (item().globalIndex === props.activeIndex) {
													activeRef = el;
												}
											}}
										>
											<ResultRow
												result={item().result}
												query={props.query}
												isActive={item().globalIndex === props.activeIndex}
												onMouseEnter={() =>
													props.onActivate(item().globalIndex)
												}
												onClick={() => props.onSelect(item().result)}
											/>
										</div>
									)}
								</For>
							</div>
						)}
					</For>

					<Show when={props.results.length >= 50}>
						<p class="px-3 py-2 text-[11px] text-muted-foreground border-t mt-1">
							Showing first 50 results — refine your query for more precision
						</p>
					</Show>
				</div>
			</Match>
		</Switch>
	);
};
