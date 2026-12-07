import { Show } from "solid-js";

/** Stands in for the E2E report pages until the overview and feature views land (next step). */
export const E2eReportPlaceholder = (props: { feature?: string }) => (
	<div class="page-frame flex h-64 flex-col items-center justify-center gap-1 text-center text-muted-foreground">
		<span class="text-sm font-semibold text-foreground">
			<Show when={props.feature} fallback="E2E report">
				{(feature) => <>{feature()}</>}
			</Show>
		</span>
		<span class="text-[13px]">
			The E2E report view is coming in the next step; the data is in
			`e2e-report.json`.
		</span>
	</div>
);
