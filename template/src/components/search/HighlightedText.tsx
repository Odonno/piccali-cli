import { type Component, createMemo, For, Show } from "solid-js";
import { highlightMatches } from "@/functions/search/highlight";

export const HighlightedText: Component<{ text: string; query: string }> = (
	props,
) => {
	const parts = createMemo(() => highlightMatches(props.text, props.query));

	return (
		<span>
			<For keyed={false} each={parts()}>
				{(part) => (
					<Show when={part().highlight} fallback={<span>{part().text}</span>}>
						<mark class="bg-primary/20 text-primary font-semibold rounded-[2px] px-px">
							{part().text}
						</mark>
					</Show>
				)}
			</For>
		</span>
	);
};
