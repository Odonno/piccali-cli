import { useSelector } from "@tanstack/solid-store";
import { createEffect } from "solid-js";
import { metadataAtom } from "@/atoms/state";

export const createLoadStyles = () => {
	const metadata = useSelector(metadataAtom);

	createEffect(
		() => metadata()?.styles,
		(styles) => {
			if (!styles?.length) return;

			const nodes = styles.map((href) => {
				const link = document.createElement("link");
				link.rel = "stylesheet";
				link.href = href;
				document.head.appendChild(link);
				return link;
			});

			return () => {
				for (const node of nodes) {
					node.remove();
				}
			};
		},
	);
};
