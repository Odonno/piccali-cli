import { createFileRoute, Link } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { BookOpen, FileText, ListChecks, TriangleAlert } from "lucide-solid";
import { Show } from "solid-js";
import { scenarioImprovementsAtom } from "@/atoms/scenarioImprovements";
import {
	featuresAtom,
	scenarioOutlinesAtom,
	scenariosAtom,
	uniqueStepsAtom,
} from "@/atoms/state";
import { StatCard } from "@/components/StatCard";

const IndexPage = () => {
	const uniqueSteps = useSelector(uniqueStepsAtom);
	const features = useSelector(featuresAtom);
	const scenarios = useSelector(scenariosAtom);
	const outlines = useSelector(scenarioOutlinesAtom);
	const improvements = useSelector(scenarioImprovementsAtom);

	const scenariosMatchingOutline = () =>
		improvements().filter((i) => i.outlineId !== undefined).length;
	const scenariosGroupableIntoOutline = () =>
		improvements().filter((i) => i.outlineId === undefined).length;
	const totalWarnings = () => improvements().length;
	const hasWarnings = () => totalWarnings() > 0;

	return (
		<div class="max-w-4xl mx-auto px-6 py-10">
			<div class="mb-8">
				<h1 class="text-2xl font-bold tracking-tight">Overview</h1>
				<p class="text-muted-foreground text-sm mt-1">
					A summary of all feature files in this project.
				</p>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
				<StatCard
					icon={<FileText class="size-4" />}
					value={features().length}
					label={features().length <= 1 ? "feature file" : "feature files"}
				/>

				<StatCard
					icon={<ListChecks class="size-4" />}
					value={scenarios().length}
					label=""
				>
					<p class="text-sm text-muted-foreground">
						{scenarios().length <= 1 ? "scenario" : "scenarios"}
						<Show when={outlines().length > 0}>
							{" "}
							<span class="text-foreground/50 text-xs">
								({outlines().length} outline{outlines().length > 1 ? "s" : ""})
							</span>
						</Show>
					</p>
				</StatCard>

				<StatCard
					icon={<BookOpen class="size-4" />}
					value={uniqueSteps().length}
					label=""
				>
					<Link
						to="/steps"
						class="text-sm text-primary underline-offset-4 hover:underline"
					>
						{uniqueSteps().length <= 1 ? "step" : "steps"} — view definitions
					</Link>
				</StatCard>
			</div>

			<Show when={hasWarnings()}>
				<div class="mt-6 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 dark:border-amber-900/70 dark:bg-amber-950/20">
					<div class="flex items-start gap-2">
						<TriangleAlert class="mt-0.5 size-4 text-amber-700 dark:text-amber-400 shrink-0" />
						<div class="min-w-0 space-y-1">
							<p class="text-sm font-semibold text-amber-900 dark:text-amber-200">
								Scenario outline improvements detected
							</p>
							<p class="text-xs text-amber-800/90 dark:text-amber-300/90">
								{scenariosMatchingOutline()} scenario
								{scenariosMatchingOutline() !== 1 ? "s" : ""} can join an
								existing outline, {scenariosGroupableIntoOutline()} scenario
								{scenariosGroupableIntoOutline() !== 1 ? "s" : ""} can be
								grouped into new outlines.
							</p>
						</div>
					</div>
				</div>
			</Show>
		</div>
	);
};

export const Route = createFileRoute("/")({
	component: IndexPage,
});
