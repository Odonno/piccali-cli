import { BookMarked, Clapperboard, FlaskConical } from "@lucide/solid";
import { useRouterState } from "@tanstack/solid-router";
import { useAtom, useSelector } from "@tanstack/solid-store";
import { type Component, createEffect, createMemo, Show } from "solid-js";
import { sidebarOpenKeysAtom } from "@/atoms/sidebar";
import {
	e2eReportAtom,
	foldersAtom,
	metadataAtom,
	reportAtom,
} from "@/atoms/state";
import { FolderTree } from "@/components/FolderTree";
import { SidebarMenuSubLink } from "@/components/folderTreeRow";
import { SidebarResizer } from "@/components/SidebarResizer";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuItem,
	SidebarSeparator,
} from "@/components/ui/sidebar";
import { countFeaturesInFolders } from "@/functions/feature";
import { plural } from "@/functions/report";
import { openKeysForLocation } from "@/functions/sidebar";

const REPOSITORY_URL = "https://github.com/Odonno/piccali-cli";

const REPORT_ROW_CLASS =
	"border border-transparent h-auto py-1.75 pl-5 pr-3 leading-tight data-active:border-border data-active:bg-card data-active:text-sidebar-accent-foreground [&>svg]:text-muted-foreground/60";
const META_CLASS =
	"ml-auto shrink-0 font-mono text-[11px] text-muted-foreground group-data-[collapsible=icon]:hidden";

export const AppSidebar: Component = () => {
	const folders = useSelector(foldersAtom);
	const metadata = useSelector(metadataAtom);
	const report = useSelector(reportAtom);
	const e2eReport = useSelector(e2eReportAtom);
	const totalFeatures = createMemo(() => countFeaturesInFolders(folders()));
	const [openKeys, setOpenKeys] = useAtom(sidebarOpenKeysAtom);
	const location = useRouterState({ select: (s) => s.location.pathname });
	const inReport = () => location().startsWith("/report");
	const inE2e = () => location().startsWith("/e2e");
	const inDocs = () => !inReport() && !inE2e();

	// Reveal the active row's ancestors on navigation; open-only, manual toggles stay.
	// Report pages share the feature tree's open keys, so their `/report` / `/e2e` prefix is stripped.
	createEffect(
		() => [folders(), location(), openKeys()] as const,
		([currentFolders, pathname, current]) => {
			const keys = openKeysForLocation(
				currentFolders,
				pathname.replace(/^\/(report|e2e)(?=\/)/, ""),
			);
			if (keys.every((key) => current[key])) return;
			setOpenKeys({
				...current,
				...Object.fromEntries(keys.map((key) => [key, true])),
			});
		},
	);

	// A report row's meta: the run id when the CLI was given one; otherwise the failure count, useful at a glance.
	const metaOf = (runId: string | undefined, failed: number) =>
		runId ??
		(failed > 0 ? `${failed} ${plural(failed, "failure")}` : undefined);
	const reportMeta = createMemo(() =>
		metaOf(
			metadata()?.testReport?.runId ?? report()?.runId,
			report()?.totals.failed ?? 0,
		),
	);
	const e2eMeta = createMemo(() =>
		metaOf(
			metadata()?.e2eReport?.runId ?? e2eReport()?.runId,
			e2eReport()?.totals.failed ?? 0,
		),
	);

	return (
		<Sidebar collapsible="icon" class="print:hidden">
			{/* pt-5 + pb-4: the mockup's 16px sidebar padding, since the registry panel has none.
			    Icon-collapsed: 8px sides center the 32px buttons on the header's brand box. */}
			<SidebarHeader class="gap-1 px-0 pt-5 pb-4 group-data-[collapsible=icon]:px-2">
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuSubLink
							to="/"
							isActive={inDocs()}
							class={`${REPORT_ROW_CLASS} data-active:[&>svg]:text-primary`}
							tooltip="Features"
						>
							<BookMarked />
							<span class="truncate text-[13px] font-semibold">Features</span>
							<span class={META_CLASS}>
								{totalFeatures()} file{totalFeatures() !== 1 ? "s" : ""}
							</span>
						</SidebarMenuSubLink>
					</SidebarMenuItem>
					{/* `metadata.testReport` / `metadata.e2eReport` are the one signal that the project has a report. */}
					<Show when={metadata()?.testReport}>
						<SidebarMenuItem>
							<SidebarMenuSubLink
								to="/report"
								isActive={inReport()}
								class={`${REPORT_ROW_CLASS} data-active:[&>svg]:text-type-number`}
								tooltip="Test Report"
							>
								<FlaskConical />
								<span class="truncate text-[13px] font-semibold">
									Test Report
								</span>
								<Show when={reportMeta()}>
									{(meta) => <span class={META_CLASS}>{meta()}</span>}
								</Show>
							</SidebarMenuSubLink>
						</SidebarMenuItem>
					</Show>
					<Show when={metadata()?.e2eReport}>
						<SidebarMenuItem>
							<SidebarMenuSubLink
								to="/e2e"
								isActive={inE2e()}
								class={`${REPORT_ROW_CLASS} data-active:[&>svg]:text-violet-600 dark:data-active:[&>svg]:text-violet-400`}
								tooltip="E2E Report"
							>
								<Clapperboard />
								<span class="truncate text-[13px] font-semibold">
									E2E Report
								</span>
								<Show when={e2eMeta()}>
									{(meta) => <span class={META_CLASS}>{meta()}</span>}
								</Show>
							</SidebarMenuSubLink>
						</SidebarMenuItem>
					</Show>
				</SidebarMenu>
			</SidebarHeader>

			<SidebarSeparator class="mx-0 w-full" />

			<SidebarContent class="pb-4">
				<SidebarGroup class="p-0 group-data-[collapsible=icon]:px-2">
					<SidebarGroupContent>
						<SidebarMenu class="gap-0">
							<FolderTree
								folders={folders()}
								rootFolders={folders()}
								folderPath={[]}
								base={
									inReport()
										? "/report/features"
										: inE2e()
											? "/e2e/features"
											: "/features"
								}
							/>
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			</SidebarContent>

			{/* Shown only when the CLI wrote a version; gone with --disable-branding.
			    pb = the mockup's 10px row + the sidebar's 16px bottom padding (the registry panel has none).
			    The mark is 12px: a brand glyph fills its box edge to edge, unlike the mockup's 14px line-art one that spans 18/24. */}
			<Show when={metadata()?.version}>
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

			<SidebarResizer />
		</Sidebar>
	);
};
