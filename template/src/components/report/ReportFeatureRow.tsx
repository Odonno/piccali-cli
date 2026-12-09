import { createLink } from "@tanstack/solid-router";
import { Dynamic } from "@solidjs/web";
import { For, Show } from "solid-js";
import { ReportStatusChip } from "@/components/report/ReportStatusChip";
import {
	STATUS_CARD_STYLE,
	STATUS_COLOR,
	STATUS_ICON,
} from "@/constants/report";
import {
	featureScore,
	formatDuration,
	statusSegments,
	type JoinedReportFeature,
} from "@/functions/report";
import { cn } from "@/lib/utils";
import type { ReportCounts } from "@/schemas/report";

const RowLink = createLink("a");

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

/** Sum of a feature's scenario durations; undefined when none ran. */
export const featureDuration = (f: JoinedReportFeature["report"]) => {
	const ran = f.scenarios.filter((s) => s.durationMs !== undefined);
	return ran.length === 0
		? undefined
		: ran.reduce((sum, s) => sum + (s.durationMs ?? 0), 0);
};

type Props = {
	joined: JoinedReportFeature;
	/** Path label under the name (data.json folder path, else the spec file). */
	pathLabel: string;
	/** Report feature page URL; undefined for an unmatched feature (row not clickable). */
	href?: string;
};

/**
 * One feature in the overview's list: status icon · name + path · mini bar ·
 * passed/total · duration · chip. Failed rows get a tinted border like the mockup.
 */
export const ReportFeatureRow = (props: Props) => {
	const f = () => props.joined.report;
	const Icon = () => STATUS_ICON[f().status];
	const duration = () => formatDuration(featureDuration(f()));
	const body = (
		<>
			<Dynamic
				component={Icon()}
				class="size-4 shrink-0"
				style={{ color: STATUS_COLOR[f().status].text }}
			/>
			<div class="flex min-w-0 flex-1 flex-col gap-0.75">
				<span class="truncate text-[13px] font-semibold">{f().name}</span>
				<span class="flex min-w-0 items-center gap-1.5 font-mono text-[11px] text-muted-foreground/60">
					<span class="truncate">{props.pathLabel}</span>
					<Show when={!props.joined.path}>
						<span class="shrink-0 bg-secondary px-1.5 py-px text-[11px] italic">
							not in this documentation
						</span>
					</Show>
				</span>
			</div>
			<StatusBar counts={f().counts} class="h-[5px] w-35 rounded-full" />
			<span class="w-9 shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">
				{featureScore(f())}
			</span>
			<span class="hidden w-12 shrink-0 text-right font-mono text-[11px] text-muted-foreground/60 md:inline">
				{duration()}
			</span>
			<ReportStatusChip status={f().status} />
		</>
	);
	const rowClass =
		"flex w-full items-center gap-3.5 border bg-card px-4 py-2.75 transition-colors";
	const style = () => STATUS_CARD_STYLE[f().status];

	return (
		<Show
			when={props.href}
			fallback={
				<div class={rowClass} style={style()}>
					{body}
				</div>
			}
		>
			{(href) => (
				<RowLink
					to={href()}
					class={cn(rowClass, "hover:bg-accent/50")}
					style={style()}
				>
					{body}
				</RowLink>
			)}
		</Show>
	);
};
