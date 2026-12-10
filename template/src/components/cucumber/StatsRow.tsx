import { BookOpen, FileText, ListChecks } from "@lucide/solid";
import { Link } from "@tanstack/solid-router";
import type { Component } from "solid-js";
import { Show } from "solid-js";
import { StatCard } from "@/components/shared/StatCard";

type StatsRowProps = {
	files: number;
	scenarios: number;
	outlines: number;
	stepDefinitions: number;
	/** Where the step definitions card links, when the target lists them (the global /steps page). */
	stepsHref?: string;
};

/** Names the metric only: the big value already carries the count. */
const plural = (count: number, singular: string) =>
	count === 1 ? singular : `${singular}s`;

/** The feature files / scenarios / step definitions cards, shared by the overview and folder pages. */
export const StatsRow: Component<StatsRowProps> = (props) => (
	<div class="grid grid-cols-1 gap-5 sm:grid-cols-3">
		<StatCard
			icon={<FileText class="size-4.25" />}
			value={props.files}
			label={plural(props.files, "feature file")}
		/>

		<StatCard
			icon={<ListChecks class="size-4.25" />}
			value={props.scenarios}
			label={plural(props.scenarios, "scenario")}
		>
			<p class="text-[13px] text-muted-foreground">
				{plural(props.scenarios, "scenario")}
				<Show when={props.outlines > 0}>
					{" "}
					<span class="text-foreground/50">
						({props.outlines} {plural(props.outlines, "outline")})
					</span>
				</Show>
			</p>
		</StatCard>

		<StatCard
			icon={<BookOpen class="size-4.25" />}
			value={props.stepDefinitions}
			label="step definitions"
		>
			<Show
				when={props.stepsHref}
				fallback={
					<p class="text-[13px] text-muted-foreground">step definitions</p>
				}
			>
				{(href) => (
					<Link
						to={href()}
						class="text-[13px] text-primary underline-offset-4 hover:underline"
					>
						step definitions — view all
					</Link>
				)}
			</Show>
		</StatCard>
	</div>
);
