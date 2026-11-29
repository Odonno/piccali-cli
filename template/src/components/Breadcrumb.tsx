import { createLink } from "@tanstack/solid-router";
import { type Component, createMemo, For, Show } from "solid-js";
import {
	Breadcrumb as BreadcrumbRoot,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import type { Crumb } from "@/functions/feature";

/** Registry link that navigates client-side like a router `<Link>`. */
const CrumbLink = createLink(BreadcrumbLink);

type BreadcrumbProps = {
	items: Crumb[];
};

/** Page breadcrumbs: a linked `Overview` root, then `items`; the one without an `href` is the current page. */
export const Breadcrumb: Component<BreadcrumbProps> = (props) => {
	const crumbs = createMemo(() => [
		{ label: "Overview", href: "/" },
		...props.items,
	]);

	return (
		<BreadcrumbRoot>
			<BreadcrumbList class="text-[13px]">
				<For each={crumbs()}>
					{(crumb, index) => (
						<>
							<Show when={index() > 0}>
								<BreadcrumbItem>
									<BreadcrumbSeparator />
								</BreadcrumbItem>
							</Show>
							<BreadcrumbItem>
								<Show
									when={crumb.href}
									fallback={
										<span
											class="font-semibold text-foreground"
											aria-current="page"
										>
											{crumb.label}
										</span>
									}
								>
									{(href) => <CrumbLink to={href()}>{crumb.label}</CrumbLink>}
								</Show>
							</BreadcrumbItem>
						</>
					)}
				</For>
			</BreadcrumbList>
		</BreadcrumbRoot>
	);
};
