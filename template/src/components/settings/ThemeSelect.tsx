import type { Component } from "solid-js";
import { For, Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import { THEME_ICONS } from "@/components/settings/Icons";
import {
	THEME_GROUPS,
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
import { THEME_LABELS, useTheme } from "@/context/ThemeProvider";
import { getSystemLabel } from "@/functions/colors";
import type { AppTheme } from "@/types/themes";

/** The theme picker: base, Catppuccin, Nightfall and custom themes in grouped sections. */
export const ThemeSelect: Component = () => {
	const { theme, setTheme } = useTheme();
	const systemLabel = getSystemLabel();
	const itemLabel = (value: AppTheme) =>
		value === "system" ? systemLabel : themeItemLabel(value);
	const items = THEME_GROUPS.map((group) => ({
		type: "group" as const,
		label: group.label,
		items: group.options,
	}));

	return (
		<div class="flex flex-col gap-2">
			<label for="theme-select" class="text-xs font-medium text-foreground">
				Theme
			</label>
			<Select<AppTheme>
				value={theme()}
				onValueChange={(value) => value && setTheme(value)}
				items={items}
				itemToLabel={itemLabel}
			>
				<SelectTrigger id="theme-select" class="w-full h-8 text-xs">
					<SelectValue>
						{(state) => (
							<span class="flex items-center gap-2">
								<Dynamic
									component={THEME_ICONS[state.value as AppTheme]}
									class="size-3.5"
								/>
								{state.value === "system"
									? systemLabel
									: THEME_LABELS[state.value as AppTheme]}
							</span>
						)}
					</SelectValue>
				</SelectTrigger>
				<SelectContent>
					<For each={THEME_GROUPS}>
						{(group) => (
							<SelectGroup>
								<Show when={group.label}>
									<SelectLabel>{group.label}</SelectLabel>
								</Show>
								<For each={group.options}>
									{(value) => (
										<SelectItem value={value}>
											<span class="flex items-center gap-2">
												<Dynamic
													component={THEME_ICONS[value]}
													class="size-3.5"
												/>
												{itemLabel(value)}
											</span>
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
