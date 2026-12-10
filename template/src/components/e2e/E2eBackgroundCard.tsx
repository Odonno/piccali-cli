import { Dynamic } from "@solidjs/web";
import { createMemo } from "solid-js";
import { StepList, type StepStatus } from "@/components/cucumber/StepList";
import {
	STATUS_CARD_STYLE,
	STATUS_COLOR,
	STATUS_ICON,
} from "@/constants/report";
import type { Step } from "@/schemas/data";
import type { E2eReportBackground } from "@/schemas/e2eReport";

export const E2eBackgroundCard = (props: {
	background: E2eReportBackground;
	steps: Step[];
}) => {
	const statuses = createMemo(
		() =>
			new Map<number, StepStatus>(
				props.background.steps.map((step) => [
					step.index,
					{ status: step.status },
				]),
			),
	);
	const Icon = () => STATUS_ICON[props.background.status];
	return (
		<div
			class="flex flex-col gap-3 border bg-card p-4.5"
			style={STATUS_CARD_STYLE[props.background.status]}
		>
			<div class="flex w-full items-center gap-2.5">
				<Dynamic
					component={Icon()}
					class="size-4 shrink-0"
					style={{ color: STATUS_COLOR[props.background.status].text }}
				/>
				<span class="text-[15px] font-semibold">Background</span>
				<span class="bg-secondary px-2 py-px text-[11px] text-muted-foreground italic">
					runs before each scenario
				</span>
			</div>
			<div class="pl-[18px]">
				<StepList steps={props.steps} statuses={statuses()} />
			</div>
		</div>
	);
};
