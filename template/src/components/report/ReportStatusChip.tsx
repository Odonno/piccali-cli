import type { JSX } from "@solidjs/web";

import { STATUS_COLOR } from "@/constants/report";
import { cn } from "@/lib/utils";
import type { ReportStatus } from "@/schemas/report";

/** Mono uppercase status label (`FAILED`) in the status's tint and color. */
export const ReportStatusChip = (
	props: JSX.HTMLAttributes<HTMLSpanElement> & {
		status: ReportStatus;
		label?: string;
		size?: "sm" | "md";
	},
) => (
	<span
		{...props}
		class={cn(
			"inline-flex w-fit shrink-0 font-mono text-[10px] font-bold tracking-[0.5px] whitespace-nowrap",
			props.size === "md" ? "px-3 py-1" : "px-2.25 py-0.75",
			props.class,
		)}
		style={{
			color: STATUS_COLOR[props.status].text,
			"background-color": STATUS_COLOR[props.status].dimBg,
		}}
	>
		{props.label ?? props.status.toUpperCase()}
	</span>
);
