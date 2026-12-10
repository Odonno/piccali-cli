import { v4 as uuidv4 } from "uuid";
import { describe, expect, test } from "vitest";
import type { FolderNode } from "@/schemas/data";
import type { ReportScenario } from "@/schemas/report";
import {
	bySeverity,
	failedSteps,
	featureScore,
	formatDuration,
	isBackground,
	isOutline,
	joinReportFeatures,
	plural,
	reportScenarioIndex,
	rowsOf,
	statusSegments,
} from "./report";

const step = (
	index: number,
	status: ReportScenario["steps"][number]["status"],
) => ({
	index,
	keyword: "Then",
	text: `step ${index}`,
	status,
});

const scenario = (over: Partial<ReportScenario>): ReportScenario => ({
	name: "A",
	keyword: "Scenario",
	status: "passed",
	steps: [step(0, "passed"), step(1, "passed")],
	...over,
});

const outline = scenario({
	keyword: "Scenario Outline",
	status: "failed",
	steps: [
		step(0, "passed"),
		step(1, "passed"),
		step(0, "passed"),
		step(1, "failed"),
	],
	rows: [
		{ status: "passed", durationMs: 1, steps: [0, 1] },
		{ status: "failed", durationMs: 2, steps: [2, 3] },
	],
});

describe("rowsOf", () => {
	test("an outline yields its rows", () => {
		expect(rowsOf(outline)).toHaveLength(2);
		expect(rowsOf(outline)[1].steps).toEqual([2, 3]);
	});

	test("a plain scenario is one implicit row over all its steps", () => {
		const rows = rowsOf(scenario({}));
		expect(rows).toHaveLength(1);
		expect(rows[0].steps).toEqual([0, 1]);
		expect(rows[0].status).toBe("passed");
	});
});

describe("block predicates", () => {
	test("isOutline / isBackground", () => {
		expect(isOutline(outline)).toBe(true);
		expect(isOutline(scenario({}))).toBe(false);
		expect(isBackground(scenario({ name: "", keyword: "Background" }))).toBe(
			true,
		);
	});
});

describe("failedSteps", () => {
	test("flattens failures across rows", () => {
		expect(failedSteps(outline).map((s) => s.index)).toEqual([1]);
		expect(failedSteps(scenario({}))).toEqual([]);
	});
});

describe("bySeverity", () => {
	test("failed < skipped < passed, stable within a status", () => {
		const list = [
			{ id: 1, status: "passed" },
			{ id: 2, status: "failed" },
			{ id: 3, status: "passed" },
			{ id: 4, status: "skipped" },
		] as const;
		expect([...list].sort(bySeverity).map((x) => x.id)).toEqual([2, 4, 1, 3]);
	});
});

describe("statusSegments", () => {
	test("widths sum to 1", () => {
		const s = statusSegments({ passed: 6, failed: 2, skipped: 1 });
		expect(s?.passed).toBeCloseTo(6 / 9);
		expect((s?.passed ?? 0) + (s?.failed ?? 0) + (s?.skipped ?? 0)).toBeCloseTo(
			1,
		);
	});

	test("null when nothing ran", () => {
		expect(statusSegments({ passed: 0, failed: 0, skipped: 0 })).toBeNull();
	});
});

describe("formatDuration", () => {
	test("boundaries", () => {
		expect(formatDuration(999)).toBe("999ms");
		expect(formatDuration(1000)).toBe("1.0s");
		expect(formatDuration(2600)).toBe("2.6s");
		expect(formatDuration(undefined)).toBe("—");
	});
});

describe("featureScore / plural", () => {
	test("passed/total, or — with no scenarios", () => {
		expect(
			featureScore({
				counts: { passed: 6, failed: 2, skipped: 1 },
			} as never),
		).toBe("6/9");
		expect(
			featureScore({ counts: { passed: 0, failed: 0, skipped: 0 } } as never),
		).toBe("—");
		expect(plural(1, "failure")).toBe("failure");
		expect(plural(3, "failure")).toBe("failures");
	});
});

describe("joinReportFeatures", () => {
	const folders: FolderNode[] = [
		{
			name: "features",
			folders: [
				{
					name: "A",
					features: [
						{
							id: uuidv4(),
							keyword: "Feature",
							name: "Dup",
							steps: [],
						} as never,
					],
				},
				{
					name: "B",
					features: [
						{
							id: uuidv4(),
							keyword: "Feature",
							name: "Dup",
							steps: [],
						} as never,
						{
							id: uuidv4(),
							keyword: "Feature",
							name: "Only",
							steps: [],
						} as never,
					],
				},
			],
		},
	];
	const feature = (name: string) =>
		({
			name,
			file: `${name}.spec.ts`,
			status: "passed",
			counts: { passed: 1, failed: 0, skipped: 0 },
			scenarios: [],
		}) as never;

	test("first match in the tree wins; unmatched report features have no path", () => {
		const joined = joinReportFeatures(folders, [
			feature("Dup"),
			feature("Only"),
			feature("Ghost"),
		]);
		expect(joined[0].path).toEqual({ folderPath: [0, 0], featureIndex: 0 });
		expect(joined[1].path).toEqual({ folderPath: [0, 1], featureIndex: 1 });
		expect(joined[2].path).toBeUndefined();
	});
});

describe("reportScenarioIndex", () => {
	const report = {
		scenarios: [
			scenario({ name: "A", keyword: "Scenario" }),
			scenario({ name: "A", keyword: "Scenario", rule: "R" }),
			scenario({ name: "B", keyword: "Scénario" }),
		],
	};

	test("joins a data scenario by rule scope, keyword (any case) and name; first match wins", () => {
		expect(
			reportScenarioIndex(report, { name: "A", keyword: "Scenario" }),
		).toBe(0);
		expect(
			reportScenarioIndex(report, { name: "A", keyword: "Scenario" }, "R"),
		).toBe(1);
		expect(
			reportScenarioIndex(report, { name: "B", keyword: "scénario" }),
		).toBe(2);
	});

	test("undefined when the report lacks the scenario", () => {
		expect(
			reportScenarioIndex(report, { name: "C", keyword: "Scenario" }),
		).toBeUndefined();
	});
});
