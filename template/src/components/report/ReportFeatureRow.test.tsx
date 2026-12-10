import { render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
// @vitest-environment jsdom
import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/solid-router";

import { describe, expect, test } from "vitest";
import type { ReportFeature } from "@/schemas/report";
import { ReportFeatureRow } from "./ReportFeatureRow";

// `createLink` and the breadcrumb need a router; a bare one with a memory history is enough.
const withRouter = (ui: () => JSX.Element) => {
	const router = createRouter({
		routeTree: createRootRoute(),
		history: createMemoryHistory(),
	});
	return render(() => (
		<RouterContextProvider router={router}>{ui}</RouterContextProvider>
	));
};

const feature = (over: Partial<ReportFeature> = {}): ReportFeature => ({
	name: "Contract filtering by category",
	file: "Search.spec.ts",
	status: "failed",
	counts: { passed: 6, failed: 2, skipped: 1 },
	scenarios: [
		{
			name: "A",
			keyword: "Scenario",
			status: "failed",
			durationMs: 1840,
			steps: [],
		},
	],
	...over,
});

describe("ReportFeatureRow", () => {
	test("shows passed/total, the status chip, a path and the duration", () => {
		const { container } = withRouter(() => (
			<ReportFeatureRow
				joined={{ report: feature() }}
				pathLabel="features/DisplayResults/"
			/>
		));
		expect(container.textContent).toContain("6/9");
		expect(container.textContent).toContain("FAILED");
		expect(container.textContent).toContain("features/DisplayResults/");
		expect(container.textContent).toContain("1.8s");
		// Not linked without an href.
		expect(container.querySelector("a")).toBeNull();
	});

	test("segments cover the full bar in proportion", () => {
		const { container } = withRouter(() => (
			<ReportFeatureRow
				joined={{
					report: feature(),
					path: { folderPath: [], featureIndex: 0 },
				}}
				pathLabel="x"
				href="/report/features/x"
			/>
		));
		const bar = container.querySelector(".bg-muted") as HTMLElement;
		const widths = [...bar.children].map((c) =>
			parseFloat((c as HTMLElement).style.width),
		);
		expect(widths).toHaveLength(3);
		expect(widths.reduce((a, b) => a + b, 0)).toBeCloseTo(100);
		expect(widths[0]).toBeCloseTo((6 / 9) * 100);
		expect(container.querySelector("a")?.getAttribute("href")).toBe(
			"/report/features/x",
		);
	});

	test("an unmatched feature says so and is not linked", () => {
		const { container } = withRouter(() => (
			<ReportFeatureRow
				joined={{
					report: feature({
						status: "passed",
						counts: { passed: 3, failed: 0, skipped: 0 },
					}),
				}}
				pathLabel="Ghost.spec.ts"
				href={undefined}
			/>
		));
		expect(container.textContent).toContain("not in this documentation");
		expect(container.textContent).toContain("PASSED");
	});
});
