import type { Feature, FolderNode, Rule, StepType } from "@/schemas/data";
import type { FeaturePath } from "@/types/navigation";
import type { StepGroup, StepUsage } from "@/types/steps";

/**
 * Replace varying tokens in a step text with regex-like placeholders.
 *
 * Strategy: collect all substitutions in order of precedence using a single
 * pass with a combined regex so that already-replaced segments are never
 * re-processed by a later rule.
 *
 * Priority (first match wins at any position):
 *  1. Quoted strings   "foo"         → "(.+)"
 *  2. ISO dates        2020-03-10    → (\d{4}-\d{2}-\d{2})
 *  3. European dates   10/03/2020    → (\d{2}/\d{2}/\d{4})
 *  4. Integers/floats  42 / 3.14     → (\d+)
 */
export const toPattern = (text: string): string =>
	text.replace(
		/"[^"]*"|\b\d{4}-\d{2}-\d{2}\b|\b\d{2}\/\d{2}\/\d{4}\b|\b\d+(?:\.\d+)?\b/g,
		(match) => {
			if (match.startsWith('"')) {
				return '"(.+)"';
			}
			if (/^\d{4}-\d{2}-\d{2}$/.test(match)) {
				return "(\\d{4}-\\d{2}-\\d{2})";
			}
			if (/^\d{2}\/\d{2}\/\d{4}$/.test(match)) {
				return "(\\d{2}/\\d{2}/\\d{4})";
			}
			return "(\\d+)";
		},
	);

/**
 * Replace each regex-like placeholder in a pattern with $1, $2, ... so that
 * two patterns that differ only in their placeholder kinds still produce
 * distinct, human-readable slugs.
 */
export const normalizePlaceholders = (pattern: string): string => {
	let counter = 0;

	return pattern.replace(/\([^)]+\)/g, () => {
		counter += 1;
		return `$${counter}`;
	});
};

/**
 * Build a deterministic, human-readable slug from a step type and its pattern.
 * Placeholders like (.+) or (\d+) are first converted to $1, $2, … so that
 * patterns with and without variables produce distinct slugs.
 */
export const toSlug = (type: string, pattern: string): string =>
	`${type}-${normalizePlaceholders(pattern)}`
		.toLowerCase()
		.replace(/[^a-z0-9$]+/g, "-")
		.replace(/^-+|-+$/g, "");

/** Every step occurrence of a feature: background, scenarios, then each rule's background and scenarios. */
const collectFeatureUsages = (
	feature: Feature,
	path: FeaturePath,
): StepUsage[] => {
	const usages: StepUsage[] = [];
	const visit = (subject: Feature | Rule, owner: { rule?: Rule }) => {
		for (const step of subject.background?.steps ?? []) {
			usages.push({ step, feature, path, ...owner });
		}
		(subject.scenarios ?? []).forEach((scenario, index) => {
			for (const step of scenario.steps) {
				usages.push({
					step,
					feature,
					path,
					...owner,
					scenarioIndex: index + 1,
				});
			}
		});
	};

	visit(feature, {});
	for (const rule of feature.rules ?? []) {
		visit(rule, { rule });
	}

	return usages;
};

/** Recursively collect every step occurrence in a folder tree. */
export const collectStepUsages = (
	folders: FolderNode[],
	folderPath: number[] = [],
): StepUsage[] =>
	folders.flatMap((folder, folderIndex) => [
		...(folder.features ?? []).flatMap((feature, featureIndex) =>
			collectFeatureUsages(feature, {
				folderPath: [...folderPath, folderIndex],
				featureIndex,
			}),
		),
		...collectStepUsages(folder.folders ?? [], [...folderPath, folderIndex]),
	]);

/** Group occurrences by (type, pattern) into StepGroups; `matches` keeps one step per distinct text. */
export const groupStepsByPattern = (usages: StepUsage[]): StepGroup[] => {
	const groupMap = new Map<string, StepGroup>();
	const seen = new Set<string>();

	for (const usage of usages) {
		const { step } = usage;
		const pattern = toPattern(step.text);
		const id = toSlug(step.type, pattern);
		const textKey = `${step.type}:${step.text}`;

		const group = groupMap.get(id);
		if (group) {
			group.usages.push(usage);
			if (!seen.has(textKey)) {
				group.matches.push(step);
			}
		} else {
			groupMap.set(id, {
				id,
				type: step.type,
				pattern,
				matches: [step],
				usages: [usage],
			});
		}
		seen.add(textKey);
	}

	return Array.from(groupMap.values());
};

/** Collect all unique steps across the entire folder tree, deduplicated by (text + type). */
export const collectUniqueSteps = (folders: FolderNode[]): StepGroup[] =>
	groupStepsByPattern(collectStepUsages(folders));

export type PatternPart = { text: string; param: boolean };

/** Split a pattern into text and placeholder parts (`(.+)`, `(\d+)`…) so the UI can chip the parameters. */
export const splitPattern = (pattern: string): PatternPart[] =>
	pattern
		.split(/(\([^()]*\))/)
		.filter(Boolean)
		.map((text) => ({
			text,
			param: text.startsWith("(") && text.endsWith(")"),
		}));

/**
 * Continuation keywords as written in the feature file; `Step.type` is already
 * resolved to Given/When/Then by the parser, `Step.keyword` keeps the original.
 * shortcut: literal English keywords only; localized Gherkin dialects would need their keyword table.
 */
export const isContinuation = (keyword: string): boolean =>
	keyword.trim() === "And" || keyword.trim() === "But";

const matchesSearch = (group: StepGroup, search: string): boolean =>
	!search ||
	group.pattern.toLowerCase().includes(search) ||
	group.matches.some((match) => match.text.toLowerCase().includes(search)) ||
	group.usages.some((usage) =>
		usage.feature.name.toLowerCase().includes(search),
	);

export type StepGroupFilter = {
	/** Resolved step types to keep. */
	types: ReadonlySet<StepType>;
	/** Keep only groups with at least one `And`/`But` usage. */
	continuationOnly: boolean;
	/** Lower-cased substring matched against the pattern, the step texts and the feature names. */
	search: string;
};

/** Groups passing every filter, in the given order. */
export const filterStepGroups = (
	groups: StepGroup[],
	filter: StepGroupFilter,
): StepGroup[] =>
	groups.filter(
		(group) =>
			filter.types.has(group.type) &&
			(!filter.continuationOnly ||
				group.usages.some((usage) => isContinuation(usage.step.keyword))) &&
			matchesSearch(group, filter.search),
	);

/** Distinct texts written with `And`/`But` in a group, in order of first use. */
export const continuationTexts = (group: StepGroup): string[] =>
	Array.from(
		new Set(
			group.usages
				.filter((usage) => isContinuation(usage.step.keyword))
				.map((usage) => usage.step.text),
		),
	);
