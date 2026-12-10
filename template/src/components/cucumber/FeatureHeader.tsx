import { useSelector } from "@tanstack/solid-store";
import { FileText, Printer } from "@lucide/solid";
import { type Component, createMemo, For, Show } from "solid-js";
import { foldersAtom } from "@/atoms/state";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { CopyLinkButton } from "@/components/cucumber/CopyLinkButton";
import { MarkdownContent } from "@/components/shared/MarkdownContent";
import { TagBadge } from "@/components/cucumber/TagBadge";
import { Button } from "@/components/ui/button";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import {
	buildCrumbs,
	buildFeatureUrl,
	featureLabel,
} from "@/functions/feature";
import type { Feature, Rule } from "@/schemas/data";
import type { FeaturePath } from "@/types/navigation";

type FeatureHeaderProps = {
	feature: Feature;
	path: FeaturePath;
	rule?: Rule;
};

/** Page header: breadcrumb, title with the page actions, then the keyword badge, tags and description. */
export const FeatureHeader: Component<FeatureHeaderProps> = (props) => {
	const folders = useSelector(foldersAtom);

	const subject = createMemo(() => props.rule ?? props.feature);
	const tags = createMemo(() => subject().tags ?? []);

	// On a rule page the feature becomes a link and the rule is the current crumb.
	const crumbs = createMemo(() => {
		const label = featureLabel(props.feature);
		const rule = props.rule;
		if (!rule) {
			return buildCrumbs(folders(), props.path.folderPath, { label });
		}
		return buildCrumbs(
			folders(),
			props.path.folderPath,
			{ label, href: buildFeatureUrl(folders(), props.path) },
			{ label: rule.name || rule.keyword },
		);
	});

	return (
		<div class="flex flex-col gap-3">
			<Breadcrumb items={crumbs()} />

			<div class="flex items-center gap-3.5">
				<h2 class="min-w-0 flex-1 text-3xl font-bold tracking-tight">
					{subject().name}
				</h2>
				<CopyLinkButton href={() => window.location.href} />
				<Tooltip>
					<TooltipTrigger
						render={(partProps) => (
							<Button
								{...partProps}
								variant="outline"
								size="icon"
								onClick={() => window.print()}
								aria-label="Print"
								class="size-8 rounded-[6px] text-muted-foreground hover:text-foreground cursor-pointer print:hidden"
							>
								<Printer class="size-3.5" />
							</Button>
						)}
					/>
					<TooltipContent>Print</TooltipContent>
				</Tooltip>
			</div>

			<div class="flex flex-wrap items-center gap-2.5">
				<span class="flex items-center gap-1.5 border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.5px] text-muted-foreground uppercase">
					<FileText class="size-3 text-muted-foreground" />
					{subject().keyword}
				</span>
				<For each={tags()}>{(tag) => <TagBadge tag={tag} />}</For>
			</div>

			<Show when={subject().description} keyed>
				{(description) => (
					<div class="rounded-[8px] border border-border bg-card p-5 text-muted-foreground">
						<MarkdownContent content={description.trim()} />
					</div>
				)}
			</Show>
		</div>
	);
};
