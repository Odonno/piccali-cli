import { createHotkey } from "@tanstack/solid-hotkeys";
import { useNavigate, useRouterState } from "@tanstack/solid-router";
import { useAtom, useSelector } from "@tanstack/solid-store";
import { Search, X } from "lucide-solid";
import {
	type Component,
	createEffect,
	createMemo,
	onCleanup,
	Show,
} from "solid-js";
import {
	searchActiveIndexAtom,
	searchIsOpenAtom,
	searchQueryAtom,
} from "@/atoms/search";
import { foldersAtom } from "@/atoms/state";
import { SearchDropdown } from "@/components/SearchDropdown";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import {
	buildFeatureUrl,
	buildRuleUrl,
	resolveFeature,
} from "@/functions/feature";
import { searchData } from "@/functions/search";
import { cn } from "@/lib/utils";
import type { SelectedFeature } from "@/types/navigation";
import type { SearchResult } from "@/types/search";

export const SearchBar: Component = () => {
	const [query, setQuery] = useAtom(searchQueryAtom);
	const [isOpen, setIsOpen] = useAtom(searchIsOpenAtom);
	const [activeIndex, setActiveIndex] = useAtom(searchActiveIndexAtom);

	const folders = useSelector(foldersAtom);

	const navigate = useNavigate();
	// In report mode, search lands on the report's copy of the feature pages.
	const location = useRouterState({ select: (s) => s.location.pathname });
	const base = () =>
		location().startsWith("/report") ? "/report/features" : "/features";

	let inputRef: HTMLInputElement | undefined;
	let containerRef: HTMLDivElement | undefined;

	const results = createMemo(() => searchData(folders(), query()));

	// Close on outside click
	createEffect(() => {
		const handlePointerDown = (e: PointerEvent) => {
			if (containerRef && !containerRef.contains(e.target as Node)) {
				setIsOpen(false);
			}
		};
		document.addEventListener("pointerdown", handlePointerDown);
		onCleanup(() =>
			document.removeEventListener("pointerdown", handlePointerDown),
		);
	});

	createHotkey(
		"Mod+K",
		() => {
			inputRef?.focus();
			inputRef?.select();
			setIsOpen(true);
		},
		{ preventDefault: true },
	);

	const handleSelectResult = (selection: SelectedFeature) => {
		const feature = resolveFeature(
			folders(),
			selection.path.folderPath,
			selection.path.featureIndex,
		);
		if (!feature) {
			return;
		}

		if (selection.type === "rule") {
			const rule = feature.rules?.[selection.ruleIndex];
			if (rule) {
				navigate({
					to: buildRuleUrl(folders(), selection.path, feature, rule, base()),
				});
				return;
			}
		}

		navigate({ to: buildFeatureUrl(folders(), selection.path, base()) });
	};

	const handleSelect = (result: SearchResult) => {
		handleSelectResult(result.selection);
		setIsOpen(false);
		setQuery("");
		inputRef?.blur();
	};

	const handleKeyDown = (
		e: KeyboardEvent & { currentTarget: HTMLInputElement; target: Element },
	) => {
		if (!isOpen()) {
			return;
		}

		switch (e.key) {
			case "ArrowDown":
				e.preventDefault();
				setActiveIndex((i) => Math.min(i + 1, results().length - 1));
				break;
			case "ArrowUp":
				e.preventDefault();
				setActiveIndex((i) => Math.max(i - 1, 0));
				break;
			case "Enter": {
				e.preventDefault();
				const result = results()[activeIndex()];
				if (result) {
					handleSelect(result);
				}
				break;
			}
			case "Escape":
				e.preventDefault();
				setIsOpen(false);
				inputRef?.blur();
				break;
		}
	};

	const handleClear = () => {
		setQuery("");
		inputRef?.focus();
		setIsOpen(true);
	};

	return (
		<div ref={containerRef} class="relative min-w-0 flex-1">
			{/* Input */}
			<div
				class={cn(
					"flex items-center gap-2.5 rounded-none border bg-card px-3.5 h-9",
					"transition-shadow duration-150",
					isOpen()
						? "ring-2 ring-ring ring-offset-1 border-ring/50"
						: "hover:border-border/80",
				)}
			>
				<Search class="size-3.5 text-muted-foreground/60 shrink-0" />
				<input
					ref={inputRef}
					type="text"
					role="combobox"
					aria-expanded={isOpen()}
					aria-controls="search-results-listbox"
					aria-autocomplete="list"
					aria-activedescendant={
						isOpen() && results()[activeIndex()]
							? `search-result-${activeIndex()}`
							: undefined
					}
					placeholder="Search features, scenarios, steps..."
					value={query()}
					onInput={(e) => {
						setQuery(e.currentTarget.value);
						setActiveIndex(0);
						setIsOpen(true);
					}}
					onFocus={() => setIsOpen(true)}
					onKeyDown={handleKeyDown}
					class="flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/60 min-w-0"
				/>
				<Show
					when={query()}
					fallback={
						<KbdGroup class="hidden select-none sm:inline-flex">
							<Kbd>⌘ K</Kbd>
						</KbdGroup>
					}
				>
					<button
						type="button"
						onClick={handleClear}
						class="text-muted-foreground/50 hover:text-muted-foreground transition-colors"
						aria-label="Clear search"
					>
						<X class="size-3.5" />
					</button>
				</Show>
			</div>

			{/* Results dropdown */}
			<Show when={isOpen()}>
				<div
					id="search-results-listbox"
					class={cn(
						"absolute top-full left-0 right-0 mt-1.5 z-50",
						"bg-popover text-popover-foreground rounded-md border shadow-lg",
						"max-h-105 overflow-y-auto",
						// Subtle entry animation
						"animate-in fade-in-0 slide-in-from-top-1 duration-100",
					)}
				>
					<SearchDropdown
						query={query()}
						results={results()}
						activeIndex={activeIndex()}
						onActivate={setActiveIndex}
						onSelect={handleSelect}
					/>
				</div>
			</Show>
		</div>
	);
};
