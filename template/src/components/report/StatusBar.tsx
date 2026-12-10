import { For, Show } from "solid-js";
import { STATUS_COLOR } from "@/constants/report";
import { statusSegments } from "@/functions/report";
import { cn } from "@/lib/utils";
import type { ReportCounts } from "@/schemas/report";

/** Horizontal stacked bar of passed/failed/skipped shares; `null` (no scenarios) renders a muted track. */
export const StatusBar = (props: { counts: ReportCounts; class?: string }) => {
	const segments = () => statusSegments(props.counts);
	const parts = () =>
		(["passed", "failed", "skipped"] as const).map((k) => ({
			status: k,
			width: segments()?.[k] ?? 0,
		}));
	return (
		<div class={cn("flex shrink-0 overflow-hidden bg-muted", props.class)}>
			<For each={parts()}>
				{(part) => (
					<Show when={part.width > 0}>
						<span
							class="h-full"
							style={{
								width: `${part.width * 100}%`,
								"background-color": STATUS_COLOR[part.status].text,
							}}
						/>
					</Show>
				)}
			</For>
		</div>
	);
};
