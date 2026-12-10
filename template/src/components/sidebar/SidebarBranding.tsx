import { Show } from "solid-js";
import { SidebarFooter, SidebarSeparator } from "@/components/ui/sidebar";

const REPOSITORY_URL = "https://github.com/Odonno/piccali-cli";

export const SidebarBranding = (props: { version?: string }) => (
	<Show when={props.version}>
		{(version) => (
			<SidebarFooter class="gap-0 p-0 group-data-[collapsible=icon]:hidden">
				<SidebarSeparator class="mx-0 w-full" />
				<a
					href={REPOSITORY_URL}
					target="_blank"
					rel="noopener noreferrer"
					class="flex items-center gap-2 px-5 pt-2.5 pb-6.5 text-xs text-muted-foreground hover:text-foreground"
				>
					<svg
						viewBox="0 0 24 24"
						fill="currentColor"
						aria-hidden="true"
						class="size-3 shrink-0"
					>
						<path d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.23c-3.23.7-3.91-1.37-3.91-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.58-.3-5.29-1.29-5.29-5.74 0-1.27.45-2.31 1.19-3.12-.12-.3-.52-1.48.11-3.08 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.6.23 2.78.11 3.08.74.81 1.19 1.85 1.19 3.12 0 4.46-2.72 5.44-5.31 5.73.42.36.79 1.07.79 2.16v3.2c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z" />
					</svg>
					<span class="flex-1 truncate">Odonno/piccali-cli</span>
					<span class="shrink-0 font-mono text-[11px] text-muted-foreground/60">
						v{version()}
					</span>
				</a>
			</SidebarFooter>
		)}
	</Show>
);
