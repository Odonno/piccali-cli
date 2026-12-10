import {
	createRootRoute,
	ErrorComponent,
	Outlet,
} from "@tanstack/solid-router";
import { TanStackRouterDevtools } from "@tanstack/solid-router-devtools";
import { useSelector } from "@tanstack/solid-store";
import { Match, Show, Switch } from "solid-js";
import { sidebarWidthAtom } from "@/atoms/sidebar";
import { isLoadingAtom, loadErrorAtom } from "@/atoms/state";
import { LoadingState } from "@/components/shared/LoadingState";
import { AppHeader } from "@/components/shell/AppHeader";
import { AppSidebar } from "@/components/sidebar/AppSidebar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { createDocumentTitle } from "@/hooks/createDocumentTitle";
import { createLoadScripts } from "@/hooks/createLoadScripts";
import { createLoadStyles } from "@/hooks/createLoadStyles";

const RootComponent = () => {
	const isLoading = useSelector(isLoadingAtom);
	const loadError = useSelector(loadErrorAtom);
	const sidebarWidth = useSelector(sidebarWidthAtom);

	createDocumentTitle();
	createLoadStyles();
	createLoadScripts();

	return (
		<Switch>
			{/* A failed data/metadata fetch cannot be thrown from inside the store's
			    update, so it is rendered as the router's error component from here. */}
			<Match when={loadError()}>
				{(error) => <ErrorComponent error={error()} />}
			</Match>
			<Match when={isLoading()}>
				<LoadingState />
			</Match>
			<Match when={true}>
				<SidebarProvider style={{ "--sidebar-width": `${sidebarWidth()}px` }}>
					<div class="flex flex-col h-svh w-full print:h-auto">
						<AppHeader />

						<div class="flex flex-1 min-h-0">
							<AppSidebar />
							<SidebarInset class="flex-1 min-w-0">
								<ScrollArea class="h-full print:h-auto print:overflow-visible">
									<main>
										<Outlet />
									</main>
								</ScrollArea>
							</SidebarInset>
						</div>
					</div>
				</SidebarProvider>

				<Show when={import.meta.env.DEV}>
					<TanStackRouterDevtools />
				</Show>
			</Match>
		</Switch>
	);
};

export const Route = createRootRoute({
	component: RootComponent,
	errorComponent: ({ error }) => <ErrorComponent error={error} />,
});
