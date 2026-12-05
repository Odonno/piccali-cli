import type { Component } from "solid-js";
import { SelectGroupHeader } from "@/components/SelectGroupHeader";
import type { ThemeGroup } from "@/components/themeGroups";
import { INHERIT_GROUPS, themeItemLabel } from "@/components/themeGroups";
import {
	Select,
	SelectContent,
	SelectItem,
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

	return (
		<div class="flex flex-col gap-2">
			<label for="inherit-select" class="text-xs font-medium text-foreground">
				Inherit colors from
			</label>
			<Select<AppTheme, ThemeGroup>
				value={customTheme().inheritFrom ?? "dark"}
				onChange={(value) => {
					if (value !== null) {
						inheritFrom(value);
					}
				}}
				options={INHERIT_GROUPS}
				optionGroupChildren="options"
				itemComponent={(p) => (
					<SelectItem item={p.item}>
						{themeItemLabel(p.item.rawValue)}
					</SelectItem>
				)}
				sectionComponent={SelectGroupHeader}
			>
				<SelectTrigger id="inherit-select" class="w-full h-8 text-xs">
					<SelectValue<AppTheme>>
						{(state) => themeItemLabel(state.selectedOption())}
					</SelectValue>
				</SelectTrigger>
				<SelectContent />
			</Select>
		</div>
	);
};
