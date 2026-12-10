import { describe, expect, test } from "vitest";
import type { FolderNode } from "@/schemas/data";
import {
	openKeysForLocation,
	RAIL_MAX_WIDTH,
	RAIL_MIN_WIDTH,
	resizeRailWidth,
	resizeSidebarWidth,
	SIDEBAR_MAX_WIDTH,
	SIDEBAR_MIN_WIDTH,
} from "./sidebar";

describe("openKeysForLocation", () => {
	const folders: FolderNode[] = [
		{
			id: "f1",
			name: "SearchByDealer",
			features: [
				{
					id: "a1",
					keyword: "Feature",
					name: "Search results pagination",
					rules: [{ id: "r1", keyword: "Rule", name: "Paging" }],
				},
				{ id: "a2", keyword: "Feature", name: "Search reset" },
			],
		},
		{
			id: "f2",
			name: "Localization",
			folders: [{ id: "f3", name: "DateFormats", features: [] }],
		},
	];

	test("outside /features/ nothing opens", () => {
		expect(openKeysForLocation(folders, "/")).toEqual([]);
	});

	test("folder page opens every folder on the way", () => {
		expect(
			openKeysForLocation(folders, "/features/localization/dateformats"),
		).toEqual(["1", "1.0"]);
	});

	test("feature page opens its folders, not the feature row", () => {
		expect(
			openKeysForLocation(folders, "/features/searchbydealer/search-reset"),
		).toEqual(["0"]);
	});

	test("rule page also opens the feature row", () => {
		expect(
			openKeysForLocation(
				folders,
				"/features/searchbydealer/search-results-pagination/rules/paging",
			),
		).toEqual(["0", "0.f0"]);
	});

	test("scenario page (the E2E report) also opens the feature row", () => {
		expect(
			openKeysForLocation(
				folders,
				"/features/searchbydealer/search-results-pagination/scenarios/2",
			),
		).toEqual(["0", "0.f0"]);
	});

	test("unknown path opens nothing", () => {
		expect(openKeysForLocation(folders, "/features/nope")).toEqual([]);
	});
});

describe("resizeSidebarWidth", () => {
	test("keeps a width inside the range", () => {
		expect(resizeSidebarWidth(300)).toBe(300);
	});

	test("clamps to the min and max width", () => {
		expect(resizeSidebarWidth(SIDEBAR_MIN_WIDTH - 100)).toBe(SIDEBAR_MIN_WIDTH);
		expect(resizeSidebarWidth(SIDEBAR_MAX_WIDTH + 100)).toBe(SIDEBAR_MAX_WIDTH);
	});
});

describe("resizeRailWidth", () => {
	test("clamps to the rail's range", () => {
		expect(resizeRailWidth(RAIL_MIN_WIDTH - 60)).toBe(RAIL_MIN_WIDTH);
		expect(resizeRailWidth(RAIL_MAX_WIDTH + 400)).toBe(RAIL_MAX_WIDTH);
		expect(resizeRailWidth(268)).toBe(268);
	});
});
