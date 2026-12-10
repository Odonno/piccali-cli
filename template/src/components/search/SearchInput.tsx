import { Search, X } from "@lucide/solid";
import { Show } from "solid-js";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

type Props = {
	query: string;
	isOpen: boolean;
	resultsCount: number;
	activeIndex: number;
	onInput: (value: string) => void;
	onFocus: () => void;
	onKeyDown: (
		e: KeyboardEvent & { currentTarget: HTMLInputElement; target: Element },
	) => void;
	onClear: () => void;
	setInputRef: (input: HTMLInputElement | undefined) => void;
};

export const SearchInput = (props: Props) => (
	<div
		class={cn(
			"flex items-center gap-2.5 rounded-none border bg-card px-3.5 h-9",
			"transition-shadow duration-150",
			props.isOpen
				? "ring-2 ring-ring ring-offset-1 border-ring/50"
				: "hover:border-border/80",
		)}
	>
		<Search class="size-3.5 text-muted-foreground/60 shrink-0" />
		<input
			ref={(input) => props.setInputRef(input)}
			type="text"
			role="combobox"
			aria-expanded={props.isOpen ? "true" : "false"}
			aria-controls="search-results-listbox"
			aria-autocomplete="list"
			aria-activedescendant={
				props.isOpen &&
				props.activeIndex >= 0 &&
				props.activeIndex < props.resultsCount
					? `search-result-${props.activeIndex}`
					: undefined
			}
			placeholder="Search features, scenarios, steps..."
			value={props.query}
			onInput={(e) => props.onInput(e.currentTarget.value)}
			onFocus={props.onFocus}
			onKeyDown={props.onKeyDown}
			class="flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/60 min-w-0"
		/>
		<Show
			when={props.query}
			fallback={
				<KbdGroup class="hidden select-none sm:inline-flex">
					<Kbd>⌘ K</Kbd>
				</KbdGroup>
			}
		>
			<button
				type="button"
				onClick={props.onClear}
				class="text-muted-foreground/50 hover:text-muted-foreground transition-colors"
				aria-label="Clear search"
			>
				<X class="size-3.5" />
			</button>
		</Show>
	</div>
);
