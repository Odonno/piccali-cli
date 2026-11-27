import * as SelectPrimitive from "@kobalte/core/select";
import { Check, Copy, Monitor, Moon, Palette, Sun } from "lucide-solid";
import { type Component, createMemo, createSignal, For, Show } from "solid-js";
import { Dynamic } from "solid-js/web";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	COLOR_KEY_LABELS,
	COLOR_KEYS_ORDER,
	THEME_COLORS_MAP,
	THEME_LABELS,
	useTheme,
} from "@/context/ThemeProvider";
import { getSystemLabel } from "@/functions/colors";
import { cn } from "@/lib/utils";
import type { AppTheme, ThemeColorKey, ThemeColors } from "@/types/themes";
import { ColorSwatch } from "./ColorSwatch";
import { THEME_ICONS } from "./Icons";

type SettingsModalProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

type CopiedKey = ThemeColorKey | null;

type ThemeGroup = { label: string; options: AppTheme[] };

const THEME_GROUPS: ThemeGroup[] = [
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

const INHERIT_GROUPS: ThemeGroup[] = [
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

const GROUP_ITEM_ICONS: Partial<
	Record<AppTheme, Component<{ class?: string }>>
> = {
	system: Monitor,
	light: Sun,
	dark: Moon,
	custom: Palette,
};

/** Section header inside a Kobalte select list; a rule separates it from the previous group. */
const SelectGroupHeader: Component<{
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

export function SettingsModal(props: SettingsModalProps) {
	const { theme, setTheme, customTheme, setCustomTheme, getThemeColors } =
		useTheme();
	const systemLabel = getSystemLabel();
	const [copied, setCopied] = createSignal<CopiedKey>(null);

	const activeColors = createMemo<ThemeColors>(() => {
		const current = theme();
		return current === "system"
			? getThemeColors(
					window.matchMedia("(prefers-color-scheme: dark)").matches
						? "dark"
						: "light",
				)
			: getThemeColors(current);
	});

	const isCustom = createMemo(() => theme() === "custom");

	const handleCopy = (key: ThemeColorKey, value: string) => {
		navigator.clipboard.writeText(value).catch(() => {});
		setCopied(key);
		setTimeout(() => setCopied(null), 1200);
	};

	const handleCustomColorChange = (key: ThemeColorKey, value: string) => {
		setCustomTheme({
			...customTheme(),
			colors: { ...customTheme().colors, [key]: value },
		});
	};

	const handleInheritFrom = (inheritFrom: string) => {
		const sourceTheme = inheritFrom as Exclude<AppTheme, "system" | "custom">;
		const sourceColors = THEME_COLORS_MAP[sourceTheme];
		setCustomTheme({
			inheritFrom: sourceTheme,
			colors: { ...sourceColors },
		});
	};

	return (
		<Dialog open={props.open} onOpenChange={props.onOpenChange}>
			<DialogContent class="sm:max-w-lg w-full">
				<DialogHeader>
					<DialogTitle class="flex items-center gap-2 text-sm font-semibold">
						<Palette class="size-4 text-primary" />
						Settings
					</DialogTitle>
					<DialogDescription>
						Customize the appearance of the viewer.
					</DialogDescription>
				</DialogHeader>

				<div class="flex flex-col gap-4 pt-1">
					{/* Theme selector */}
					<div class="flex flex-col gap-2">
						<label
							for="theme-select"
							class="text-xs font-medium text-foreground"
						>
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
											component={GROUP_ITEM_ICONS[p.item.rawValue]}
											class="size-3.5"
										/>
										{p.item.rawValue === "system"
											? systemLabel
											: (GROUP_ITEM_LABELS[p.item.rawValue] ??
												THEME_LABELS[p.item.rawValue])}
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
												component={
													THEME_ICONS[state.selectedOption()] ?? Palette
												}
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

					{/* Inherit from (only for custom) */}
					<Show when={isCustom()}>
						<div class="flex flex-col gap-2">
							<label
								for="inherit-select"
								class="text-xs font-medium text-foreground"
							>
								Inherit colors from
							</label>
							<Select<AppTheme, ThemeGroup>
								value={customTheme().inheritFrom ?? "dark"}
								onChange={(value) => {
									if (value !== null) {
										handleInheritFrom(value);
									}
								}}
								options={INHERIT_GROUPS}
								optionGroupChildren="options"
								itemComponent={(p) => (
									<SelectItem item={p.item}>
										{GROUP_ITEM_LABELS[p.item.rawValue] ??
											THEME_LABELS[p.item.rawValue]}
									</SelectItem>
								)}
								sectionComponent={SelectGroupHeader}
							>
								<SelectTrigger id="inherit-select" class="w-full h-8 text-xs">
									<SelectValue<AppTheme>>
										{(state) =>
											GROUP_ITEM_LABELS[state.selectedOption()] ??
											THEME_LABELS[state.selectedOption()]
										}
									</SelectValue>
								</SelectTrigger>
								<SelectContent />
							</Select>
						</div>
					</Show>

					{/* Color palette viewer */}
					<div class="flex flex-col gap-1.5">
						<span class="text-xs font-medium text-foreground">
							Color Palette
						</span>
						<ScrollArea class="h-[280px] rounded-md border border-border/60">
							<div class="p-2 flex flex-col gap-0.5">
								<For each={COLOR_KEYS_ORDER}>
									{(key) => {
										const value = () => activeColors()[key];
										const isTypeKey = key.startsWith("type-");

										return (
											<div
												class={cn(
													"group flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors",
													isTypeKey ? "bg-muted/30" : "hover:bg-muted/40",
												)}
											>
												<ColorSwatch color={value()} />
												<span class="flex-1 text-xs text-muted-foreground truncate min-w-0">
													{COLOR_KEY_LABELS[key]}
												</span>

												<Show
													when={isCustom()}
													fallback={
														<button
															type="button"
															onClick={() => handleCopy(key, value())}
															class="flex items-center gap-1 text-[10px] font-mono text-muted-foreground/70 hover:text-foreground transition-colors group-hover:opacity-100 opacity-60"
															title="Copy value"
														>
															<span class="truncate max-w-[96px]">
																{value()}
															</span>
															<Show
																when={copied() === key}
																fallback={
																	<Copy class="size-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
																}
															>
																<Check class="size-3 text-green-500 shrink-0" />
															</Show>
														</button>
													}
												>
													<Input
														value={value()}
														onInput={(e) =>
															handleCustomColorChange(
																key,
																e.currentTarget.value,
															)
														}
														class="h-6 w-28 px-1.5 text-[10px] font-mono text-right"
													/>
												</Show>
											</div>
										);
									}}
								</For>
							</div>
						</ScrollArea>
					</div>

					{/* Footer close */}
					<div class="flex justify-end pt-1">
						<Button
							variant="outline"
							size="sm"
							onClick={() => props.onOpenChange(false)}
						>
							Close
						</Button>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
