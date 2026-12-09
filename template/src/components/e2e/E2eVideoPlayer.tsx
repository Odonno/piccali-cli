import { Play } from "@lucide/solid";
import { createSignal, Show } from "solid-js";
import { formatClock } from "@/functions/e2e";
import { cn } from "@/lib/utils";

/**
 * The scenario's video with the browser's own controls. Playwright's report has no step
 * timestamps, so nothing here maps steps onto the timeline; the real duration (read from the
 * element's metadata) feeds the chips and the filmstrip through `onDuration`.
 */
export const E2eVideoPlayer = (props: {
	url: string;
	onDuration: (seconds: number) => void;
	class?: string;
}) => {
	const [duration, setDuration] = createSignal<number>();
	return (
		<div
			class={cn(
				"relative overflow-hidden rounded-[6px] border border-border bg-black",
				props.class,
			)}
		>
			{/* biome-ignore lint/a11y/useMediaCaption: a Playwright recording has no captions to offer */}
			<video
				src={props.url}
				controls
				preload="metadata"
				class="block aspect-video w-full"
				onLoadedMetadata={(e) => {
					const d = e.currentTarget.duration;
					setDuration(d);
					props.onDuration(d);
				}}
			/>
			<span class="pointer-events-none absolute top-3 left-3 flex items-center gap-1 bg-black/70 px-2 py-0.5 font-mono text-[10px] text-white/80">
				<Play class="size-2.5" />
				VIDEO · {formatClock(duration())}
			</span>
			<Show when={duration() === undefined}>
				<span class="pointer-events-none absolute inset-0 flex items-center justify-center">
					<span class="flex size-14 items-center justify-center rounded-full border border-white/15 bg-black/60">
						<Play class="size-5 text-white/90" />
					</span>
				</span>
			</Show>
		</div>
	);
};
