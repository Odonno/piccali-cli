import { Check, Copy } from "@lucide/solid";
import { type Component, createMemo, createSignal, For, Show } from "solid-js";
import { ColorSwatch } from "@/components/settings/ColorSwatch";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	COLOR_KEY_LABELS,
	COLOR_KEYS_ORDER,
	useTheme,
} from "@/context/ThemeProvider";
import { cn } from "@/lib/utils";
import type { ThemeColorKey, ThemeColors } from "@/types/themes";

/**
 * Every color of the active theme: a copy button per row, or an editor when the
 * theme is the custom one.
 */
export const ColorPaletteViewer: Component = () => {
	const { theme, customTheme, setCustomTheme, getThemeColors } = useTheme();
	const [copied, setCopied] = createSignal<ThemeColorKey | null>(null);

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

	return (
		<div class="flex flex-col gap-1.5">
			<span class="text-xs font-medium text-foreground">Color Palette</span>
			<ScrollArea class="h-70 rounded-md border border-border/60">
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
												<span class="truncate max-w-24">{value()}</span>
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
												handleCustomColorChange(key, e.currentTarget.value)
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
	);
};
