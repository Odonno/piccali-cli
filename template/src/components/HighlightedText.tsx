import { type Component, createMemo, Index, Show } from "solid-js";
import { highlightMatches } from "@/functions/search";

export const HighlightedText: Component<{ text: string; query: string }> = (
	props,
) => {
	const parts = createMemo(() => highlightMatches(props.text, props.query));

	return (
		<span>
			<Index each={parts()}>
				{(part) => (
					<Show when={part().highlight} fallback={<span>{part().text}</span>}>
						<mark class="bg-primary/20 text-primary font-semibold rounded-[2px] px-px">
							{part().text}
						</mark>
					</Show>
				)}
			</Index>
		</span>
	);
};
