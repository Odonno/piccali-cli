import type { JSX } from "@solidjs/web";
import { Clapperboard, FileCode, Globe, Timer } from "@lucide/solid";

import { Show } from "solid-js";
import { ReportBadge } from "@/components/report/ReportBadge";
import { runLabel } from "@/functions/e2e";

/** The E2E pages' badge row: PLAYWRIGHT REPORT · (children, e.g. SCENARIO) · file · run · env. */
export const E2eBadges = (props: {
	file: string;
	runId?: string;
	startedAt: string;
	env?: string;
	children?: JSX.Element;
}) => (
	<div class="flex flex-wrap items-center gap-2">
		<ReportBadge icon={Clapperboard}>
			<span class="font-bold tracking-[1px] text-violet-600 dark:text-violet-400">
				PLAYWRIGHT REPORT
			</span>
		</ReportBadge>
		{props.children}
		<ReportBadge icon={FileCode}>{props.file}</ReportBadge>
		<ReportBadge icon={Timer}>
			{runLabel(props.runId, new Date(props.startedAt))}
		</ReportBadge>
		<Show when={props.env}>
			{(env) => (
				<ReportBadge icon={Globe}>
					<span class="font-mono">{env()}</span>
				</ReportBadge>
			)}
		</Show>
	</div>
);
