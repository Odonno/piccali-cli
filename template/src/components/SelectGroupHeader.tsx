import * as SelectPrimitive from "@kobalte/core/select";
import type { Component } from "solid-js";
import type { ThemeGroup } from "@/components/themeGroups";
import { cn } from "@/lib/utils";

/** Section header inside a Kobalte select list; a rule separates it from the previous group. */
export const SelectGroupHeader: Component<{
	section: { index: number; rawValue: ThemeGroup };
}> = (props) => (
	<SelectPrimitive.Section
		class={cn(
			"px-2 py-1.5 text-sm font-medium",
			props.section.index > 0 && "mt-1 border-t",
		)}
	>
		{props.section.rawValue.label}
	</SelectPrimitive.Section>
);
