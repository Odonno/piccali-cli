import { Show } from "solid-js";
import { FileText, Play } from "@lucide/solid";
import { STATUS_COLOR } from "@/constants/report";
import { isImage, isVideo } from "@/functions/e2e";
import { cn } from "@/lib/utils";
import type { E2eReportAttachment } from "@/schemas/e2eReport";

export const E2eAttachmentThumb = (props: {
	attachment: E2eReportAttachment;
	size: "sm" | "lg";
	failed?: boolean;
}) => {
	const a = () => props.attachment;
	const large = () => props.size === "lg";
	return (
		<a
			href={a().url}
			target="_blank"
			rel="noopener noreferrer"
			title={a().name}
			class="relative shrink-0 self-start"
		>
			<Show
				when={isVideo(a())}
				fallback={
					<Show
						when={isImage(a())}
						fallback={
							<span class="flex h-10 items-center gap-1.5 border border-border bg-secondary px-2 font-mono text-[11px] text-muted-foreground">
								<FileText class="size-3 text-muted-foreground/60" />
								{a().name}
							</span>
						}
					>
						<img
							src={a().url}
							alt={a().name}
							class={cn(
								"border object-cover object-top",
								large()
									? "h-40 w-72 rounded-[4px]"
									: "h-10 w-16 rounded-[3px] border-border",
							)}
							style={
								props.failed
									? { "border-color": STATUS_COLOR.failed.border }
									: undefined
							}
						/>
					</Show>
				}
			>
				<span
					class={cn(
						"flex items-center justify-center rounded-[4px] border bg-black/80",
						large() ? "h-40 w-72" : "h-10 w-16",
					)}
				>
					<Play
						class={large() ? "size-6 text-white/80" : "size-3 text-white/80"}
					/>
				</span>
			</Show>
			<Show when={props.failed && large()}>
				<span
					class="absolute top-2 left-2 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-[0.5px] text-white"
					style={{ "background-color": STATUS_COLOR.failed.text }}
				>
					FAILURE
				</span>
			</Show>
		</a>
	);
};
