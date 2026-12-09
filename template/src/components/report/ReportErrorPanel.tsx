import { MapPin } from "@lucide/solid";
import { Show } from "solid-js";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import { STATUS_COLOR } from "@/constants/report";
import type { E2eReportError } from "@/schemas/e2eReport";
import type { ReportError } from "@/schemas/report";

/** Vitest's `AssertionError: …` and Playwright's `Error: expect(…)` → `ASSERTION ERROR`; any other `Type: …` prefix → that type; nothing → `ERROR`. */
export const errorTypeLabel = (message: string): string => {
	if (/^Error: expect\(/.test(message)) return "ASSERTION ERROR";
	const match = message.match(/^([A-Za-z][\w ]*?):\s/);
	return match
		? match[1].replace(/(?<=[a-z])(?=[A-Z])/g, " ").toUpperCase()
		: "ERROR";
};

/** A failed step's error: type chip, location, the (first-line) message and, when the report has them (Playwright), Expected / Received. */
export const ReportErrorPanel = (props: {
	error: ReportError & Pick<E2eReportError, "expected" | "received">;
}) => (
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
		<Show
			when={
				props.error.expected !== undefined || props.error.received !== undefined
			}
		>
			<div class="flex flex-wrap items-center gap-3 font-mono">
				<span class="text-[11px] text-muted-foreground/60">Expected</span>
				<span
					class="text-xs font-bold"
					style={{ color: STATUS_COLOR.passed.text }}
				>
					{props.error.expected ?? "—"}
				</span>
				<span class="h-3.5 w-px bg-border" />
				<span class="text-[11px] text-muted-foreground/60">Received</span>
				<span
					class="text-xs font-bold"
					style={{ color: STATUS_COLOR.failed.text }}
				>
					{props.error.received ?? "—"}
				</span>
			</div>
		</Show>
	</div>
);
