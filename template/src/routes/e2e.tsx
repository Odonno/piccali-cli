import { createFileRoute, Outlet } from "@tanstack/solid-router";

/** Pathless layout so the overview and the feature pages share the `/e2e` prefix. */
export const Route = createFileRoute("/e2e")({
	component: () => <Outlet />,
});
