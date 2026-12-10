import { createHotkey } from "@tanstack/solid-hotkeys";
import { useNavigate, useRouterState } from "@tanstack/solid-router";
import { useAtom, useSelector } from "@tanstack/solid-store";
import { type Component, createMemo, onSettled } from "solid-js";
import {
	searchActiveIndexAtom,
	searchIndexAtom,
	searchIsOpenAtom,
	searchQueryAtom,
	searchSelectionAtom,
} from "@/atoms/search";
import { foldersAtom, reportFeaturesAtom } from "@/atoms/state";
import { SearchInput } from "@/components/search/SearchInput";
import { SearchResultsPanel } from "@/components/search/SearchResultsPanel";
import {
	buildFeatureUrl,
	buildRuleUrl,
	resolveFeature,
} from "@/functions/feature";
import { reportScenarioIndex } from "@/functions/report";
import { searchData } from "@/functions/search/search";
import type { SearchResult } from "@/types/search";

export const SearchBar: Component = () => {
	const [query, setQuery] = useAtom(searchQueryAtom);
	const [isOpen, setIsOpen] = useAtom(searchIsOpenAtom);
	const [activeIndex, setActiveIndex] = useAtom(searchActiveIndexAtom);
	const [, bumpSelection] = useAtom(searchSelectionAtom);
	const folders = useSelector(foldersAtom);
	const reportFeatures = useSelector(reportFeaturesAtom);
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

	/** Scenario rows land on their card: `?scenario=N` (1-based) on the docs page, `#scenario-N` on the report page. */
	const handleSelectResult = ({ selection, scenarioIndex }: SearchResult) => {
		const feature = resolveFeature(
			folders(),
			selection.path.folderPath,
			selection.path.featureIndex,
		);
		if (!feature) return;
		const rule =
			selection.type === "rule"
				? feature.rules?.[selection.ruleIndex]
				: undefined;
		const to = rule
			? buildRuleUrl(folders(), selection.path, feature, rule, base())
			: buildFeatureUrl(folders(), selection.path, base());
		if (scenarioIndex === undefined) {
			navigate({ to });
			return;
		}
		if (base() !== "/report/features") {
			navigate({ to, search: { scenario: scenarioIndex + 1 } });
			return;
		}
		const scenario = (rule ?? feature).scenarios?.[scenarioIndex];
		const report = reportFeatures().find((f) => f.name === feature.name);
		const index =
			scenario && report && reportScenarioIndex(report, scenario, rule?.name);
		navigate(index === undefined ? { to } : { to, hash: `scenario-${index}` });
	};

	const handleSelect = (result: SearchResult) => {
		handleSelectResult(result);
		bumpSelection((n) => n + 1);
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
