import { Tag as TagIcon } from "@lucide/solid";
import { For, Show } from "solid-js";
import type { Feature } from "@/schemas/data";

/** Tooltip of a feature row without rules: the file's label and its tags, linked when they have a URL. */
export const FeatureTooltipContent = (props: {
	feature: Feature;
	label: string;
}) => (
	<>
		<p class="font-medium">{props.label}</p>
		<Show when={props.feature.tags && props.feature.tags.length > 0}>
			<div class="flex flex-wrap gap-1 mt-1">
				<For each={props.feature.tags}>
					{(tag) => (
						<Show
							when={tag.url}
							fallback={
								<span class="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
									<TagIcon class="size-2.5" />
									{tag.name}
								</span>
							}
						>
							<a href={tag.url} target="_blank" rel="noopener noreferrer">
								<span class="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
									<TagIcon class="size-2.5" />
									{tag.name}
								</span>
							</a>
						</Show>
					)}
				</For>
			</div>
		</Show>
	</>
);
