import type { JSX } from "@solidjs/web";
import type { ParentProps } from "solid-js";
import { Show } from "solid-js";

export const StatCard = (
	props: ParentProps<{
		icon: JSX.Element;
		/** A count, or a pre-formatted value such as a duration ("14.2s"). */
		value: number | string;
		label: string;
		/** Icon tint; defaults to primary. Report cards pass their status color. */
		color?: string;
	}>,
) => (
	<div class="flex flex-col gap-4 rounded-xl border bg-card p-5.5">
		<div
			class="flex size-8.5 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
			style={
				props.color
					? {
							color: props.color,
							"background-color": `color-mix(in srgb, ${props.color} 12%, transparent)`,
						}
					: undefined
			}
		>
			{props.icon}
		</div>
		<div class="min-w-0">
			<div class="text-[34px] font-bold leading-none tracking-tight tabular-nums">
				{props.value}
			</div>
			<div class="mt-2">
				<Show
					when={props.children}
					fallback={
						<p class="text-[13px] text-muted-foreground">{props.label}</p>
					}
				>
					{props.children}
				</Show>
			</div>
		</div>
	</div>
);
