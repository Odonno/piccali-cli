import type { JSX, ParentProps } from "solid-js";
import { Show } from "solid-js";

export const StatCard = (
	props: ParentProps<{ icon: JSX.Element; value: number; label: string }>,
) => (
	<div class="flex flex-col gap-4 rounded-xl border bg-card px-5 py-5">
		<div class="size-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 text-primary">
			{props.icon}
		</div>
		<div class="min-w-0">
			<div class="text-3xl font-bold tabular-nums tracking-tight leading-none">
				{props.value}
			</div>
			<div class="mt-2">
				<Show
					when={props.children}
					fallback={<p class="text-sm text-muted-foreground">{props.label}</p>}
				>
					{props.children}
				</Show>
			</div>
		</div>
	</div>
);
