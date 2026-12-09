import { Dynamic } from "@solidjs/web";
import { Show } from "solid-js";
import { Camera, FileText, Play } from "@lucide/solid";
import { STATUS_COLOR } from "@/constants/report";
import { formatClock, isImage, isVideo } from "@/functions/e2e";
import { plural } from "@/functions/report";
import { cn } from "@/lib/utils";
import type { E2eReportAttachment } from "@/schemas/e2eReport";

/** Videos read with the mockup's violet accent (the sidebar's E2E icon); images and files stay muted. */
const VIDEO_ICON_CLASS = "text-violet-600 dark:text-violet-400";

/** "1 video · 2 screenshots · 1 file", for the attachments section header. */
export const attachmentSummary = (list: E2eReportAttachment[]) => {
	const videos = list.filter(isVideo).length;
	const images = list.filter(isImage).length;
	const files = list.length - videos - images;
	return [
		videos > 0 && `${videos} ${plural(videos, "video")}`,
		images > 0 && `${images} ${plural(images, "screenshot")}`,
		files > 0 && `${files} ${plural(files, "file")}`,
	]
		.filter(Boolean)
		.join(" · ");
};

/** Icon + name of an attachment, as the filmstrip cards' captions. */
export const AttachmentLabel = (props: { attachment: E2eReportAttachment }) => {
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

/** Thumb linking to the file: 64×40 in a scenario card; a failed run's screenshot is shown large with a FAILURE tag. */
export const AttachmentThumb = (props: {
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
						"flex items-center justify-center rounded-[4px] border border-border bg-black/80",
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

/** Filmstrip card (190×118) with its caption below; the video one carries the duration read from the page's player. */
export const AttachmentCard = (props: {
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
			<AttachmentLabel attachment={a()} />
		</div>
	);
};
