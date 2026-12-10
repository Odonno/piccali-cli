import type {
	Feature,
	FolderNode,
	Rule,
	Scenario,
	Step,
	Tag,
} from "@/schemas/data";
import type { SelectedFeature } from "@/types/navigation";
import type { SearchDocument, SearchResultKind } from "@/types/search";

type Draft = Omit<SearchDocument, "id">;
type Scope = Pick<Draft, "breadcrumb" | "selection">;
type Fields = Omit<Draft, "kind" | keyof Scope>;

const doc = (kind: SearchResultKind, scope: Scope, fields: Fields): Draft => ({
	kind,
	...scope,
	...fields,
});

/** The scope of what lives under `label` (scenarios, rules): one breadcrumb deeper. */
const inside = (scope: Scope, label: string): Scope => ({
	...scope,
	breadcrumb: `${scope.breadcrumb} / ${label}`,
});

const joinText = (parts: Array<string | undefined>): string =>
	parts.filter(Boolean).join("\n");

/** `scenarioIndex`: the 0-based position of the scenario these tags sit on, when they do. */
const tagDocs = (
	scope: Scope,
	label: string,
	tags: Tag[] = [],
	scenarioIndex?: number,
): Draft[] =>
	tags.map((matchedTag) =>
		doc("tag", scope, {
			label,
			text: matchedTag.name,
			matchedTag,
			scenarioIndex,
		}),
	);

const stepDocs = (
	scope: Scope,
	scenarioName: string,
	steps: Step[] = [],
	scenarioIndex?: number,
): Draft[] =>
	steps.map((step) =>
		doc("step", scope, {
			label: `${step.keyword.trim()} ${step.text}`,
			text: step.text,
			scenarioName,
			scenarioIndex,
		}),
	);

const scenarioDocs = (scope: Scope, scenarios: Scenario[] = []): Draft[] =>
	scenarios.flatMap((scenario, scenarioIndex) => {
		const label = scenario.name || scenario.keyword;
		return [
			doc("scenario", scope, {
				label,
				text: joinText([label, scenario.description]),
				scenarioIndex,
			}),
			...tagDocs(scope, label, scenario.tags, scenarioIndex),
			...(scenario.examples ?? []).flatMap((examples) =>
				tagDocs(scope, label, examples.tags, scenarioIndex),
			),
			...stepDocs(scope, label, scenario.steps, scenarioIndex),
		];
	});

const ruleDocs = (scope: Scope, rule: Rule, ruleIndex: number): Draft[] => {
	const ruleScope: Scope = {
		breadcrumb: scope.breadcrumb,
		selection: { type: "rule", path: scope.selection.path, ruleIndex },
	};
	const label = rule.name || rule.keyword;
	return [
		doc("rule", ruleScope, {
			label,
			text: joinText([label, rule.description]),
		}),
		...tagDocs(ruleScope, label, rule.tags),
		...stepDocs(ruleScope, "Background", rule.background?.steps),
		...scenarioDocs(inside(ruleScope, label), rule.scenarios),
	];
};

const featureDocs = (
	folderBreadcrumb: string,
	path: number[],
	feature: Feature,
	featureIndex: number,
): Draft[] => {
	const selection: SelectedFeature = {
		type: "feature",
		path: { folderPath: path, featureIndex },
	};
	const scope: Scope = { breadcrumb: folderBreadcrumb, selection };
	const label = feature.name || feature.keyword;
	const nested = inside(scope, label);
	return [
		doc("feature", scope, {
			label,
			text: joinText([label, feature.description]),
		}),
		...tagDocs(scope, label, feature.tags),
		...stepDocs(scope, "Background", feature.background?.steps),
		...scenarioDocs(nested, feature.scenarios),
		...(feature.rules ?? []).flatMap((rule, ruleIndex) =>
			ruleDocs(nested, rule, ruleIndex),
		),
	];
};

const folderDocs = (
	nodes: FolderNode[],
	path: number[],
	crumbs: string[],
): Draft[] =>
	nodes.flatMap((folder, folderIndex) => {
		const folderPath = [...path, folderIndex];
		const parts = [...crumbs, folder.name];
		return [
			...folderDocs(folder.folders ?? [], folderPath, parts),
			...(folder.features ?? []).flatMap((feature, featureIndex) =>
				featureDocs(parts.join(" / "), folderPath, feature, featureIndex),
			),
		];
	});

/** One document per feature, rule, scenario, step and tag occurrence, in file order. */
export const buildSearchDocuments = (folders: FolderNode[]): SearchDocument[] =>
	folderDocs(folders, [], []).map((draft, id) => ({
		...draft,
		id: String(id),
	}));
