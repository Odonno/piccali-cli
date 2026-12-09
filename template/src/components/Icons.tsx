import { Monitor, Moon, Palette, Sun } from "@lucide/solid";
import type { Component } from "solid-js";

export const THEME_ICONS: Record<string, Component<{ class?: string }>> = {
	system: Monitor,
	light: Sun,
	dark: Moon,
	custom: Palette,
};
