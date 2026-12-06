import { describe, expect, test } from "vitest";
import * as v from "valibot";
import { MetadataSchema } from "./metadata";

const base = { createdAt: "2026-01-01T00:00:00.000Z" };

describe("MetadataSchema testReport", () => {
	test("absent → undefined: the viewer hides the Test report section", () => {
		const metadata = v.parse(MetadataSchema, base);
		expect(metadata.testReport).toBeUndefined();
		expect("testReport" in metadata).toBe(false);
	});

	test("present with only a runId", () => {
		const metadata = v.parse(MetadataSchema, {
			...base,
			testReport: { runId: "#2381" },
		});
		expect(metadata.testReport).toEqual({ runId: "#2381" });
	});

	test("present and empty still counts as present", () => {
		const metadata = v.parse(MetadataSchema, { ...base, testReport: {} });
		expect(metadata.testReport).toEqual({});
	});
});
