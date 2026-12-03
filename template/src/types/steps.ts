import type { Feature, Rule, Step, StepType } from "@/schemas/data";
import type { FeaturePath } from "@/types/navigation";

/**
 * One place a step is used: the step as written, its feature (object and
 * path), the rule when it lives in one, and — for scenario steps — the
 * 1-based scenario index that the feature/rule page's `?scenario=` expects.
 */
export type StepUsage = {
	step: Step;
	feature: Feature;
	path: FeaturePath;
	rule?: Rule;
	scenarioIndex?: number;
};

/**
 * A group of steps that match the same regex pattern.
 * When only one unique step text exists, `pattern` equals the original text
 * and `matches` contains only that one step. When multiple steps share the
 * same structure (differing only in quoted-string values), `pattern` is a
 * regex-like string with `(.+)` placeholders and `matches` holds all of them.
 * `usages` lists every occurrence, so usage counts and "used in" links can be built.
 */
export type StepGroup = {
	id: string;
	type: StepType;
	/** Regex-like string with `(.+)` in place of varying quoted values. */
	pattern: string;
	/** Distinct step texts in this group, in order of first use (length >= 1). */
	matches: Step[];
	/** Every occurrence across the folder tree (length >= matches.length; empty for scenario-local groups). */
	usages: StepUsage[];
};
