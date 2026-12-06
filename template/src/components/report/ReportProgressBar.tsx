import { For, Show } from "solid-js";
import { StatusBar } from "@/components/report/ReportFeatureRow";
import { STATUS_COLOR } from "@/constants/report";
import type { ReportCounts, ReportStatus } from "@/schemas/report";

/** 8px stacked bar with a `N passed · N failed · N skipped` legend (zero parts hidden). */
export const ReportProgressBar = (props: { counts: ReportCounts }) => {
	const parts = () =>
		(["passed", "failed", "skipped"] as const).map((status) => ({
			status: status as ReportStatus,
			count: props.counts[status],
		}));
	return (
		<div class="flex w-full flex-col gap-2">
			<StatusBar counts={props.counts} class="h-2 w-full rounded-full" />
			<div class="flex flex-wrap items-center gap-x-5 gap-y-1">
				<For each={parts()}>
					{(part) => (
						<Show when={part.count > 0}>
							<span class="flex items-center gap-1.5 text-xs text-muted-foreground">
								<span
									class="size-1.75 rounded-full"
									style={{ "background-color": STATUS_COLOR[part.status].text }}
								/>
								{part.count} {part.status}
							</span>
						</Show>
					)}
				</For>
			</div>
		</div>
	);
};
