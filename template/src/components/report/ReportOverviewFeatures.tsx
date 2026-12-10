import { useSelector } from "@tanstack/solid-store";
import { ListChecks } from "@lucide/solid";
import { createMemo, createSignal, For, Show } from "solid-js";
import { foldersAtom } from "@/atoms/state";
import { ReportFeatureRow } from "@/components/report/ReportFeatureRow";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { buildCrumbsIn, buildFeatureUrl } from "@/functions/feature";
import { bySeverity, type JoinedReportFeature } from "@/functions/report";
import { cn } from "@/lib/utils";
import type { FolderNode } from "@/schemas/data";

type Filter = "all" | "failed" | "skipped";

type Props = {
	joined: JoinedReportFeature[];
	base: "/report/features" | "/e2e/features";
};

const REPORT_FEATURE_LIMIT = 8;

const pathLabelOf = (folders: FolderNode[], joined: JoinedReportFeature) => {
	if (!joined.path) return joined.report.file;
	const crumbs = buildCrumbsIn("/features", folders, joined.path.folderPath);
	return `${crumbs.map((c) => c.label).join("/")}/`;
};

export const ReportOverviewFeatures = (props: Props) => {
	const folders = useSelector(foldersAtom);
	const [filter, setFilter] = createSignal<Filter>("all");
	const [showAllFeatures, setShowAllFeatures] = createSignal(false);
	const features = createMemo(() =>
		[...props.joined].sort((a, b) => bySeverity(a.report, b.report)),
	);
	const failedCount = createMemo(
		() => features().filter((j) => j.report.status === "failed").length,
	);
	const skippedCount = createMemo(
		() => features().filter((j) => j.report.counts.skipped > 0).length,
	);
	const visibleFeatures = createMemo(() => {
		const list = features().filter((j) => {
			switch (filter()) {
				case "failed":
					return j.report.status === "failed";
				case "skipped":
					return j.report.counts.skipped > 0;
				default:
					return true;
			}
		});
		return showAllFeatures() ? list : list.slice(0, REPORT_FEATURE_LIMIT);
	});
	const hiddenFeatures = createMemo(
		() => features().length - (showAllFeatures() ? 0 : REPORT_FEATURE_LIMIT),
	);

	return (
		<section class="flex flex-col gap-3">
			<SectionHeader
				icon={ListChecks}
				label="Feature Results"
				count={props.joined.length}
			/>
			<div class="flex flex-wrap items-center gap-2">
				<For
					each={[
						{ key: "all" as Filter, label: `All (${features().length})` },
						{
							key: "failed" as Filter,
							label: `Failed (${failedCount()})`,
						},
						{
							key: "skipped" as Filter,
							label: `Has skips (${skippedCount()})`,
						},
					]}
				>
					{(pill) => (
						<button
							type="button"
							aria-pressed={filter() === pill.key ? "true" : "false"}
							onClick={() => setFilter(pill.key)}
							class={cn(
								"h-8 rounded-md border px-3.5 font-mono text-xs transition-opacity",
								filter() === pill.key && "bg-secondary font-semibold",
								filter() !== pill.key && "opacity-40",
							)}
						>
							{pill.label}
						</button>
					)}
				</For>
			</div>
			<div class="flex flex-col gap-2">
				<For each={visibleFeatures()}>
					{(j) => (
						<ReportFeatureRow
							joined={j}
							pathLabel={pathLabelOf(folders(), j)}
							href={
								j.path
									? buildFeatureUrl(folders(), j.path, props.base)
									: undefined
							}
						/>
					)}
				</For>
				<Show when={hiddenFeatures() > 0}>
					<button
						type="button"
						onClick={() => setShowAllFeatures(true)}
						class="flex w-fit items-center gap-2 p-1 text-xs text-muted-foreground/60 italic hover:text-muted-foreground"
					>
						{hiddenFeatures()} more feature{hiddenFeatures() !== 1 ? "s" : ""}
					</button>
				</Show>
			</div>
		</section>
	);
};
