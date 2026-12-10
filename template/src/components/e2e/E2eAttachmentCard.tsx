import { FileText, Play } from "@lucide/solid";
import { Show } from "solid-js";
import { E2eAttachmentLabel } from "@/components/e2e/E2eAttachmentLabel";
import { STATUS_COLOR } from "@/constants/report";
import { formatClock, isImage, isVideo } from "@/functions/e2e";
import type { E2eReportAttachment } from "@/schemas/e2eReport";

export const E2eAttachmentCard = (props: {
	attachment: E2eReportAttachment;
	duration?: number;
	failed?: boolean;
}) => {
	const a = () => props.attachment;
	return (
		<div class="flex w-fit shrink-0 flex-col gap-2">
			<a
				href={a().url}
				target="_blank"
				rel="noopener noreferrer"
				title={a().name}
				class="relative block h-[118px] w-[190px] overflow-hidden rounded-[4px] border border-border"
				style={
					props.failed
						? { "border-color": STATUS_COLOR.failed.border }
						: undefined
				}
			>
				<Show
					when={isVideo(a())}
					fallback={
						<Show
							when={isImage(a())}
							fallback={
								<span class="flex h-full items-center justify-center gap-1.5 bg-secondary px-3 text-center font-mono text-[11px] text-muted-foreground">
									<FileText class="size-3.5 shrink-0 text-muted-foreground/60" />
									<span class="truncate">{a().name}</span>
								</span>
							}
						>
							<img
								src={a().url}
								alt={a().name}
								class="h-full w-full object-cover"
							/>
						</Show>
					}
				>
					<span class="flex h-full items-center justify-center bg-black/80">
						<span class="flex size-7 items-center justify-center rounded-full border border-white/15 bg-black/70">
							<Play class="size-3 text-white/90" />
						</span>
					</span>
					<span class="absolute right-2 bottom-2 bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-white/80">
						{formatClock(props.duration)}
					</span>
				</Show>
				<Show when={props.failed}>
					<span
						class="absolute top-2 left-2 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.5px] text-white"
						style={{ "background-color": STATUS_COLOR.failed.text }}
					>
						FAILURE
					</span>
				</Show>
			</a>
			<E2eAttachmentLabel attachment={a()} />
		</div>
	);
};
