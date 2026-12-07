import { createFileRoute } from "@tanstack/solid-router";
import { E2eReportPlaceholder } from "@/components/e2e/E2eReportPlaceholder";

export const Route = createFileRoute("/e2e/")({
	component: () => <E2eReportPlaceholder />,
});
