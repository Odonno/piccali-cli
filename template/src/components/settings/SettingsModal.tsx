import { Palette } from "@lucide/solid";
import { Show } from "solid-js";
import { ColorPaletteViewer } from "@/components/settings/ColorPaletteViewer";
import { InheritSelect } from "@/components/settings/InheritSelect";
import { ThemeSelect } from "@/components/settings/ThemeSelect";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { useTheme } from "@/context/ThemeProvider";

type SettingsModalProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

export function SettingsModal(props: SettingsModalProps) {
	const { theme } = useTheme();

	return (
		<Dialog open={props.open} onOpenChange={props.onOpenChange}>
			<DialogContent class="sm:max-w-lg w-full">
				<DialogHeader>
					<DialogTitle class="flex items-center gap-2 text-sm font-semibold">
						<Palette class="size-4 text-primary" />
						Settings
					</DialogTitle>
					<DialogDescription>
						Customize the appearance of the viewer.
					</DialogDescription>
				</DialogHeader>

				<div class="flex flex-col gap-4 pt-1">
					<ThemeSelect />

					{/* Inherit from (only for custom) */}
					<Show when={theme() === "custom"}>
						<InheritSelect />
					</Show>

					<ColorPaletteViewer />

					{/* Footer close */}
					<div class="flex justify-end pt-1">
						<Button
							variant="outline"
							size="sm"
							onClick={() => props.onOpenChange(false)}
						>
							Close
						</Button>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
