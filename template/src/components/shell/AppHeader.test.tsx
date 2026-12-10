// @vitest-environment jsdom

import { render, screen } from "@solidjs/testing-library";
import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/solid-router";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { SidebarProvider } from "@/components/ui/sidebar";
import { ThemeProvider } from "@/context/ThemeProvider";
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
		await vi.waitFor(
			() => {
				expect(document.querySelector('[role="dialog"]')).not.toBeNull();
			},
			{ timeout: 5000 },
		);
		// jsdom does not implement the native popover visibility used by UI SDK.
		const dialog = document.querySelector('[role="dialog"]');
		expect(dialog?.textContent).toContain("Settings");
		// Let UI SDK's post-paint modal work finish before jsdom is torn down.
		await new Promise((resolve) => setTimeout(resolve, 50));
	});
});
