import { describe, expect, test } from "vitest";
import {
	nextCollapseAll,
	parseExampleParam,
	parseScenarioParam,
	toggleIndex,
} from "./activeScenario";

describe("parseScenarioParam", () => {
	test("accepts a positive integer, as number or string", () => {
		expect(parseScenarioParam(2)).toBe(2);
		expect(parseScenarioParam("2")).toBe(2);
	});

	test("undefined for absent, zero, negative, fractional or non-numeric values", () => {
		for (const raw of [undefined, null, "", 0, -1, 1.5, "abc", true]) {
			expect(parseScenarioParam(raw)).toBeUndefined();
		}
	});
});

describe("parseExampleParam", () => {
	test("accepts a block-row key", () => {
		expect(parseExampleParam("0-3")).toBe("0-3");
		expect(parseExampleParam("12-0")).toBe("12-0");
	});

	test("undefined for absent, malformed and non-string values", () => {
		for (const raw of [
			undefined,
			null,
			"",
			"3",
			"0-",
			"a-b",
			"-1-0",
			3,
			true,
		]) {
			expect(parseExampleParam(raw)).toBeUndefined();
		}
	});
});

describe("toggleIndex", () => {
	test("adds a missing index and removes a present one without mutating the input", () => {
		const input = new Set([1]);
		expect([...toggleIndex(input, 0)]).toEqual([1, 0]);
		expect([...toggleIndex(input, 1)]).toEqual([]);
		expect(input.has(1)).toBe(true);
	});
});

describe("nextCollapseAll", () => {
	test("collapses every index while some are expanded", () => {
		expect([...nextCollapseAll(new Set([0]), 3)]).toEqual([0, 1, 2]);
	});

	test("expands all once everything is collapsed", () => {
		expect(nextCollapseAll(new Set([0, 1, 2]), 3).size).toBe(0);
	});
});
