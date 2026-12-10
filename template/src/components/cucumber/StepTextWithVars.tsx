import { type Component, createMemo, For, Show } from "solid-js";

/** Value of a `<name>` placeholder under `vars`; undefined when `part` is plain text or an unknown variable. */
const resolveVar = (part: string, vars: Record<string, string> | null) => {
	const match = part.match(/^<([^>]+)>$/);
	return match && vars ? vars[match[1]] : undefined;
};

/**
 * Renders a step text string, replacing <variable> placeholders with
 * highlighted spans when vars are provided.
 */
export const StepTextWithVars: Component<{
	text: string;
	vars: Record<string, string> | null;
}> = (props) => {
	const parts = createMemo(() =>
		props.vars ? props.text.split(/(<[^>]+>)/g) : [props.text],
	);

	return (
		<span>
			<For keyed={false} each={parts()}>
				{(part) => {
					const value = () => resolveVar(part(), props.vars);
					return (
						<Show when={value() !== undefined} fallback={<span>{part()}</span>}>
							<span class="rounded-lg px-1.5 py-0.5 text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-950/60 font-semibold font-mono text-[0.8em]">
								{value()}
							</span>
						</Show>
					);
				}}
			</For>
		</span>
	);
};
