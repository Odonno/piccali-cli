// @vitest-environment jsdom
import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/solid-router";
import { render, screen } from "@solidjs/testing-library";
import { SidebarProvider } from "@/components/ui/sidebar";
import { ThemeProvider } from "@/context/ThemeProvider";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { AppHeader } from "./AppHeader";

// jsdom has no matchMedia; the theme provider only reads `.matches` and listens for changes.
beforeEach(() => {
	vi.stubGlobal("matchMedia", () => ({
		matches: false,
		addEventListener: () => {},
		removeEventListener: () => {},
	}));
});

const renderHeader = () => {
	const router = createRouter({
		routeTree: createRootRoute(),
		history: createMemoryHistory(),
	});
	return render(() => (
		<ThemeProvider>
			<SidebarProvider>
				<RouterContextProvider router={router}>
					{() => <AppHeader />}
				</RouterContextProvider>
			</SidebarProvider>
		</ThemeProvider>
	));
};

describe("AppHeader", () => {
	test("loads the settings dialog on first open only", async () => {
		renderHeader();
		expect(screen.queryByRole("dialog")).toBeNull();

		screen.getByRole("button", { name: "Open settings" }).click();

		// The dialog is portalled to <body>, hence `screen` rather than the render result.
		const dialog = await screen.findByRole("dialog");
		expect(dialog.textContent).toContain("Settings");
	});
});
