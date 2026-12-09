import { useSelector } from "@tanstack/solid-store";
import { createEffect } from "solid-js";
import { metadataAtom } from "@/atoms/state";

export const createLoadScripts = () => {
	const metadata = useSelector(metadataAtom);

	createEffect(
		() => metadata()?.scripts,
		(scripts) => {
			if (!scripts?.length) return;

			const nodes = scripts.map((src) => {
				const script = document.createElement("script");
				script.src = src;
				document.head.appendChild(script);
				return script;
			});

			return () => {
				for (const node of nodes) {
					node.remove();
				}
			};
		},
	);
};
