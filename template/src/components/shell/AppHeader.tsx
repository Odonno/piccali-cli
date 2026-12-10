import { Link } from "@tanstack/solid-router";
import { useSelector } from "@tanstack/solid-store";
import { Clock, Globe, Settings, Terminal } from "@lucide/solid";
import { type Component, createMemo, createSignal, lazy, Show } from "solid-js";
import { metadataAtom } from "@/atoms/state";
import { SearchBar } from "@/components/search/SearchBar";
import { Button } from "@/components/ui/button";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatDate } from "@/functions/date";
import { cn } from "@/lib/utils";

// Settings (dialog, selects, palette) is fetched on first open only.
const SettingsModal = lazy(() =>
	import("@/components/settings/SettingsModal").then((m) => ({
		default: m.SettingsModal,
	})),
);

export const AppHeader: Component = () => {
	const metadata = useSelector(metadataAtom);
	const { state: sidebarState } = useSidebar();
	const collapsed = () => sidebarState() === "collapsed";

	const [settingsOpen, setSettingsOpen] = createSignal(false);
	// Once opened it stays mounted so Kobalte's close animation keeps playing.
	const settingsMounted = createMemo((prev) => prev || settingsOpen());

	return (
		<header class="flex h-16 items-center border-b bg-background shrink-0 print:hidden">
			{/* Brand: exactly the sidebar width in both states, with the sidebar's own transition, so the next
			    column centers and starts where the page content does at every frame. The title truncates away
			    as the column shrinks to the icon width; the trigger then slides out into the content gutter. */}
			<div
				data-header-brand
				class={cn(
					"relative flex min-w-0 items-center px-2.5 md:shrink-0 md:transition-[width,padding] md:duration-200 md:ease-linear",
					collapsed()
						? "md:w-[var(--sidebar-width-icon)] md:pl-2"
						: "md:w-[var(--sidebar-width)] md:pl-4",
				)}
			>
				<Link to="/" class="flex min-w-0 flex-1 items-center gap-2 group">
					<div class="flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary text-primary-foreground">
						<Terminal class="size-4" stroke-width={2.5} />
					</div>
					<h1 class="hidden truncate group-hover:text-primary transition-colors text-[15px] font-semibold tracking-tight sm:inline">
						{metadata()?.title ?? "Cucumber docs"}
					</h1>
				</Link>
				<SidebarTrigger
					class={cn(
						"relative z-10 size-7 shrink-0 rounded-sm border text-muted-foreground hover:text-foreground active:translate-y-0! md:active:-translate-y-1/2! md:absolute md:top-1/2 md:-translate-y-1/2 md:transition-[left] md:duration-200 md:ease-linear",
						collapsed()
							? "md:left-[calc(100%+0.625rem)]"
							: "md:left-[calc(100%-2.375rem)]",
					)}
				/>
			</div>

			{/* Search and actions sit in the pages' frame (same cap and gutters), so they line up with the content. */}
			<div class="mx-auto flex w-full min-w-0 max-w-7xl flex-1 items-center gap-5 pl-6 pr-6 md:px-12">
				<SearchBar />

				<div class="flex shrink-0 items-center gap-3.5">
					{/* The UI has no translations: the locale is a static label, not a control. */}
					<div
						class="hidden shrink-0 items-center gap-1.5 border px-2.5 py-1.5 text-muted-foreground md:flex"
						title="Language: English"
					>
						<Globe class="size-3.5" />
						<span class="font-mono text-xs font-semibold">EN</span>
					</div>
					<div class="hidden items-center gap-1.5 font-mono text-[11px] text-muted-foreground/60 md:flex">
						<Clock class="size-3.25" />
						<Show when={metadata()}>
							{(m) => (
								<span class="whitespace-nowrap">
									{formatDate(m().createdAt)}
								</span>
							)}
						</Show>
					</div>
					<Tooltip>
						<TooltipTrigger
							render={(partProps) => (
								<Button
									{...partProps}
									variant="outline"
									size="icon"
									onClick={() => setSettingsOpen(true)}
									aria-label="Open settings"
									class="size-8 text-muted-foreground hover:text-foreground cursor-pointer"
								>
									<Settings class="size-3.5" />
								</Button>
							)}
						/>
						<TooltipContent>Settings</TooltipContent>
					</Tooltip>
				</div>
			</div>

			<Show when={settingsMounted()}>
				<SettingsModal open={settingsOpen()} onOpenChange={setSettingsOpen} />
			</Show>
		</header>
	);
};
