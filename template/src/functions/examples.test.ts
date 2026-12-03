import { describe, expect, test } from "vitest";
import type { Examples } from "@/schemas/data";
import {
	type ExampleRowKey,
	exampleChips,
	hasExampleRow,
	isSingleParameter,
	resolveExampleVars,
} from "./examples";

const single: Examples[] = [
	{
		keyword: "Examples",
		table: { header: ["itemsPerPage"], rows: [["5"], ["25"], [""]] },
	},
	{ keyword: "Examples", table: { header: ["itemsPerPage"], rows: [["50"]] } },
];

const multi: Examples[] = [
	{
		keyword: "Examples",
		table: {
			header: ["search", "status"],
			rows: [
				["", "disabled"],
				["abc", "enabled"],
			],
		},
	},
];

describe("hasExampleRow / resolveExampleVars", () => {
	test("maps the row's cells to the block's header, across blocks", () => {
		expect(resolveExampleVars(single, "0-1")).toEqual({ itemsPerPage: "25" });
		expect(resolveExampleVars(single, "1-0")).toEqual({ itemsPerPage: "50" });
		expect(resolveExampleVars(multi, "0-1")).toEqual({
			search: "abc",
			status: "enabled",
		});
	});

	test("null for a missing key or a row the tables do not have", () => {
		const keys: Array<ExampleRowKey | null | undefined> = [
			null,
			undefined,
			"0-3",
			"2-0",
			"1-4",
		];
		for (const key of keys) {
			expect(hasExampleRow(single, key)).toBe(false);
			expect(resolveExampleVars(single, key)).toBeNull();
		}
		expect(hasExampleRow(undefined, "0-0")).toBe(false);
	});
});

describe("exampleChips", () => {
	test("single-column blocks: the value labels the chip, empty cells read as —, numbering runs across blocks", () => {
		expect(isSingleParameter(single)).toBe(true);
		expect(exampleChips(single)).toEqual([
			{ key: "0-0", label: "5", title: "#1 · 5" },
			{ key: "0-1", label: "25", title: "#2 · 25" },
			{ key: "0-2", label: "—", title: "#3 · —" },
			{ key: "1-0", label: "50", title: "#4 · 50" },
		]);
	});

	test("multi-column blocks: chips are numbered sequentially", () => {
		expect(isSingleParameter(multi)).toBe(false);
		expect(exampleChips(multi)).toEqual([
			{ key: "0-0", label: "1", title: "#1" },
			{ key: "0-1", label: "2", title: "#2" },
		]);
	});
});
