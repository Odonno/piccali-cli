import { useSelector } from "@tanstack/solid-store";
import { CircleX } from "@lucide/solid";
import { createMemo, createSignal, For, Show } from "solid-js";
import { foldersAtom } from "@/atoms/state";
import { ReportFailureCard } from "@/components/report/ReportFailureCard";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { buildFeatureUrl } from "@/functions/feature";
import { plural, type JoinedReportFeature } from "@/functions/report";

type Props = {
	joined: JoinedReportFeature[];
	base: "/report/features" | "/e2e/features";
	scenarioHref?: (
		joined: JoinedReportFeature,
		index: number,
	) => string | undefined;
};

const FAILURE_LIMIT = 5;

export const ReportOverviewFailures = (props: Props) => {
	const folders = useSelector(foldersAtom);
	const [showAllFailures, setShowAllFailures] = createSignal(false);
	const failures = createMemo(() =>
		props.joined.flatMap((j) =>
			j.report.scenarios
				.filter((s) => s.status === "failed")
				.map((scenario) => ({ scenario, feature: j.report, path: j.path })),
		),
	);
	const visibleFailures = createMemo(() =>
		showAllFailures() ? failures() : failures().slice(0, FAILURE_LIMIT),
	);
	const failureHref = (j: JoinedReportFeature, index: number) =>
		props.scenarioHref
			? props.scenarioHref(j, index)
			: j.path
				? `${buildFeatureUrl(folders(), j.path, props.base)}#scenario-${index}`
				: undefined;

	return (
		<Show when={failures().length > 0}>
			<section class="flex flex-col gap-3">
				<SectionHeader
					icon={CircleX}
					label="Failed Scenarios"
					count={failures().length}
				/>
				<div class="flex flex-col gap-2">
					<For each={visibleFailures()}>
						{({ scenario, feature, path }) => {
							const index = feature.scenarios.indexOf(scenario);
							return (
								<ReportFailureCard
									scenario={scenario}
									feature={feature}
									href={failureHref({ report: feature, path }, index)}
								/>
							);
						}}
					</For>
					<Show when={failures().length > visibleFailures().length}>
						<button
							type="button"
							onClick={() => setShowAllFailures(true)}
							class="flex w-fit items-center gap-2 p-1 text-xs text-muted-foreground/60 italic hover:text-muted-foreground"
						>
							{failures().length - visibleFailures().length} more{" "}
							{plural(failures().length - visibleFailures().length, "failure")}
						</button>
					</Show>
				</div>
			</section>
		</Show>
	);
};
