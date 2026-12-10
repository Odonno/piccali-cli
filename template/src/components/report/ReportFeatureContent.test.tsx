import { render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
// @vitest-environment jsdom
import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/solid-router";

import { v4 as uuidv4 } from "uuid";

// `createLink` and the breadcrumb need a router; a bare one with a memory history is enough.
const withRouter = (ui: () => JSX.Element, initialEntry = "/") => {
	const router = createRouter({
		routeTree: createRootRoute(),
		history: createMemoryHistory({ initialEntries: [initialEntry] }),
	});
	return render(() => (
		<RouterContextProvider router={router}>{ui}</RouterContextProvider>
	));
};

import { describe, expect, test } from "vitest";
import type { Feature, Scenario } from "@/schemas/data";
import type { ReportFeature } from "@/schemas/report";
import { ReportFeatureContent } from "./ReportFeatureContent";

const step = (text: string, type: "Given" | "When" | "Then" = "When") => ({
	id: uuidv4(),
	keyword: type,
	type,
	text,
});

const outline: Scenario = {
	id: uuidv4(),
	keyword: "Scenario Outline",
	name: "Search",
	steps: [
		step("I type <q>"),
		step("I see <n> results", "Then"),
		step("never reached", "Then"),
	],
	examples: [
		{
			keyword: "Examples",
			table: {
				header: ["q", "n"],
				rows: [
					["a", "1"],
					["b", "2"],
				],
			},
		},
	],
};
const feature: Feature = {
	id: uuidv4(),
	keyword: "Feature",
	name: "Search by dealer name",
	scenarios: [outline],
};

const report: ReportFeature = {
	name: "Search by dealer name",
	file: "Search.spec.ts",
	status: "failed",
	counts: { passed: 1, failed: 1, skipped: 0 },
	scenarios: [
		{
			name: "Search",
			keyword: "Scenario Outline",
			status: "failed",
			durationMs: 100,
			steps: [
				{ index: 0, keyword: "When", text: 'I type "a"', status: "passed" },
				{
					index: 1,
					keyword: "Then",
					text: 'I see "1" results',
					status: "passed",
				},
				{ index: 0, keyword: "When", text: 'I type "b"', status: "passed" },
				{
					index: 1,
					keyword: "Then",
					text: 'I see "2" results',
					status: "failed",
					error: { message: "AssertionError: boom" },
				},
			],
			rows: [
				{ status: "passed", durationMs: 40, steps: [0, 1] },
				{ status: "failed", durationMs: 60, steps: [2, 3] },
			],
		},
	],
};

const renderPage = (
	f: Feature = feature,
	r: ReportFeature = report,
	hash?: string,
) =>
	withRouter(
		() => (
			<ReportFeatureContent
				feature={f}
				path={{ folderPath: [], featureIndex: 0 }}
				report={r}
				runId="#2381"
				folders={[{ name: "features", features: [f] }]}
			/>
		),
		hash === undefined ? "/" : `/#${hash}`,
	).container;

const passed: ReportFeature = {
	...report,
	status: "passed",
	counts: { passed: 1, failed: 0, skipped: 0 },
	scenarios: [
		{
			...report.scenarios[0],
			status: "passed",
			steps: report.scenarios[0].steps.map((s) => ({
				...s,
				status: "passed" as const,
			})),
			rows: report.scenarios[0].rows?.map((row) => ({
				...row,
				status: "passed" as const,
			})),
		},
	],
};

describe("ReportFeatureContent", () => {
	test("an outline renders one step list per row with the row's values highlighted", () => {
		const c = renderPage();
		expect(c.textContent).toContain("Row 1");
		expect(c.textContent).toContain("Row 2");
		// Substituted by the report text? No: examples line up, so vars highlight the raw text.
		expect(c.textContent).toContain("I type");
		expect(c.querySelectorAll(".text-violet-600").length).toBeGreaterThan(0);
	});

	test("steps after a failure in the same row show as not run", () => {
		const c = renderPage();
		const dashed = c.querySelectorAll("svg.lucide-circle-dashed");
		// Row 1 never reports step 2 either (rows only cover steps 0–1 of the data block? they do: index 2 is never reported).
		expect(dashed.length).toBe(2);
	});

	test("a failed step gets an error panel with the message", () => {
		const c = renderPage();
		expect(c.textContent).toContain("ASSERTION ERROR");
		expect(c.textContent).toContain("AssertionError: boom");
	});

	test("when examples do not line up with rows, the report's substituted text is shown and nothing is highlighted", () => {
		const misaligned: Feature = {
			...feature,
			scenarios: [
				{
					...outline,
					examples: [
						{
							keyword: "Examples",
							table: { header: ["q", "n"], rows: [["only", "1"]] },
						},
					],
				},
			],
		};
		const c = renderPage(misaligned);
		expect(c.textContent).toContain('I type "a"');
		expect(c.querySelectorAll(".text-violet-600")).toHaveLength(0);
	});

	test("a report block outside data.json falls back to the report's own steps (bounds-safe)", () => {
		const bare: Feature = { ...feature, scenarios: [] };
		const c = renderPage(bare);
		expect(c.textContent).toContain('I type "b"');
		expect(c.textContent).not.toContain("never reached");
	});

	test("the #scenario-N card is highlighted and starts expanded", () => {
		// jsdom mis-parses the "#scenario-0 button" selector, so scope by hand.
		const card = (c: HTMLElement) => c.querySelector("#scenario-0");
		const expandState = (c: HTMLElement) =>
			card(c)?.querySelector("button")?.getAttribute("aria-expanded");
		// A passed scenario starts folded; the deep-linked one does not.
		expect(expandState(renderPage(feature, passed))).toBe("false");
		const c = renderPage(feature, passed, "scenario-0");
		expect(expandState(c)).toBe("true");
		expect(card(c)?.className).toContain("ring-2");
	});
});
