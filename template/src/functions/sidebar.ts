import {
	folderKey,
	resolveFeatureBySlug,
	resolveFolderBySlug,
} from "@/functions/feature";
import type { FolderNode } from "@/schemas/data";

export const SIDEBAR_MIN_WIDTH = 192;
export const SIDEBAR_MAX_WIDTH = 480;
export const SIDEBAR_RESIZE_STEP = 16;
/** 16rem, the default shipped by `ui/sidebar.tsx` (16px root font). */
export const SIDEBAR_DEFAULT_WIDTH = 256;

export const RAIL_MIN_WIDTH = 240;
export const RAIL_MAX_WIDTH = 560;
export const RAIL_RESIZE_STEP = SIDEBAR_RESIZE_STEP;
/** The mockup's 300px outline rail. */
export const RAIL_DEFAULT_WIDTH = 300;

const clampWidth = (width: number, min: number, max: number) =>
	Math.min(max, Math.max(min, width));

/** A proposed sidebar width, kept within the usable range. */
export const resizeSidebarWidth = (width: number) =>
	clampWidth(width, SIDEBAR_MIN_WIDTH, SIDEBAR_MAX_WIDTH);

export const resizeRailWidth = (width: number) =>
	clampWidth(width, RAIL_MIN_WIDTH, RAIL_MAX_WIDTH);

const FEATURES_PREFIX = "/features/";

/**
 * Open-keys of every sidebar row that contains `pathname`: the folders along
 * the way, plus the feature row on a rule or scenario page (the E2E report's `…/scenarios/N`).
 * Open-only — callers merge these
 * into the open-keys without closing anything the user opened.
 */
export const openKeysForLocation = (
	folders: FolderNode[],
	pathname: string,
): string[] => {
	if (!pathname.startsWith(FEATURES_PREFIX)) return [];
	const segments = pathname
		.slice(FEATURES_PREFIX.length)
		.split("/")
		.filter(Boolean);
	const parent = segments[segments.length - 2];
	const isRulePage = parent === "rules";
	const isScenarioPage = parent === "scenarios";
	const pageSegments =
		isRulePage || isScenarioPage ? segments.slice(0, -2) : segments;
	// Features win over same-slug folders, as the route does (see resolveFolderBySlug).
	const feature = resolveFeatureBySlug(folders, pageSegments);
	const folderPath =
		feature?.path.folderPath ??
		resolveFolderBySlug(folders, pageSegments)?.folderPath;
	if (!folderPath) return [];
	const keys = folderPath.map((_, depth) =>
		folderKey(folderPath.slice(0, depth + 1)),
	);
	if ((isRulePage || isScenarioPage) && feature) {
		keys.push(`${folderKey(folderPath)}.f${feature.path.featureIndex}`);
	}
	return keys;
};
