import { Paperclip } from "@lucide/solid";
import { For, Show } from "solid-js";
import { E2eAttachmentCard } from "@/components/e2e/E2eAttachmentCard";
import { attachmentSummary, isVideo } from "@/functions/e2e";
import type { E2eReportAttachment } from "@/schemas/e2eReport";

type Props = {
	attachments: E2eReportAttachment[];
	videoDuration?: number;
	failed: boolean;
};

export const E2eAttachmentsSection = (props: Props) => (
	<Show when={props.attachments.length > 0}>
		<section class="flex flex-col gap-3">
			<div class="flex items-center gap-2.5">
				<Paperclip class="size-4 text-primary" />
				<h2 class="text-base font-semibold">Attachments</h2>
				<span class="bg-secondary px-2 py-px font-mono text-[11px] font-semibold text-muted-foreground">
					{attachmentSummary(props.attachments)}
				</span>
			</div>
			<div class="flex flex-wrap items-start gap-3">
				<For each={props.attachments}>
					{(attachment) => (
						<E2eAttachmentCard
							attachment={attachment}
							duration={isVideo(attachment) ? props.videoDuration : undefined}
							failed={props.failed}
						/>
					)}
				</For>
			</div>
		</section>
	</Show>
);
