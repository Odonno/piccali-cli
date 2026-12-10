import * as v from "valibot";
import { describe, expect, test } from "vitest";
import fixture from "./__fixtures__/report.json";
import { ReportSchema } from "./report";

describe("ReportSchema", () => {
	test("parses the CLI's normalized report.json", () => {
		const report = v.parse(ReportSchema, fixture);
		expect(report.totals).toEqual({ passed: 16, failed: 3, skipped: 2 });
		expect(report.features).toHaveLength(4);
		expect(report.runId).toBe("#2381");
	});

	test("a scenario outline carries rows indexing its flattened steps", () => {
		const report = v.parse(ReportSchema, fixture);
		const outline = report.features
			.flatMap((f) => f.scenarios)
			.find((s) => s.rows?.some((r) => r.status === "failed"));
		expect(outline?.rows).toBeDefined();
		for (const row of outline?.rows ?? []) {
			for (const i of row.steps) {
				expect(outline?.steps[i]).toBeDefined();
			}
		}
	});

	test("a background has an empty name and no rows", () => {
		const report = v.parse(ReportSchema, fixture);
		const background = report.features
			.flatMap((f) => f.scenarios)
			.find((s) => s.name === "");
		expect(background?.rows).toBeUndefined();
		expect(background?.status).toBe("passed");
	});

	test("rejects a step without a status", () => {
		const bad = structuredClone(fixture);
		delete (bad.features[0].scenarios[0].steps[0] as Record<string, unknown>)
			.status;
		expect(v.safeParse(ReportSchema, bad).success).toBe(false);
	});

	test("rejects a non-ISO startedAt", () => {
		const bad = { ...structuredClone(fixture), startedAt: "yesterday" };
		expect(v.safeParse(ReportSchema, bad).success).toBe(false);
	});
});
