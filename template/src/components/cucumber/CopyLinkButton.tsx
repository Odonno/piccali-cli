import { Check, Link as LinkIcon } from "@lucide/solid";
import { type Component, createSignal, Show } from "solid-js";
import { Button } from "@/components/ui/button";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Icon button that copies `href()` to the clipboard. The icon becomes a check and the
 * tooltip says "Copied" for 1.2s (the SettingsModal's feedback pattern).
 */
export const CopyLinkButton: Component<{
	href: () => string;
	variant?: "outline" | "ghost";
	class?: string;
}> = (props) => {
	const [copied, setCopied] = createSignal(false);

	const copy = () => {
		navigator.clipboard.writeText(props.href()).catch(() => {});
		setCopied(true);
		setTimeout(() => setCopied(false), 1200);
	};

	return (
		<Tooltip>
			<TooltipTrigger
				render={(partProps) => (
					<Button
						{...partProps}
						variant={props.variant ?? "outline"}
						size="icon"
						onClick={copy}
						aria-label="Copy link"
						class={cn(
							"size-8 rounded-[6px] text-muted-foreground hover:text-foreground cursor-pointer print:hidden",
							props.class,
						)}
					>
						<Show when={copied()} fallback={<LinkIcon class="size-3.5" />}>
							<Check class="size-3.5" />
						</Show>
					</Button>
				)}
			/>
			<TooltipContent>{copied() ? "Copied" : "Copy link"}</TooltipContent>
		</Tooltip>
	);
};
