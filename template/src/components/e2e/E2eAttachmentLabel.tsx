import { Dynamic } from "@solidjs/web";
import { Camera, FileText, Play } from "@lucide/solid";
import { isImage, isVideo } from "@/functions/e2e";
import { cn } from "@/lib/utils";
import type { E2eReportAttachment } from "@/schemas/e2eReport";

const VIDEO_ICON_CLASS = "text-violet-600 dark:text-violet-400";

export const E2eAttachmentLabel = (props: {
	attachment: E2eReportAttachment;
}) => {
	const a = () => props.attachment;
	const Icon = () => (isVideo(a()) ? Play : isImage(a()) ? Camera : FileText);
	return (
		<span class="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
			<Dynamic
				component={Icon()}
				class={cn(
					"size-2.5",
					isVideo(a()) ? VIDEO_ICON_CLASS : "text-muted-foreground/60",
				)}
			/>
			{a().name}
		</span>
	);
};
