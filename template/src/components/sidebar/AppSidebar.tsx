import { useRouterState } from "@tanstack/solid-router";
import { useAtom, useSelector } from "@tanstack/solid-store";
import { type Component, createEffect, createMemo } from "solid-js";
import { sidebarOpenKeysAtom } from "@/atoms/sidebar";
import {
	e2eReportAtom,
	foldersAtom,
	metadataAtom,
	reportAtom,
} from "@/atoms/state";
import { FolderTree } from "@/components/sidebar/FolderTree";
import { SidebarBranding } from "@/components/sidebar/SidebarBranding";
import { SidebarReportLinks } from "@/components/sidebar/SidebarReportLinks";
import { SidebarResizer } from "@/components/sidebar/SidebarResizer";
import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupContent,
	SidebarMenu,
	SidebarSeparator,
} from "@/components/ui/sidebar";
import { countFeaturesInFolders } from "@/functions/feature";
import { plural } from "@/functions/report";
import { openKeysForLocation } from "@/functions/sidebar";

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
			<SidebarReportLinks
				totalFeatures={totalFeatures()}
				hasReport={Boolean(metadata()?.testReport)}
				reportMeta={reportMeta()}
				hasE2e={Boolean(metadata()?.e2eReport)}
				e2eMeta={e2eMeta()}
				inDocs={inDocs()}
				inReport={inReport()}
				inE2e={inE2e()}
			/>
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
			<SidebarBranding version={metadata()?.version} />
			<SidebarResizer />
		</Sidebar>
	);
};
