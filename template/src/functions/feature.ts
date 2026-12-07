import { slugify } from "@/lib/utils";
import type { Feature, FolderNode, Rule } from "@/schemas/data";
import type { FeaturePath, SelectedFeature } from "@/types/navigation";

export const ruleHasWarnings = (
	rule: Rule,
	warningScenarioIds: Set<string>,
): boolean =>
	rule.scenarios?.some((s) => warningScenarioIds.has(s.id)) ?? false;

export const featureHasWarnings = (
	feature: Feature,
	warningScenarioIds: Set<string>,
): boolean => {
	if (feature.scenarios?.some((s) => warningScenarioIds.has(s.id))) {
		return true;
	}
	return (
		feature.rules?.some((r) => ruleHasWarnings(r, warningScenarioIds)) ?? false
	);
};

export const featureScenarioCount = (feature: Feature): number => {
	const direct = feature.scenarios?.length ?? 0;
	const fromRules =
		feature.rules?.reduce((sum, r) => sum + (r.scenarios?.length ?? 0), 0) ?? 0;
	return direct + fromRules;
};

export const folderTotalScenarioCount = (folder: FolderNode): number => {
	const fromFeatures =
		folder.features?.reduce((sum, f) => sum + featureScenarioCount(f), 0) ?? 0;
	const fromSubFolders =
		folder.folders?.reduce((sum, f) => sum + folderTotalScenarioCount(f), 0) ??
		0;
	return fromFeatures + fromSubFolders;
};

export const featureLabel = (feature: Feature): string =>
	feature.name || feature.keyword;

/**
 * Sibling-aware URL slug: `slugify(label)`, plus `-<id>` when another sibling
 * slugifies to the same value (ids are baked into the JSON by the generator).
 * Falls back to the bare slug when the id is missing (older data) — same
 * behaviour as before this disambiguation existed.
 * ponytail: O(n²) slugify over siblings — fine for folder-sized lists.
 */
const urlSlugOf = <T>(
	siblings: T[],
	item: T,
	labelOf: (item: T) => string,
	idOf: (item: T) => string | undefined,
): string => {
	const base = slugify(labelOf(item));
	const id = idOf(item);
	if (
		!id ||
		!siblings.some(
			(other) => other !== item && slugify(labelOf(other)) === base,
		)
	) {
		return base;
	}
	return `${base}-${id}`;
};

const folderUrlSlug = (folders: FolderNode[], folder: FolderNode): string =>
	urlSlugOf(
		folders,
		folder,
		(f) => f.name,
		(f) => f.id,
	);

export const isSameFeaturePath = (a: FeaturePath, b: FeaturePath): boolean =>
	a.featureIndex === b.featureIndex &&
	a.folderPath.length === b.folderPath.length &&
	a.folderPath.every((v, i) => v === b.folderPath[i]);

export const isFeatureSelected = (
	selected: SelectedFeature | null,
	path: FeaturePath,
): boolean => selected !== null && isSameFeaturePath(selected.path, path);

export const isRuleSelected = (
	selected: SelectedFeature | null,
	path: FeaturePath,
	ruleIndex: number,
): boolean =>
	selected?.type === "rule" &&
	isSameFeaturePath(selected.path, path) &&
	selected.ruleIndex === ruleIndex;

export const folderKey = (folderPath: number[]): string => folderPath.join(".");

export const countFeaturesInFolders = (folders: FolderNode[]): number =>
	folders.reduce(
		(sum, folder) =>
			sum +
			(folder.features?.length ?? 0) +
			countFeaturesInFolders(folder.folders ?? []),
		0,
	);

/** The folder at a folder path, or undefined when the path leaves the tree. */
export const folderAtPath = (
	folders: FolderNode[],
	folderPath: number[],
): FolderNode | undefined => {
	let nodes = folders;
	let folder: FolderNode | undefined;
	for (const idx of folderPath) {
		folder = nodes[idx];
		if (!folder) return undefined;
		nodes = folder.folders ?? [];
	}
	return folder;
};

/** Resolve a feature from the folder tree using a folderPath + featureIndex. */
export const resolveFeature = (
	folders: FolderNode[],
	folderPath: number[],
	featureIndex: number,
): Feature | undefined => {
	let leaf: FolderNode | undefined;
	let nodes = folders;
	for (const idx of folderPath) {
		leaf = nodes[idx];
		if (!leaf) return undefined;
		nodes = leaf.folders ?? [];
	}
	return leaf?.features?.[featureIndex];
};

/** URL space feature pages live under: the documentation, or a report's copy of the same tree. */
export type FeatureBaseUrl = "/features" | "/report/features" | "/e2e/features";

/**
 * Build the URL path for a folder page.
 * Format: /features/<folder-slug>/.../<folder-slug>
 */
export const buildFolderUrl = (
	folders: FolderNode[],
	folderPath: number[],
	base: FeatureBaseUrl = "/features",
): string => {
	const segments: string[] = [];
	let nodes = folders;
	for (const idx of folderPath) {
		const folder = nodes[idx];
		if (!folder) break;
		segments.push(folderUrlSlug(nodes, folder));
		nodes = folder.folders ?? [];
	}
	return `${base}/${segments.join("/")}`;
};

/**
 * Build the URL path for a feature page.
 * Format: /features/<folder-slug>/.../<feature-slug>
 */
export const buildFeatureUrl = (
	folders: FolderNode[],
	path: FeaturePath,
	base: FeatureBaseUrl = "/features",
): string => {
	const features = folderAtPath(folders, path.folderPath)?.features ?? [];
	const feature = features[path.featureIndex];
	const featureSlug = feature
		? urlSlugOf(features, feature, featureLabel, (f) => f.id)
		: "";
	return `${buildFolderUrl(folders, path.folderPath, base)}/${featureSlug}`;
};

/**
 * Build the URL path for a rule page.
 * Format: /features/<...>/rules/<rule-slug>
 */
export const buildRuleUrl = (
	folders: FolderNode[],
	path: FeaturePath,
	feature: Feature,
	rule: Rule,
	base: FeatureBaseUrl = "/features",
): string => {
	const rules = feature.rules ?? [];
	const ruleSlug = urlSlugOf(
		rules,
		rule,
		(r) => r.name || r.keyword,
		(r) => r.id,
	);
	return `${buildFeatureUrl(folders, path, base)}/rules/${ruleSlug}`;
};

/** One breadcrumb entry; no `href` marks the current page. */
export type Crumb = { label: string; href?: string };

/**
 * Breadcrumb crumbs: every folder along `ancestorPath` (linked to its page), then `trail`.
 * Callers pass the current page as the last trail item, without an `href`.
 */
export const buildCrumbs = (
	folders: FolderNode[],
	ancestorPath: number[],
	...trail: Crumb[]
): Crumb[] => buildCrumbsIn("/features", folders, ancestorPath, trail);

/** `buildCrumbs` under another URL space (the report pages link the folder crumbs to `/report/features/…`). */
export const buildCrumbsIn = (
	base: FeatureBaseUrl,
	folders: FolderNode[],
	ancestorPath: number[],
	trail: Crumb[] = [],
): Crumb[] => {
	const crumbs: Crumb[] = [];
	for (let depth = 0; depth < ancestorPath.length; depth++) {
		const path = ancestorPath.slice(0, depth + 1);
		const folder = folderAtPath(folders, path);
		if (!folder) break;
		crumbs.push({
			label: folder.name,
			href: buildFolderUrl(folders, path, base),
		});
	}
	return [...crumbs, ...trail];
};

/**
 * Resolve a feature from the folder tree using URL slugs.
 * @param slugSegments - Array of slugs: [...folderSlugs, featureSlug]
 * Returns the feature and its FeaturePath, or undefined if not found.
 */
/** Folder path from folder URL slugs, or undefined when a slug matches no folder. */
const folderPathBySlugs = (
	folders: FolderNode[],
	slugSegments: string[],
): number[] | undefined => {
	let nodes = folders;
	const folderPath: number[] = [];

	for (const slug of slugSegments) {
		const idx = nodes.findIndex((f) => folderUrlSlug(nodes, f) === slug);
		if (idx === -1) return undefined;
		folderPath.push(idx);
		nodes = nodes[idx].folders ?? [];
	}

	return folderPath;
};

/**
 * Resolve a feature from the folder tree using URL slugs.
 * @param slugSegments - Array of slugs: [...folderSlugs, featureSlug]
 * Returns the feature and its FeaturePath, or undefined if not found.
 */
export const resolveFeatureBySlug = (
	folders: FolderNode[],
	slugSegments: string[],
): { feature: Feature; path: FeaturePath } | undefined => {
	if (slugSegments.length === 0) return undefined;

	const featureSlug = slugSegments[slugSegments.length - 1];
	const folderPath = folderPathBySlugs(folders, slugSegments.slice(0, -1));
	if (!folderPath) return undefined;

	// Features always live inside a folder; the data model wraps everything in FolderNode.
	const featureNodes = folderAtPath(folders, folderPath)?.features ?? [];
	const featureIndex = featureNodes.findIndex(
		(f) =>
			urlSlugOf(featureNodes, f, featureLabel, (x) => x.id) === featureSlug,
	);
	if (featureIndex === -1) return undefined;

	return {
		feature: featureNodes[featureIndex],
		path: { folderPath, featureIndex },
	};
};

/**
 * Resolve a folder from the folder tree using URL slugs (every segment is a folder slug).
 * Returns the folder and its folder path, or undefined if not found.
 *
 * Callers try features first: a folder sharing a slug with a sibling feature has no page.
 * shortcut: features win so existing feature URLs never change; disambiguate folder
 * slugs against feature siblings too if that ever bites.
 */
export const resolveFolderBySlug = (
	folders: FolderNode[],
	slugSegments: string[],
): { folder: FolderNode; folderPath: number[] } | undefined => {
	if (slugSegments.length === 0) return undefined;

	const folderPath = folderPathBySlugs(folders, slugSegments);
	const folder = folderPath && folderAtPath(folders, folderPath);
	return folder ? { folder, folderPath } : undefined;
};

/**
 * Resolve a rule from a feature using a rule slug.
 */
export const resolveRuleBySlug = (
	feature: Feature,
	ruleSlug: string,
): { rule: Rule; ruleIndex: number } | undefined => {
	const rules = feature.rules ?? [];
	const ruleIndex = rules.findIndex(
		(r) =>
			urlSlugOf(
				rules,
				r,
				(x) => x.name || x.keyword,
				(x) => x.id,
			) === ruleSlug,
	);
	if (ruleIndex === -1) return undefined;
	return { rule: rules[ruleIndex], ruleIndex };
};
