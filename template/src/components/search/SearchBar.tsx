import { createHotkey } from "@tanstack/solid-hotkeys";
import { useNavigate, useRouterState } from "@tanstack/solid-router";
import { useAtom, useSelector } from "@tanstack/solid-store";
import { type Component, createMemo, onSettled } from "solid-js";
import {
	searchActiveIndexAtom,
	searchIndexAtom,
	searchIsOpenAtom,
	searchQueryAtom,
} from "@/atoms/search";
import { foldersAtom } from "@/atoms/state";
import { SearchInput } from "@/components/search/SearchInput";
import { SearchResultsPanel } from "@/components/search/SearchResultsPanel";
import {
	buildFeatureUrl,
	buildRuleUrl,
	resolveFeature,
} from "@/functions/feature";
import { searchData } from "@/functions/search/search";
import type { SelectedFeature } from "@/types/navigation";
import type { SearchResult } from "@/types/search";

export const SearchBar: Component = () => {
	const [query, setQuery] = useAtom(searchQueryAtom);
	const [isOpen, setIsOpen] = useAtom(searchIsOpenAtom);
	const [activeIndex, setActiveIndex] = useAtom(searchActiveIndexAtom);
	const folders = useSelector(foldersAtom);
	const navigate = useNavigate();
	const location = useRouterState({ select: (s) => s.location.pathname });
	const base = () =>
		location().startsWith("/report") ? "/report/features" : "/features";

	let inputRef: HTMLInputElement | undefined;
	let containerRef: HTMLDivElement | undefined;
	const searchIndex = useSelector(searchIndexAtom);
	const results = createMemo(() => searchData(searchIndex(), query()));

	onSettled(() => {
		const handlePointerDown = (e: PointerEvent) => {
			if (containerRef && !containerRef.contains(e.target as Node)) {
				setIsOpen(false);
			}
		};
		document.addEventListener("pointerdown", handlePointerDown);
		return () => document.removeEventListener("pointerdown", handlePointerDown);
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
		if (!feature) return;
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
		if (!isOpen()) return;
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
				if (result) handleSelect(result);
				break;
			}
			case "Escape":
				e.preventDefault();
				setIsOpen(false);
				inputRef?.blur();
				break;
		}
	};

	const handleInput = (value: string) => {
		setQuery(value);
		setActiveIndex(0);
		setIsOpen(true);
	};
	const handleClear = () => {
		setQuery("");
		inputRef?.focus();
		setIsOpen(true);
	};

	return (
		<div ref={containerRef} class="relative min-w-0 flex-1">
			<SearchInput
				query={query()}
				isOpen={isOpen()}
				resultsCount={results().length}
				activeIndex={activeIndex()}
				onInput={handleInput}
				onFocus={() => setIsOpen(true)}
				onKeyDown={handleKeyDown}
				onClear={handleClear}
				setInputRef={(input) => (inputRef = input)}
			/>
			<SearchResultsPanel
				open={isOpen()}
				query={query()}
				results={results()}
				activeIndex={activeIndex()}
				onActivate={setActiveIndex}
				onSelect={handleSelect}
			/>
		</div>
	);
};
