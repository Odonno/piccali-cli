import type { Component } from "solid-js";
import { For, Show } from "solid-js";
import {
	INHERIT_GROUPS,
	themeItemLabel,
} from "@/components/settings/themeGroups";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { THEME_COLORS_MAP, useTheme } from "@/context/ThemeProvider";
import type { AppTheme } from "@/types/themes";

/** Where the custom theme starts from; picking one copies its colors into the custom theme. */
export const InheritSelect: Component = () => {
	const { customTheme, setCustomTheme } = useTheme();

	const inheritFrom = (value: string) => {
		const sourceTheme = value as Exclude<AppTheme, "system" | "custom">;
		setCustomTheme({
			inheritFrom: sourceTheme,
			colors: { ...THEME_COLORS_MAP[sourceTheme] },
		});
	};
	const items = INHERIT_GROUPS.map((group) => ({
		type: "group" as const,
		label: group.label,
		items: group.options,
	}));

	return (
		<div class="flex flex-col gap-2">
			<label for="inherit-select" class="text-xs font-medium text-foreground">
				Inherit colors from
			</label>
			<Select<AppTheme>
				value={customTheme().inheritFrom ?? "dark"}
				onValueChange={(value) => value && inheritFrom(value)}
				items={items}
				itemToLabel={themeItemLabel}
			>
				<SelectTrigger id="inherit-select" class="w-full h-8 text-xs">
					<SelectValue>
						{(state) => themeItemLabel(state.value as AppTheme)}
					</SelectValue>
				</SelectTrigger>
				<SelectContent>
					<For each={INHERIT_GROUPS}>
						{(group) => (
							<SelectGroup>
								<Show when={group.label}>
									<SelectLabel>{group.label}</SelectLabel>
								</Show>
								<For each={group.options}>
									{(value) => (
										<SelectItem value={value}>
											{themeItemLabel(value)}
										</SelectItem>
									)}
								</For>
							</SelectGroup>
						)}
					</For>
				</SelectContent>
			</Select>
		</div>
	);
};
