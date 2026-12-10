import { Show } from "solid-js";
import { SearchDropdown } from "@/components/search/SearchDropdown";
import { cn } from "@/lib/utils";
import type { SearchResult } from "@/types/search";

type Props = {
	open: boolean;
	query: string;
	results: SearchResult[];
	activeIndex: number;
	onActivate: (index: number) => void;
	onSelect: (result: SearchResult) => void;
};

export const SearchResultsPanel = (props: Props) => (
	<Show when={props.open}>
		<div
			id="search-results-listbox"
			class={cn(
				"absolute top-full left-0 right-0 mt-1.5 z-50",
				"bg-popover text-popover-foreground rounded-md border shadow-lg",
				"max-h-105 overflow-y-auto",
				"animate-in fade-in-0 slide-in-from-top-1 duration-100",
			)}
		>
			<SearchDropdown
				query={props.query}
				results={props.results}
				activeIndex={props.activeIndex}
				onActivate={props.onActivate}
				onSelect={props.onSelect}
			/>
		</div>
	</Show>
);
