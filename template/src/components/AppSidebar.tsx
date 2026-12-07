import { useRouterState } from "@tanstack/solid-router";
import { useAtom, useSelector } from "@tanstack/solid-store";
import { BookMarked, Clapperboard, FlaskConical } from "lucide-solid";
import { type Component, createEffect, createMemo, Show } from "solid-js";
import { SiGithub } from "solid-icons/si";
import { sidebarOpenKeysAtom } from "@/atoms/sidebar";
import {
	e2eReportAtom,
	foldersAtom,
	metadataAtom,
	reportAtom,
} from "@/atoms/state";
import { FolderTree } from "@/components/FolderTree";
import { SidebarMenuSubLink } from "@/components/folderTreeRow";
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
import { SidebarResizer } from "@/components/SidebarResizer";
import { countFeaturesInFolders } from "@/functions/feature";
import { plural } from "@/functions/report";
import { openKeysForLocation } from "@/functions/sidebar";

const REPOSITORY_URL = "https://github.com/Odonno/piccali-cli";

const REPORT_ROW_CLASS =
	"border border-transparent h-auto py-1.75 pl-5 pr-3 leading-tight data-[active=true]:border-border data-[active=true]:bg-card data-[active=true]:text-sidebar-accent-foreground";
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
	createEffect(() => {
		const keys = openKeysForLocation(
			folders(),
			location().replace(/^\/(report|e2e)(?=\/)/, ""),
		);
		if (keys.every((key) => openKeys()[key])) return;
		setOpenKeys({
			...openKeys(),
			...Object.fromEntries(keys.map((key) => [key, true])),
		});
	});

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
							class={REPORT_ROW_CLASS}
							tooltip="Features"
						>
							<BookMarked class="text-primary" />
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
								class={REPORT_ROW_CLASS}
								tooltip="Test Report"
							>
								<FlaskConical class="data-[active=true]:text-type-number" />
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
								class={REPORT_ROW_CLASS}
								tooltip="E2E Report"
							>
								<Clapperboard class="text-violet-600 dark:text-violet-400" />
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
							<SiGithub class="size-3 shrink-0" />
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
