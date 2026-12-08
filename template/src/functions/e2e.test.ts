import { describe, expect, test } from "vitest";
import type { FolderNode } from "@/schemas/data";
import type {
	E2eReportRun,
	E2eReportScenario,
	E2eReportStep,
} from "@/schemas/e2eReport";
import {
	errorOf,
	featureTitle,
	formatClock,
	runLabel,
	scenarioUrl,
	sumDurations,
	toReportFeature,
	toReportScenario,
} from "./e2e";

const step = (
	index: number,
	status: "passed" | "failed" = "passed",
): E2eReportStep => ({
	index,
	keyword: "Given",
	text: `step ${index}`,
	status,
});

const passedRun: E2eReportRun = {
	title: "I change 5",
	project: "root",
	status: "passed",
	durationMs: 100,
	steps: [step(0)],
	attachments: [],
};
const failedRun: E2eReportRun = {
	title: "I change 25",
	project: "root",
	status: "failed",
	durationMs: 250,
	steps: [
		step(0),
		{
			...step(1, "failed"),
			error: {
				message: "expect(x) failed\nLocator: locator('#x')",
				expected: "5",
				received: "0",
			},
		},
	],
	attachments: [
		{ name: "video", contentType: "video/webm", url: "/e2e-report/v.webm" },
	],
};
const skippedRun: E2eReportRun = {
	title: "I change 50",
	status: "skipped",
	steps: [],
	attachments: [],
};
const outline: E2eReportScenario = {
	name: "I change <n>",
	keyword: "Scenario Outline",
	status: "failed",
	runs: [passedRun, failedRun, skippedRun],
};

describe("toReportScenario", () => {
	test("flattens every run's steps and sums the durations that ran", () => {
		const s = toReportScenario(outline);
		expect(s.steps.map((st) => st.index)).toEqual([0, 0, 1]);
		expect(s.durationMs).toBe(350);
		expect(s.status).toBe("failed");
		expect(s.name).toBe("I change <n>");
	});

	test("keeps only the first line of a step's error message (the overview is a summary)", () => {
		const failed = toReportScenario(outline).steps[2];
		expect(failed.error?.message).toBe("expect(x) failed");
	});

	test("duration is undefined when no run ran", () => {
		expect(
			toReportScenario({ ...outline, runs: [skippedRun] }).durationMs,
		).toBeUndefined();
	});
});

describe("toReportFeature", () => {
	test("keeps the feature's identity and counts, adapting its scenarios", () => {
		const f = toReportFeature({
			name: "Paging",
			file: "SearchByDealer/Paging.feature",
			status: "failed",
			counts: { passed: 0, failed: 1, skipped: 0 },
			scenarios: [outline],
		});
		expect(f).toMatchObject({
			name: "Paging",
			file: "SearchByDealer/Paging.feature",
			status: "failed",
			counts: { passed: 0, failed: 1, skipped: 0 },
		});
		expect(f.scenarios[0].steps).toHaveLength(3);
	});
});

describe("featureTitle", () => {
	test.each([
		["SearchByVin", "Search By Vin"],
		["VINLookup", "VIN Lookup"],
		["Search results pagination", "Search results pagination"],
		["Reset", "Reset"],
	])("%s → %s", (name, title) => {
		expect(featureTitle(name)).toBe(title);
	});
});

describe("formatClock", () => {
	test.each([
		[24, "0:24"],
		[725, "12:05"],
		[undefined, "—"],
		[Number.NaN, "—"],
	])("%s → %s", (seconds, label) => {
		expect(formatClock(seconds)).toBe(label);
	});
});

describe("errorOf", () => {
	test("prefers the failing step's error, else the run's own (a hook failure)", () => {
		expect(errorOf(failedRun)?.message).toBe(
			"expect(x) failed\nLocator: locator('#x')",
		);
		expect(errorOf({ ...failedRun, steps: [step(0)] })).toBeUndefined();
		expect(
			errorOf({ ...passedRun, error: { message: "hook failed" } })?.message,
		).toBe("hook failed");
	});
});

describe("runLabel", () => {
	test("joins the run id and how long ago it started; the date without a run id", () => {
		const at = new Date("2026-12-05T21:04:03Z");
		expect(runLabel("#482", at)).toMatch(
			/^#482 · (just now|\d+[mhd] ago|\w{3} \d+, \d{4})$/,
		);
		expect(runLabel(undefined, at)).not.toContain("#");
	});
});

describe("sumDurations", () => {
	test("sums what ran, undefined otherwise", () => {
		expect(sumDurations([100, undefined, 250])).toBe(350);
		expect(sumDurations([undefined, undefined])).toBeUndefined();
	});
});

describe("scenarioUrl", () => {
	test("is the feature page followed by the 1-based scenario index", () => {
		const folders: FolderNode[] = [
			{
				id: "f1",
				name: "SearchByDealer",
				features: [
					{ id: "a1", keyword: "Feature", name: "Search results pagination" },
				],
			},
		];
		const url = scenarioUrl(folders, { folderPath: [0], featureIndex: 0 }, 2);
		expect(url).toMatch(
			/^\/e2e\/features\/searchbydealer\/search-results-pagination\/scenarios\/3$/,
		);
	});
});
