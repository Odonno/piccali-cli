import type { Component } from "solid-js";
import { Dynamic } from "solid-js/web";
import { THEME_ICONS } from "@/components/Icons";
import { SelectGroupHeader } from "@/components/SelectGroupHeader";
import type { ThemeGroup } from "@/components/themeGroups";
import { THEME_GROUPS, themeItemLabel } from "@/components/themeGroups";
import {
	Select,
	SelectContent,
	SelectItem,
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

	return (
		<div class="flex flex-col gap-2">
			<label for="theme-select" class="text-xs font-medium text-foreground">
				Theme
			</label>
			<Select<AppTheme, ThemeGroup>
				value={theme()}
				onChange={(value) => setTheme(value as AppTheme)}
				options={THEME_GROUPS}
				optionGroupChildren="options"
				itemComponent={(p) => (
					<SelectItem item={p.item}>
						<span class="flex items-center gap-2">
							<Dynamic
								component={THEME_ICONS[p.item.rawValue]}
								class="size-3.5"
							/>
							{itemLabel(p.item.rawValue)}
						</span>
					</SelectItem>
				)}
				sectionComponent={SelectGroupHeader}
			>
				<SelectTrigger id="theme-select" class="w-full h-8 text-xs">
					<SelectValue<AppTheme>>
						{(state) => (
							<span class="flex items-center gap-2">
								<Dynamic
									component={THEME_ICONS[state.selectedOption()]}
									class="size-3.5"
								/>
								{state.selectedOption() === "system"
									? systemLabel
									: THEME_LABELS[state.selectedOption()]}
							</span>
						)}
					</SelectValue>
				</SelectTrigger>
				<SelectContent />
			</Select>
		</div>
	);
};
