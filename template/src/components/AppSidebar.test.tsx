// @vitest-environment jsdom
import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/solid-router";
import { render, screen } from "@solidjs/testing-library";
import type { Atom } from "@tanstack/store";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { SidebarProvider } from "@/components/ui/sidebar";
import { metadataAtom } from "@/atoms/state";
import type { PiccaliMetadata } from "@/schemas/metadata";
import { AppSidebar } from "./AppSidebar";

// The real atoms resolve once per module (async singletons); a plain settable atom lets each
// test provide its own metadata.
vi.mock("@/atoms/state", async (importOriginal) => {
	const { createAtom } = await import("@tanstack/store");
	const actual = await importOriginal<typeof import("@/atoms/state")>();
	return { ...actual, metadataAtom: createAtom<PiccaliMetadata | null>(null) };
});

// jsdom cannot fetch the dev fixtures; an empty document is all the sidebar needs.
vi.mock("@/functions/loadJson", () => ({
	loadJson: async (id: string) =>
		id === "piccali-data"
			? { folders: [] }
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

/** The import keeps the real (read-only) type; at runtime it is the settable atom from the mock above. */
const setMetadata = (version?: string) =>
	(metadataAtom as Atom<PiccaliMetadata | null>).set({
		title: "Docs",
		version,
		createdAt: new Date(),
		styles: [],
		scripts: [],
		features: { scenarioOutlineImprovements: false },
	});

const renderSidebar = () => {
	const router = createRouter({
		routeTree: createRootRoute(),
		history: createMemoryHistory(),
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
	test("shows the repository link and version from metadata", async () => {
		setMetadata("0.15.0");
		renderSidebar();

		const link = await screen.findByRole("link", { name: /piccali-cli/ });
		expect(link.getAttribute("href")).toBe(
			"https://github.com/Odonno/piccali-cli",
		);
		expect(link.getAttribute("target")).toBe("_blank");
		expect(link.textContent).toContain("Odonno/piccali-cli");
		expect(link.textContent).toContain("v0.15.0");
	});

	test("hides the branding footer when metadata has no version", () => {
		setMetadata();
		renderSidebar();

		// The sidebar itself rendered (desktop + mobile copies); only the branding footer is missing.
		expect(screen.getAllByText("Features").length).toBeGreaterThan(0);
		expect(screen.queryByRole("link", { name: /piccali-cli/ })).toBeNull();
	});
});
