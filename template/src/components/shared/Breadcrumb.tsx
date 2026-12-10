import { createLink } from "@tanstack/solid-router";
import { type Component, createMemo, For, Show } from "solid-js";
import {
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	Breadcrumb as BreadcrumbRoot,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import type { Crumb } from "@/functions/feature";

/** Registry link that navigates client-side like a router `<Link>`. */
const CrumbLink = createLink(BreadcrumbLink);

type BreadcrumbProps = {
	items: Crumb[];
	/** Linked root crumb before `items`; the test report pages point it at their own overview. */
	root?: Crumb;
};

/** Page breadcrumbs: a linked root (default `Overview`), then `items`; the one without an `href` is the current page. */
export const Breadcrumb: Component<BreadcrumbProps> = (props) => {
	const crumbs = createMemo(() => [
		props.root ?? { label: "Overview", href: "/" },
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
