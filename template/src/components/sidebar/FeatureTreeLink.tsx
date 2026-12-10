import type { JSX } from "@solidjs/web";
import { ChevronRight, FileText } from "@lucide/solid";
import { omit, Show, type ComponentProps } from "solid-js";
import {
	CHEVRON_CLASS,
	featureRowClass,
	labelClass,
} from "@/components/sidebar/folderTreeRow";
import { SidebarMenuSubLink } from "@/components/sidebar/SidebarMenuSubLink";
import { cn } from "@/lib/utils";

type Props = ComponentProps<typeof SidebarMenuSubLink> & {
	label: string;
	highlighted: boolean;
	isAncestor: boolean;
	showChevron: boolean;
	children: JSX.Element;
};

export const FeatureTreeLink = (props: Props) => {
	const others = omit(
		props,
		"label",
		"highlighted",
		"isAncestor",
		"showChevron",
		"children",
		"class",
	);
	return (
		<SidebarMenuSubLink
			{...others}
			class={featureRowClass(props.isAncestor, props.highlighted)}
		>
			<Show
				when={props.showChevron}
				fallback={<span class="size-3 shrink-0" />}
			>
				<ChevronRight
					class={cn(
						CHEVRON_CLASS,
						"group-data-[expanded]/feature-collapsible:rotate-90",
					)}
				/>
			</Show>
			<FileText class="shrink-0" />
			<span class={labelClass(props.highlighted)}>{props.label}</span>
			{props.children}
		</SidebarMenuSubLink>
	);
};
