// @vitest-environment jsdom

import { render, screen } from "@solidjs/testing-library";
import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/solid-router";
import type { Atom } from "@tanstack/store";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { e2eReportAtom, metadataAtom, reportAtom } from "@/atoms/state";
import { SidebarProvider } from "@/components/ui/sidebar";
import type { E2eReport } from "@/schemas/e2eReport";
import type { PiccaliMetadata } from "@/schemas/metadata";
import type { Report } from "@/schemas/report";
import { AppSidebar } from "./AppSidebar";

// The real atoms resolve once per module (async singletons); plain settable atoms let each
// test provide its own metadata and reports.
vi.mock("@/atoms/state", async (importOriginal) => {
	const { createAtom } = await import("@tanstack/store");
	const actual = await importOriginal<typeof import("@/atoms/state")>();
	return {
		...actual,
		metadataAtom: createAtom<PiccaliMetadata | null>(null),
		reportAtom: createAtom<Report | null>(null),
		e2eReportAtom: createAtom<E2eReport | null>(null),
	};
});

// jsdom cannot fetch the dev fixtures; an empty document is all the sidebar needs.
vi.mock("@/functions/loadJson", () => ({
	loadJson: async (id: string) =>
		id === "piccali-data"
			? { folders: [] }
			: id === "piccali-report" || id === "piccali-e2e-report"
				? null
				: { createdAt: "2026-01-01T00:00:00.000Z" },
}));

// jsdom has no matchMedia; the sidebar provider only reads `.matches` and listens for changes.
beforeEach(() => {
	vi.stubGlobal("matchMedia", () => ({
		matches: false,
		addEventListener: () => {},
		removeEventListener: () => {},
	}));
});

type Metadata = PiccaliMetadata;

/** The import keeps the real (read-only) type; at runtime it is the settable atom from the mock above. */
const setMetadata = (
	version?: string,
	reports: Pick<Metadata, "testReport" | "e2eReport"> = {},
) =>
	(metadataAtom as Atom<PiccaliMetadata | null>).set({
		title: "Docs",
		version,
		createdAt: new Date(),
		styles: [],
		scripts: [],
		features: { scenarioOutlineImprovements: false },
		...reports,
	});

const renderSidebar = (path = "/") => {
	const router = createRouter({
		routeTree: createRootRoute(),
		history: createMemoryHistory({ initialEntries: [path] }),
	});
	return render(() => (
		<SidebarProvider>
			<RouterContextProvider router={router}>
				{() => <AppSidebar />}
			</RouterContextProvider>
		</SidebarProvider>
	));
};

describe("AppSidebar", () => {
	test.each([
		["/", "Features", "data-active:[&>svg]:text-primary"],
		["/report", "Test Report", "data-active:[&>svg]:text-type-number"],
		["/e2e", "E2E Report", "data-active:[&>svg]:text-violet-600"],
	])("colors the selected %s mode icon", (path, label, activeClass) => {
		setMetadata(undefined, { testReport: {}, e2eReport: {} });
		renderSidebar(path);

		const links = screen.getAllByRole("link", { name: new RegExp(label) });
		const selected = links.find((link) => link.hasAttribute("data-active"));
		expect(selected?.className).toContain(activeClass);
		for (const link of links.filter((link) => link !== selected)) {
			expect(link.className).toContain("[&>svg]:text-muted-foreground/60");
		}
	});

	test("shows the repository link and version from metadata", async () => {
		setMetadata("0.15.0");
		renderSidebar();

		const [link] = await screen.findAllByRole("link", { name: /piccali-cli/ });
		expect(link.getAttribute("href")).toBe(
			"https://github.com/Odonno/piccali-cli",
		);
		expect(link.getAttribute("target")).toBe("_blank");
		expect(link.textContent).toContain("Odonno/piccali-cli");
		expect(link.textContent).toContain("v0.15.0");
	});

	test("without metadata.testReport there is no Test report row", () => {
		setMetadata();
		renderSidebar();

		expect(screen.queryByText("Test Report")).toBeNull();
	});

	test("with metadata.testReport the row links to /report and shows the run id", () => {
		setMetadata(undefined, { testReport: { runId: "#2381" } });
		renderSidebar();

		// The sidebar renders twice (desktop + mobile copies); both carry the row.
		const links = screen.getAllByRole("link", { name: /Test Report/ });
		expect(links.length).toBeGreaterThan(0);
		for (const link of links) {
			expect(link.getAttribute("href")).toBe("/report");
			expect(link.textContent).toContain("#2381");
		}
	});

	test("without a run id the row shows the failed count once the report is loaded", () => {
		setMetadata(undefined, { testReport: {} });
		(reportAtom as Atom<Report | null>).set({
			startedAt: "2026-01-01T00:00:00.000Z",
			totals: { passed: 1, failed: 3, skipped: 0 },
			features: [],
		});
		renderSidebar();

		expect(screen.getAllByText("3 failures").length).toBeGreaterThan(0);
	});

	test("without metadata.e2eReport there is no E2E report row", () => {
		setMetadata();
		renderSidebar();

		expect(screen.queryByText("E2E Report")).toBeNull();
	});

	test("with metadata.e2eReport the row links to /e2e and shows the failed count", () => {
		setMetadata(undefined, { e2eReport: {} });
		(e2eReportAtom as Atom<E2eReport | null>).set({
			startedAt: "2026-01-01T00:00:00.000Z",
			totals: { passed: 4, failed: 1, skipped: 2 },
			features: [],
		});
		renderSidebar();

		const links = screen.getAllByRole("link", { name: /E2E Report/ });
		expect(links.length).toBeGreaterThan(0);
		for (const link of links) {
			expect(link.getAttribute("href")).toBe("/e2e");
			expect(link.textContent).toContain("1 failure");
		}
	});

	test("with a run id the E2E row shows it instead of the failed count", () => {
		setMetadata(undefined, { e2eReport: { runId: "#482" } });
		(e2eReportAtom as Atom<E2eReport | null>).set({
			startedAt: "2026-01-01T00:00:00.000Z",
			totals: { passed: 0, failed: 9, skipped: 0 },
			features: [],
		});
		renderSidebar();

		expect(screen.getAllByText("#482").length).toBeGreaterThan(0);
		expect(screen.queryByText("9 failures")).toBeNull();
	});

	test("hides the branding footer when metadata has no version", () => {
		setMetadata();
		renderSidebar();

		// The sidebar itself rendered (desktop + mobile copies); only the branding footer is missing.
		expect(screen.getAllByText("Features").length).toBeGreaterThan(0);
		expect(screen.queryByRole("link", { name: /piccali-cli/ })).toBeNull();
	});
});
