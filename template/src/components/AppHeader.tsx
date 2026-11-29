import { Link } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { CalendarClock, Settings, Terminal } from "lucide-solid";
import { type Component, createMemo, createSignal, lazy, Show } from "solid-js";
import { metadataAtom } from "@/atoms/state";
import { SearchBar } from "@/components/SearchBar";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatDate } from "@/functions/date";

// Settings (dialog, selects, palette) is fetched on first open only.
const SettingsModal = lazy(() =>
	import("@/components/SettingsModal").then((m) => ({
		default: m.SettingsModal,
	})),
);

export const AppHeader: Component = () => {
	const metadata = useSelector(metadataAtom);

	const [settingsOpen, setSettingsOpen] = createSignal(false);
	// Once opened it stays mounted so Kobalte's close animation keeps playing.
	const settingsMounted = createMemo((prev) => prev || settingsOpen());

	return (
		<header class="flex items-center gap-5 h-16 px-6 border-b bg-background shrink-0">
			{/* Brand */}
			<Link to="/" class="flex items-center gap-2.5 shrink-0 group">
				<div class="flex size-7 items-center justify-center rounded-sm bg-primary text-primary-foreground">
					<Terminal class="size-4" stroke-width={2.5} />
				</div>
				<h1 class="text-[15px] font-semibold tracking-tight truncate group-hover:text-primary transition-colors">
					{metadata()?.title ?? "Cucumber docs"}
				</h1>
			</Link>

			<SidebarTrigger class="size-7 shrink-0 text-muted-foreground" />

			<div class="flex-1 flex justify-center">
				<SearchBar />
			</div>

			{/* Actions */}
			<div class="flex items-center gap-3.5 shrink-0">
				<div class="flex items-center gap-1.5 text-xs text-muted-foreground">
					<CalendarClock class="size-3" />
					<Show when={metadata()}>
						{(m) => (
							<span class="whitespace-nowrap">{formatDate(m().createdAt)}</span>
						)}
					</Show>
				</div>
				<Tooltip>
					<TooltipTrigger
						as={Button<"button">}
						variant="outline"
						size="icon"
						onClick={() => setSettingsOpen(true)}
						aria-label="Open settings"
						class="size-8 text-muted-foreground hover:text-foreground"
					>
						<Settings class="size-3.5" />
					</TooltipTrigger>
					<TooltipContent>Settings</TooltipContent>
				</Tooltip>
			</div>

			<Show when={settingsMounted()}>
				<SettingsModal open={settingsOpen()} onOpenChange={setSettingsOpen} />
			</Show>
		</header>
	);
};
