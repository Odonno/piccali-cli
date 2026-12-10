import { Show } from "solid-js";
import { countClass } from "@/components/sidebar/folderTreeRow";
import { STATUS_COLOR } from "@/constants/report";
import { featureScore } from "@/functions/report";
import type { ReportFeature } from "@/schemas/report";

export const FeatureTreeCount = (props: {
	featureCount: number;
	reportFeature?: ReportFeature;
	highlighted: boolean;
}) => (
	<Show
		when={props.reportFeature}
		fallback={
			<Show when={props.featureCount > 0}>
				<span class={countClass(props.highlighted)}>{props.featureCount}</span>
			</Show>
		}
	>
		{(feature) => (
			<>
				<span class={countClass(props.highlighted)}>
					{featureScore(feature())}
				</span>
				<span
					class="size-1.5 shrink-0 rounded-full group-data-[collapsible=icon]:hidden"
					style={{ "background-color": STATUS_COLOR[feature().status].text }}
				/>
			</>
		)}
	</Show>
);
