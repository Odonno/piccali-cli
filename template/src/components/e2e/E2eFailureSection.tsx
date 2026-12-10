import { Camera, CircleX } from "@lucide/solid";
import { For, Show } from "solid-js";
import { E2eAttachmentThumb } from "@/components/e2e/E2eAttachmentThumb";
import { ReportErrorPanel } from "@/components/report/ReportErrorPanel";
import { errorOf, isImage } from "@/functions/e2e";
import { plural } from "@/functions/report";
import type { E2eReportRun } from "@/schemas/e2eReport";

export const E2eFailureSection = (props: { failedRuns: E2eReportRun[] }) => (
	<Show when={props.failedRuns.length > 0}>
		<section class="flex flex-col gap-3">
			<div class="flex items-center gap-2.5">
				<CircleX class="size-4" style={{ color: "var(--type-string)" }} />
				<h2 class="text-base font-semibold">Failure</h2>
				<span class="bg-secondary px-2 py-px font-mono text-[11px] font-semibold text-muted-foreground">
					{props.failedRuns.length} failed{" "}
					{plural(props.failedRuns.length, "run")}
				</span>
			</div>
			<For each={props.failedRuns}>
				{(run) => (
					<div class="flex flex-col gap-3 lg:flex-row">
						<Show when={errorOf(run)}>
							{(error) => (
								<div class="min-w-0 flex-1">
									<ReportErrorPanel error={error()} />
								</div>
							)}
						</Show>
						<Show when={run.attachments.find(isImage)}>
							{(shot) => (
								<div class="flex w-fit flex-col gap-2">
									<E2eAttachmentThumb attachment={shot()} size="lg" failed />
									<span class="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground/60">
										<Camera class="size-2.5" />
										captured on failure
									</span>
								</div>
							)}
						</Show>
					</div>
				)}
			</For>
		</section>
	</Show>
);
