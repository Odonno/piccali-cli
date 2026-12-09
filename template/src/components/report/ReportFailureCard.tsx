import { X } from "@lucide/solid";
import { Show } from "solid-js";
import { keywordColor } from "@/constants/report";
import type { ReportFeature, ReportScenario } from "@/schemas/report";

type Props = {
	scenario: ReportScenario;
	feature: ReportFeature;
	/** Report feature page URL + anchor, so the card can deep-link to the scenario's steps. */
	href?: string;
};

/** A failed scenario on the overview: name, feature chip, first failed step, error, location, link. */
export const ReportFailureCard = (props: Props) => {
	const failed = () => props.scenario.steps.find((s) => s.status === "failed");
	const firstError = () => failed()?.error;

	return (
		<div
			class="flex w-full flex-col gap-2.25 border bg-card p-4"
			style={{
				"border-color":
					"color-mix(in srgb, var(--type-string) 22%, transparent)",
			}}
		>
			<div class="flex w-full items-center gap-2.5">
				<X class="size-3.5 shrink-0 text-type-string" />
				<span class="truncate text-sm font-semibold">
					{props.scenario.name || props.scenario.keyword}
				</span>
				<span class="h-px flex-1" />
				<span class="shrink-0 bg-secondary px-2 py-0.5 font-mono text-[11px] text-muted-foreground/80">
					{props.feature.name}
				</span>
			</div>

			<Show when={failed()} keyed>
				{(step) => (
					<div class="flex items-center gap-2">
						<span
							class="rounded px-2 py-0.5 font-mono text-[11px] font-bold"
							style={{
								color: keywordColor(step.keyword),
								"background-color": `color-mix(in srgb, ${keywordColor(step.keyword)} 10%, transparent)`,
							}}
						>
							{step.keyword.trim()}
						</span>
						<span class="font-mono text-xs text-muted-foreground">
							{step.text}
						</span>
					</div>
				)}
			</Show>

			<Show when={firstError()} keyed>
				{(error) => (
					<>
						<p class="font-mono text-[12.5px] text-type-string">
							{error.message}
						</p>
						<div class="flex w-full items-center gap-3">
							<Show when={error.location}>
								{(location) => (
									<span class="font-mono text-[11px] text-muted-foreground/60">
										{location()}
									</span>
								)}
							</Show>
						</div>
					</>
				)}
			</Show>

			<Show when={props.href}>
				{(href) => (
					<a
						href={href()}
						class="text-xs font-semibold text-primary hover:underline"
					>
						View steps →
					</a>
				)}
			</Show>
		</div>
	);
};
