import { THEME_LABELS } from "@/context/ThemeProvider";
import type { AppTheme } from "@/types/themes";

export type ThemeGroup = { label: string; options: AppTheme[] };

export const THEME_GROUPS: ThemeGroup[] = [
	{ label: "Base", options: ["system", "light", "dark"] },
	{
		label: "Catppuccin",
		options: [
			"catppuccin-latte",
			"catppuccin-frappe",
			"catppuccin-macchiato",
			"catppuccin-mocha",
		],
	},
	{ label: "Nightfall", options: ["nightfall-cyan"] },
	{ label: "", options: ["custom"] },
];

export const INHERIT_GROUPS: ThemeGroup[] = [
	{ label: "", options: ["light", "dark"] },
	{
		label: "Catppuccin",
		options: [
			"catppuccin-latte",
			"catppuccin-frappe",
			"catppuccin-macchiato",
			"catppuccin-mocha",
		],
	},
	{ label: "Nightfall", options: ["nightfall-cyan"] },
];

const GROUP_ITEM_LABELS: Partial<Record<AppTheme, string>> = {
	"catppuccin-latte": "Latte",
	"catppuccin-frappe": "Frappé",
	"catppuccin-macchiato": "Macchiato",
	"catppuccin-mocha": "Mocha",
	"nightfall-cyan": "Cyan",
};

/** A theme's name inside a grouped select list: short where the full label is too long. */
export const themeItemLabel = (theme: AppTheme) =>
	GROUP_ITEM_LABELS[theme] ?? THEME_LABELS[theme];
