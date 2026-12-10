import type { Tag } from "@/schemas/data";
import type { SelectedFeature } from "@/types/navigation";

export type SearchResultKind = "feature" | "rule" | "scenario" | "step" | "tag";

export type SearchResult = {
	kind: SearchResultKind;
	/** Human-readable label for the match (feature name, scenario name, step text, tag name) */
	label: string;
	/** Context: folder path as breadcrumb string, e.g. "Administration / Login" */
	breadcrumb: string;
	/** What to navigate to when this result is activated */
	selection: SelectedFeature;
	/** Scenario name — present when kind is "step" */
	scenarioName?: string;
	/** 0-based position of the row's scenario in its feature's or rule's `scenarios`; present on scenario, step and scenario-level tag rows, which land on that scenario */
	scenarioIndex?: number;
	/** The exact matched text fragment to highlight */
	matchText: string;
	/** Matched tag — present when kind is "tag" */
	matchedTag?: Tag;
};

/** One searchable entity (feature, rule, scenario, step or tag occurrence); `id` is its index in the document list. */
export type SearchDocument = Omit<SearchResult, "matchText"> & {
	id: string;
	/** Everything that should match this entity: its name plus its description, or the step / tag text. */
	text: string;
};
