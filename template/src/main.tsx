import {
	createHashHistory,
	createRouter,
	RouterProvider,
} from "@tanstack/solid-router";
import { render } from "@solidjs/web";
import "./index.css";
import { ThemeProvider } from "@/context/ThemeProvider.tsx";
import { routeTree } from "./routeTree.gen";

const raw = document.querySelector("base")?.getAttribute("href") ?? "/";
const basepath = raw.endsWith("/") ? raw.slice(0, -1) || "/" : raw;

const router = createRouter({
	routeTree,
	basepath,
	// file:// pages cannot pushState a new path (SecurityError), so the self-contained single-file output navigates through the hash instead.
	history: location.protocol === "file:" ? createHashHistory() : undefined,
});

declare module "@tanstack/solid-router" {
	interface Register {
		router: typeof router;
	}
}

// biome-ignore lint/style/noNonNullAssertion: should exist
const root = document.getElementById("root")!;
render(
	() => (
		<ThemeProvider>
			<RouterProvider router={router} />
		</ThemeProvider>
	),
	root,
);
