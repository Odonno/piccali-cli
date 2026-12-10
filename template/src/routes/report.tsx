import { createFileRoute, Outlet } from "@tanstack/solid-router";

/** Pathless layout so the overview and the feature pages share the `/report` prefix. */
export const Route = createFileRoute("/report")({
	component: () => <Outlet />,
});
