import { Monitor, Moon, Sun } from "@lucide/solid";
import { Dynamic } from "@solidjs/web";
import type { Component } from "solid-js";
import { Button } from "@/components/ui/button";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTheme } from "@/context/ThemeProvider";

const CYCLE = ["light", "dark", "system"] as const;
type Theme = (typeof CYCLE)[number];

const LABELS: Record<Theme, string> = {
	light: "Light mode",
	dark: "Dark mode",
	system: "System theme",
};

const NEXT_LABEL: Record<Theme, string> = {
	light: "Switch to dark mode",
	dark: "Switch to system theme",
	system: "Switch to light mode",
};

export const ModeToggle: Component = () => {
	const { theme, setTheme } = useTheme();

	const currentTheme = () =>
		(CYCLE.includes(theme() as Theme) ? theme() : "system") as Theme;

	const handleClick = () => {
		const idx = CYCLE.indexOf(currentTheme());
		const next = CYCLE[(idx + 1) % CYCLE.length];
		setTheme(next);
	};

	return (
		<Tooltip>
			<TooltipTrigger
				render={(partProps) => (
					<Button
						{...partProps}
						variant="ghost"
						size="icon"
						onClick={handleClick}
						aria-label={NEXT_LABEL[currentTheme()]}
						class="size-8 text-muted-foreground hover:text-foreground"
					>
						<Dynamic
							component={
								currentTheme() === "light"
									? Sun
									: currentTheme() === "dark"
										? Moon
										: Monitor
							}
							class="size-4 transition-all"
						/>
					</Button>
				)}
			/>
			<TooltipContent side="bottom">
				<p>{LABELS[currentTheme()]}</p>
			</TooltipContent>
		</Tooltip>
	);
};
