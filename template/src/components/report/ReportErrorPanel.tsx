import { MapPin } from "lucide-solid";
import { Show } from "solid-js";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import type { ReportError } from "@/schemas/report";

/** `AssertionError: …` → `ASSERTION ERROR`; anything without a `Type:` prefix → `ERROR`. */
export const errorTypeLabel = (message: string): string => {
	const match = message.match(/^([A-Za-z][\w ]*?):\s/);
	return match
		? match[1].replace(/(?<=[a-z])(?=[A-Z])/g, " ").toUpperCase()
		: "ERROR";
};

/** A failed step's error: type chip, location, and the (first-line) message. No Expected/Received — not in the data. */
export const ReportErrorPanel = (props: { error: ReportError }) => (
	<div
		class="col-span-full flex flex-col gap-2.5 rounded-[6px] border px-3.5 py-3"
		style={{
			"background-color": `color-mix(in srgb, var(--type-string) 6%, transparent)`,
			"border-color": `color-mix(in srgb, var(--type-string) 19%, transparent)`,
		}}
	>
		<div class="flex w-full items-center gap-2.5">
			<ReportStatusChip
				status="failed"
				label={errorTypeLabel(props.error.message)}
			/>
			<span class="h-px flex-1" />
			<Show when={props.error.location}>
				{(location) => (
					<>
						<MapPin class="size-2.75 shrink-0 text-muted-foreground/60" />
						<span class="font-mono text-[11px] text-muted-foreground/60">
							{location()}
						</span>
					</>
				)}
			</Show>
		</div>
		<p class="w-full font-mono text-[12.5px] whitespace-pre-wrap text-type-string">
			{props.error.message}
		</p>
	</div>
);
